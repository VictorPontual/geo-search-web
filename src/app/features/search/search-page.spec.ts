import { Component, input, output } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../core/config/app-config';
import { PlaceWithDistance } from '../../core/models/place.model';
import { GEO_UNAVAILABLE_MESSAGE } from '../../core/utils/api-error';
import { LatLon, PlacesMap } from '../../shared/components/places-map/places-map';
import { SearchPage } from './search-page';

const API = 'http://api.test/api';

/** Substitui o mapa Leaflet nos testes (o jsdom não renderiza mapas). */
@Component({ selector: 'app-places-map', template: '' })
class PlacesMapStub {
  readonly center = input.required<LatLon>();
  readonly radiusM = input<number | null>(null);
  readonly places = input<PlaceWithDistance[]>([]);
  readonly selectedId = input<number | null>(null);
  readonly markerSelected = output<number>();
}

describe('SearchPage', () => {
  let fixture: ComponentFixture<SearchPage>;
  let component: SearchPage;
  let http: HttpTestingController;
  let el: HTMLElement;

  const query = (selector: string) => el.querySelector(selector) as HTMLElement | null;

  function setInput(id: string, value: string): void {
    const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  async function submit(): Promise<void> {
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [SearchPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: API } },
      ],
    });
    TestBed.overrideComponent(SearchPage, {
      remove: { imports: [PlacesMap] },
      add: { imports: [PlacesMapStub] },
    });

    fixture = TestBed.createComponent(SearchPage);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('começa com Brasília e raio de 1000 m', () => {
    expect(component.form.getRawValue()).toEqual({
      lat: -15.7939,
      lon: -47.8828,
      radiusM: 1000,
      category: '',
    });
  });

  it('mostra mensagens de validação e não chama a API com formulário inválido', async () => {
    setInput('lat', '120');
    setInput('lon', '');
    setInput('radius', '60000');
    await submit();

    expect(query('[data-testid="lat-error"]')?.textContent).toContain('entre -90 e 90');
    expect(query('[data-testid="lon-error"]')?.textContent).toContain('Informe a longitude');
    expect(query('[data-testid="radius-error"]')?.textContent).toContain('entre 1 e 50000');
    http.expectNone(() => true);
  });

  it('busca e renderiza os resultados com distância formatada', async () => {
    setInput('radius', '3000');
    await submit();

    const req = http.expectOne((r) => r.url === `${API}/places/near`);
    expect(req.request.params.get('radius_m')).toBe('3000');
    expect(req.request.params.has('category')).toBe(false);
    expect(query('[data-testid="loading"]')).not.toBeNull();

    req.flush({
      items: [
        {
          id: 1,
          name: 'Catedral de Brasília',
          category: 'landmark',
          lat: -15.798,
          lon: -47.875,
          distance_m: 845.2,
        },
        {
          id: 2,
          name: 'Museu Nacional',
          category: 'museum',
          lat: -15.796,
          lon: -47.878,
          distance_m: 1530.7,
        },
      ],
    });
    await fixture.whenStable();

    const items = el.querySelectorAll('[data-testid="result-item"]');
    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('Catedral de Brasília');
    expect(items[0].textContent).toContain('Ponto turístico');
    expect(items[0].textContent).toContain('845 m');
    expect(items[1].textContent).toContain('1,5 km');
    expect(query('[data-testid="loading"]')).toBeNull();
  });

  it('destaca o item clicado na lista', async () => {
    await submit();
    http
      .expectOne((r) => r.url === `${API}/places/near`)
      .flush({
        items: [
          {
            id: 5,
            name: 'Parque da Cidade',
            category: 'park',
            lat: -15.8,
            lon: -47.9,
            distance_m: 300,
          },
        ],
      });
    await fixture.whenStable();

    (query('[data-testid="result-item"]') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(component.selectedId()).toBe(5);
    expect(query('[data-testid="result-item"]')?.classList).toContain('active');
  });

  it('mostra estado vazio quando não há resultados', async () => {
    await submit();
    http.expectOne((r) => r.url === `${API}/places/near`).flush({ items: [] });
    await fixture.whenStable();

    expect(query('[data-testid="empty"]')).not.toBeNull();
  });

  it('exibe a mensagem de erro do gateway', async () => {
    await submit();
    http
      .expectOne((r) => r.url === `${API}/places/near`)
      .flush(
        { error: { code: 'VALIDATION_ERROR', message: 'radius_m must be <= 50000' } },
        { status: 400, statusText: 'Bad Request' },
      );
    await fixture.whenStable();

    expect(query('[data-testid="search-error"]')?.textContent).toContain(
      'radius_m must be <= 50000',
    );
  });

  it('exibe mensagem específica quando o serviço geo está fora (502 GEO_UNAVAILABLE)', async () => {
    await submit();
    http
      .expectOne((r) => r.url === `${API}/places/near`)
      .flush(
        { error: { code: 'GEO_UNAVAILABLE', message: 'geo service unavailable' } },
        { status: 502, statusText: 'Bad Gateway' },
      );
    await fixture.whenStable();

    expect(query('[data-testid="search-error"]')?.textContent?.trim()).toBe(
      GEO_UNAVAILABLE_MESSAGE,
    );
  });
});
