export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

const GENERIC = 'Não foi possível concluir agora. Verifique sua conexão e tente de novo.';

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${import.meta.env.BASE_URL}api${path}`, {
      method: options.method ?? 'GET',
      credentials: 'same-origin',
      headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, GENERIC);
  }

  if (response.status === 204) return undefined as T;
  const data = (await response.json().catch(() => null)) as { message?: string | string[]; code?: string } | null;

  if (!response.ok) {
    const message = Array.isArray(data?.message) ? data.message[0] : data?.message;

    throw new ApiError(response.status, message ?? GENERIC, data?.code);
  }

  return data as T;
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : GENERIC);
