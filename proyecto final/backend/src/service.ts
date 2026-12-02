import { type } from 'arktype';
import nodeBuild from '@prisma/composer/node';
import { compute } from '@prisma/composer-prisma-cloud';
import { dataContract, postgres } from '@prisma/composer-prisma-cloud/orm';
import { field, secretString } from '@prisma/composer/arktype';
import type { Contract } from './prisma/contract.js';
import contractJson from './prisma/contract.json' with { type: 'json' };

/**
 * Contrato de datos Prisma 8 emitido desde prisma/schema.prisma
 * (`prisma contract emit`). Lo comparten la dependencia del servicio y el
 * recurso provisionado en module.mjs.
 */
export const textechData = dataContract<Contract>(contractJson);

/**
 * Configuración que el servicio recibe del platform (module.mjs), nunca de
 * process.env: el secreto de firma de JWT, el origen permitido por CORS y la
 * integración n8n. Los campos opcionales toman su valor por defecto en el
 * código del servicio (un default de ArkType sería un morph y copiaría los
 * secretos).
 */
const serviceInput = type({
  jwtSecret: secretString(),
  'corsOrigin?': field(type('string')),
  'n8nWebhookUrl?': field(type('string')),
  'n8nWebhookSecret?': secretString(),
});

export default compute({
  name: 'api',
  deps: { db: postgres(textechData) },
  input: serviceInput,
  build: nodeBuild({
    module: import.meta.url,
    dir: '.',
    entry: './server.js',
    dependencies: 'external',
  }),
});
