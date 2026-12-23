import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models/place.model';

export const GEO_UNAVAILABLE_MESSAGE =
  'O serviço de geolocalização está fora do ar no momento. Tente novamente em instantes.';

export const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar ao gateway. Verifique se a API está em execução.';

export const GENERIC_ERROR_MESSAGE = 'Ocorreu um erro inesperado. Tente novamente.';

export function isApiError(value: unknown): value is ApiError {
  if (typeof value !== 'object' || value === null || !('error' in value)) {
    return false;
  }
  const inner = (value as { error: unknown }).error;
  return (
    typeof inner === 'object' &&
    inner !== null &&
    typeof (inner as { message?: unknown }).message === 'string'
  );
}

/** Converte um erro HTTP em uma mensagem amigável para exibir na tela. */
export function toUserMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) {
    return GENERIC_ERROR_MESSAGE;
  }
  if (err.status === 0) {
    return NETWORK_ERROR_MESSAGE;
  }
  const body: unknown = err.error;
  if (err.status === 502 && isApiError(body) && body.error.code === 'GEO_UNAVAILABLE') {
    return GEO_UNAVAILABLE_MESSAGE;
  }
  if (isApiError(body)) {
    return body.error.message;
  }
  return GENERIC_ERROR_MESSAGE;
}
