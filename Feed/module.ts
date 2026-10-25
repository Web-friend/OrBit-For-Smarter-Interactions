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
      gmailUser: envParam("GMAIL_USER"),
      gmailAppPassword: envSecret("GMAIL_APP_PASSWORD"),
      smtpHost: envParam("SMTP_HOST"),
      smtpPort: envParam("SMTP_PORT"),
      smtpSecure: envParam("SMTP_SECURE"),
      smtpUser: envParam("SMTP_USER"),
      smtpPass: envSecret("SMTP_PASS"),
      mailFrom: envParam("MAIL_FROM"),
      turnstileSiteKey: envParam("PUBLIC_TURNSTILE_SITE_KEY"),
      turnstileSecretKey: envSecret("TURNSTILE_SECRET_KEY"),
    },
  });
});
