/**
 * Checks the login and password-reset protections against a real Valkey.
 *
 * The limits are deliberately exercised past their thresholds, so this uses
 * unique throwaway IP/e-mail values and expects a *local* Valkey. Point
 * `VALKEY_URL` at the development container; do not run it against the
 * deployment's Upstash database.
 *
 * Usage:
 *   VALKEY_URL=redis://localhost:6379 bun run check:auth
 */
import {
  checkLoginAttempt,
  clearFailedLogins,
  recordFailedLogin,
} from "../src/lib/server/login-rate-limit.ts";
import {
  checkPasswordResetRequest,
  consumePasswordResetToken,
  createPasswordResetToken,
} from "../src/lib/server/password-reset.ts";

let failures = 0;

function check(name: string, condition: boolean, detail?: string): void {
  if (condition) {
    console.info(`  ok   ${name}`);
    return;
  }
  failures += 1;
  console.error(`  FAIL ${name}${detail ? `: ${detail}` : ""}`);
}

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const ip = (label: string) => `192.0.2.${label}-${suffix}`;
const email = (label: string) => `auth-check-${label}-${suffix}@example.invalid`;

async function main(): Promise<void> {
  console.info("Login IP window");
  {
    const address = ip("ip");
    let lastAllowed = true;
    for (let attempt = 1; attempt <= 20; attempt += 1) {
      lastAllowed = (await checkLoginAttempt(address, email("ip"))).allowed;
    }
    check("20 attempts are allowed", lastAllowed);
    const blocked = await checkLoginAttempt(address, email("ip"));
    check("the 21st attempt is rate-limited", !blocked.allowed && blocked.reason === "rate-limited");
  }

  console.info("Account backoff");
  {
    const target = email("account");
    const attempts = [];
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      attempts.push(await recordFailedLogin(target));
    }
    check(
      "the first four failures are recorded without a lock",
      attempts.slice(0, 4).every((result) => result.allowed)
    );
    const fifth = attempts[4];
    check(
      "the fifth failure starts a lock",
      !fifth.allowed && fifth.reason === "rate-limited" && fifth.retryAfterSeconds > 0
    );

    const duringLock = await checkLoginAttempt(ip("lock"), target);
    check(
      "a locked account is refused even from a fresh IP",
      !duringLock.allowed && duringLock.reason === "rate-limited"
    );

    check("failed-login state can be cleared", await clearFailedLogins(target));
    const afterClear = await checkLoginAttempt(ip("clear"), target);
    check("the account is allowed again after clearing", afterClear.allowed);
  }

  console.info("Password-reset request limits");
  {
    const target = email("reset");
    const address = ip("reset");
    const results = [];
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      results.push(await checkPasswordResetRequest(address, target));
    }
    check("the first three requests are allowed", results.slice(0, 3).every((r) => r.allowed));
    check(
      "the fourth request for the same e-mail is limited",
      !results[3].allowed && results[3].reason === "rate-limited"
    );
  }

  console.info("Password-reset tokens");
  {
    const userId = 424242;
    const token = await createPasswordResetToken(userId);
    check("the token has the expected shape", /^[A-Za-z0-9_-]{43}$/.test(token));
    check("the token resolves to the user", (await consumePasswordResetToken(token)) === userId);
    check("a used token cannot be reused", (await consumePasswordResetToken(token)) === null);
    check(
      "an unknown token is rejected",
      (await consumePasswordResetToken("x".repeat(43))) === null
    );
  }
}

try {
  await main();
} catch (error) {
  failures += 1;
  console.error("Auth-hardening check failed to run:", error);
}

if (failures > 0) {
  console.error(`Auth-hardening check failed: ${failures} assertion(s).`);
  process.exit(1);
}

console.info("Auth-hardening check OK.");
process.exit(0);
