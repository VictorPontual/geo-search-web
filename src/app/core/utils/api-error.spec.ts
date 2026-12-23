import { HttpErrorResponse } from '@angular/common/http';
import {
  GENERIC_ERROR_MESSAGE,
  GEO_UNAVAILABLE_MESSAGE,
  NETWORK_ERROR_MESSAGE,
  toUserMessage,
} from './api-error';

describe('toUserMessage', () => {
  it('usa a mensagem do gateway', () => {
    const err = new HttpErrorResponse({
      status: 404,
      error: { error: { code: 'NOT_FOUND', message: 'place not found' } },
    });
    expect(toUserMessage(err)).toBe('place not found');
  });

  it('trata 502 GEO_UNAVAILABLE com mensagem própria', () => {
    const err = new HttpErrorResponse({
      status: 502,
      error: { error: { code: 'GEO_UNAVAILABLE', message: 'geo down' } },
    });
    expect(toUserMessage(err)).toBe(GEO_UNAVAILABLE_MESSAGE);
  });

  it('trata falha de rede (status 0)', () => {
    expect(toUserMessage(new HttpErrorResponse({ status: 0 }))).toBe(NETWORK_ERROR_MESSAGE);
  });

  it('cai na mensagem genérica para corpos desconhecidos', () => {
    expect(toUserMessage(new HttpErrorResponse({ status: 500, error: 'boom' }))).toBe(
      GENERIC_ERROR_MESSAGE,
    );
    expect(toUserMessage(new Error('x'))).toBe(GENERIC_ERROR_MESSAGE);
  });
});
