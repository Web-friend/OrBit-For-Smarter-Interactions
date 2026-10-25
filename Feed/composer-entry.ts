import service from "./service.ts";

const input = service.input();

function setOptionalEnv(name: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

process.env.SESSION_PASSWORD = input.sessionPassword.expose();
setOptionalEnv("UPSTASH_REDIS_REST_URL", input.upstashRestUrl);
setOptionalEnv("UPSTASH_REDIS_REST_TOKEN", input.upstashRestToken?.expose());
setOptionalEnv("VALKEY_URL", input.valkeyUrl?.expose());
setOptionalEnv("UPSTASH_REDIS_TCP_URL", input.upstashTcpUrl?.expose());
setOptionalEnv("ORIGIN", input.origin);
setOptionalEnv("RESEND_API_KEY", input.resendApiKey?.expose());
setOptionalEnv("RESET_EMAIL_FROM", input.resetEmailFrom);
setOptionalEnv("SEED_TEST_ACCOUNTS", input.seedTestAccounts);
setOptionalEnv("SEED_TEST_PASSWORD", input.seedTestPassword?.expose());

await import("./index.js");
