import service from '../service.js';

const input = service.input();

/**
 * Configuración del servicio: llega por la declaración del servicio
 * (service.input()), no por variables de entorno.
 */
export const env = {
  jwtSecret: input.jwtSecret.expose(),
  jwtExpiresIn: '8h' as const,
  corsOrigin: ((input.corsOrigin as string | undefined) ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  n8nWebhookUrl: (input.n8nWebhookUrl as string | undefined) ?? '',
  n8nWebhookSecret: input.n8nWebhookSecret ? input.n8nWebhookSecret.expose() : undefined,
};
