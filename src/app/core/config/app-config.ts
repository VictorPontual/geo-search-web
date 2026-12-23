import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface AppConfig {
  apiBaseUrl: string;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  providedIn: 'root',
  factory: () => ({ apiBaseUrl: environment.apiBaseUrl }),
});

function normalize(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

/**
 * Lê o config.json gerado no container (ver docker/entrypoint.sh).
 * Assim a mesma imagem roda em qualquer ambiente (ex.: Kubernetes),
 * bastando mudar a variável API_BASE_URL. Sem o arquivo, vale o environment.
 */
export async function loadAppConfig(fetchFn: typeof fetch = fetch): Promise<AppConfig> {
  try {
    const response = await fetchFn('config.json', { cache: 'no-store' });
    if (response.ok) {
      const data = (await response.json()) as Partial<AppConfig>;
      if (typeof data.apiBaseUrl === 'string' && data.apiBaseUrl.trim()) {
        return { apiBaseUrl: normalize(data.apiBaseUrl) };
      }
    }
  } catch {
    // Arquivo ausente ou inválido: segue com o valor do environment.
  }
  return { apiBaseUrl: normalize(environment.apiBaseUrl) };
}
