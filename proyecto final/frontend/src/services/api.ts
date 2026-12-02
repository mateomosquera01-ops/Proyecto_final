function resolveApiBaseUrl(): string {
  const configured = (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL?.trim();
  if (!configured) return '/api/v1';
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(configured)) {
    return '/api/v1';
  }
  return configured.replace(/\/+$/, '');
}

const API_BASE_URL = resolveApiBaseUrl();

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export class ApiClientError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  const payload = await response.json().catch(() => ({
    success: false,
    message: 'Error al procesar la respuesta del servidor',
  }));

  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      payload.message || 'Ocurrió un error inesperado en la API',
    );
  }

  return payload.data as T;
}
