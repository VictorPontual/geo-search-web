import { environment } from '../../../environments/environment';
import { loadAppConfig } from './app-config';

function fakeFetch(response: Partial<Response> | Error): typeof fetch {
  return (() =>
    response instanceof Error
      ? Promise.reject(response)
      : Promise.resolve(response)) as typeof fetch;
}

describe('loadAppConfig', () => {
  it('usa a URL do config.json, sem barra final', async () => {
    const config = await loadAppConfig(
      fakeFetch({
        ok: true,
        json: () => Promise.resolve({ apiBaseUrl: 'https://geo.example.com/api/' }),
      }),
    );
    expect(config.apiBaseUrl).toBe('https://geo.example.com/api');
  });

  it('cai no environment quando o arquivo não existe', async () => {
    const config = await loadAppConfig(fakeFetch({ ok: false }));
    expect(config.apiBaseUrl).toBe(environment.apiBaseUrl);
  });

  it('cai no environment quando o conteúdo é inválido', async () => {
    const config = await loadAppConfig(
      fakeFetch({ ok: true, json: () => Promise.reject(new SyntaxError('html')) }),
    );
    expect(config.apiBaseUrl).toBe(environment.apiBaseUrl);
  });

  it('cai no environment em falha de rede', async () => {
    const config = await loadAppConfig(fakeFetch(new TypeError('offline')));
    expect(config.apiBaseUrl).toBe(environment.apiBaseUrl);
  });
});
