import { module } from "@prisma/composer";
import { envParam, envSecret } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";

import { appContract } from "./prisma/composer.ts";
import app from "./service.ts";

export default module("feed", ({ provision }) => {
  const database = provision(
    postgres({
      name: "database",
      contract: appContract,
      config: "./prisma.config.ts",
    }),
    { id: "database" },
  );

  provision(app, {
    deps: { database },
    input: {
      sessionPassword: envSecret("SESSION_PASSWORD"),
      upstashRestUrl: envParam("UPSTASH_REDIS_REST_URL"),
      upstashRestToken: envSecret("UPSTASH_REDIS_REST_TOKEN"),
      valkeyUrl: envSecret("VALKEY_URL"),
      upstashTcpUrl: envSecret("UPSTASH_REDIS_TCP_URL"),
      origin: envParam("ORIGIN"),
      resendApiKey: envSecret("RESEND_API_KEY"),
      resetEmailFrom: envParam("RESET_EMAIL_FROM"),
      seedTestAccounts: envParam("SEED_TEST_ACCOUNTS"),
      seedTestPassword: envSecret("SEED_TEST_PASSWORD"),
    },
  });
});
