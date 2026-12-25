import { isAxiosError } from 'axios';

/** Formato comun de error acordado en el contrato. */
export interface ApiErrorBody {
  status: number;
  code: string;
  message: string;
  fields?: Record<string, string>;
  details?: Record<string, unknown>;
}

/** Error unico que ven las pantallas, venga del back, del simulador o de la red. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;
  readonly details: Record<string, unknown>;

  constructor(body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.status = body.status;
    this.code = body.code;
    this.fields = body.fields ?? {};
    this.details = body.details ?? {};
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (isAxiosError(error)) {
    if (!error.response) {
      return new ApiError({
        status: 0,
        code: 'NETWORK',
        message: error.message,
      });
    }
    const body = error.response.data as Partial<ApiErrorBody> | undefined;
    return new ApiError({
      ...body,
      status: error.response.status,
      code: body?.code ?? 'UNKNOWN',
      message: body?.message ?? error.message,
    });
  }
  return new ApiError({ status: 0, code: 'UNKNOWN', message: String(error) });
}
