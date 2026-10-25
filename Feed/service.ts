import node from "@prisma/composer/node";
import { compute } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";
import { secretString } from "@prisma/composer/arktype";
import { type } from "arktype";

import { appContract } from "./prisma/composer.ts";

export default compute({
  name: "app",
  input: type({
    sessionPassword: secretString(),
    "upstashRestUrl?": "string",
    "upstashRestToken?": secretString(),
    "valkeyUrl?": secretString(),
    "upstashTcpUrl?": secretString(),
    "origin?": "string",
    "resendApiKey?": secretString(),
    "resetEmailFrom?": "string",
    "seedTestAccounts?": "string",
    "seedTestPassword?": secretString(),
  }).narrow((value, ctx) => {
    const hasRestUrl = Boolean(value.upstashRestUrl);
    const hasRestToken = Boolean(value.upstashRestToken);
    const hasRestPair = hasRestUrl && hasRestToken;
    const hasPartialRestPair = hasRestUrl !== hasRestToken;
    const recoveryValues = [value.origin, value.resendApiKey, value.resetEmailFrom];
    const recoveryCount = recoveryValues.filter(Boolean).length;
    const hasPartialRecovery = recoveryCount !== 0 && recoveryCount !== recoveryValues.length;
    return !hasPartialRestPair &&
      !hasPartialRecovery &&
      (hasRestPair || Boolean(value.upstashTcpUrl) || Boolean(value.valkeyUrl))
      ? true
      : ctx.mustBe(
          "a complete Valkey connection and either no password-recovery values or ORIGIN, RESEND_API_KEY, and RESET_EMAIL_FROM together",
        );
  }),
  deps: {
    database: postgres(appContract),
  },
  build: node({ module: import.meta.url, dir: "./build", entry: "composer-entry.js" }),
});
