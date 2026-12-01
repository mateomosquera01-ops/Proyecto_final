// @ts-check
import { appRoot } from "@prisma/composer";
import { variable } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";
import textechApi, { textechData } from "./proyecto final/backend/dist/service.js";

export default appRoot("pr-final", ({ provision }) => {
  const db = provision(postgres({
    name: "db",
    contract: textechData,
    config: "./prisma.config.ts",
  }));

  const jwtSecret = provision(variable.secret({ name: "JWT_SECRET" })); // Signs the API's JWT auth tokens.
  const corsOrigin = provision(variable({ name: "CORS_ORIGIN" })); // Browser origin allowed by the API's CORS policy.
  const n8nWebhookUrl = provision(variable({ name: "N8N_WEBHOOK_URL" })); // n8n webhook that mails catalogs to new leads.
  const n8nWebhookSecret = provision(variable.secret({ name: "N8N_WEBHOOK_SECRET" })); // Shared secret the n8n webhook expects.

  provision(textechApi, {
    deps: { db },
    input: { jwtSecret, corsOrigin, n8nWebhookUrl, n8nWebhookSecret },
  });
});
