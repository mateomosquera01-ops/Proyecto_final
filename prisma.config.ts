import { defineConfig as composer } from "@prisma/composer/config";
import { nodeBuild } from "@prisma/composer/node/control";
import { prismaCloud, prismaState } from "@prisma/composer-prisma-cloud/control";
import { defineConfig as ormConfig, prisma7Schema } from "@prisma/orm-postgres/config";
import { definePrismaConfig } from "prisma/config";

export default definePrismaConfig({
  orm: ormConfig({
    // The existing Prisma schema stays the contract source during the adoption.
    contract: prisma7Schema("proyecto final/backend/prisma/schema.prisma"),
    // Emits contract.json + contract.d.ts where tsc (rootDir src) and the
    // deployed service find them.
    output: "proyecto final/backend/src/prisma",
    db: { connection: process.env["DATABASE_URL"] ?? "" },
  }),
  composer: composer({
    entry: "./module.mjs",
    extensions: [prismaCloud(), nodeBuild()],
    state: prismaState(),
  }),
});
