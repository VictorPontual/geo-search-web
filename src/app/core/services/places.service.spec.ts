import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../config/app-config';
import { Place, PlaceWithDistance } from '../models/place.model';
import { PlacesService } from './places.service';

const API = 'http://api.test/api';

describe('PlacesService', () => {
  let service: PlacesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: API } },
      ],
    });
    service = TestBed.inject(PlacesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('list() envia category, limit e offset e devolve a página', () => {
    const page = {
      items: [{ id: 1, name: 'Museu Nacional', category: 'museum', lat: -15.8, lon: -47.87 }],
      total: 21,
    };
    let result: unknown;

    service.list({ category: 'museum', limit: 10, offset: 20 }).subscribe((r) => (result = r));

    const req = http.expectOne((r) => r.url === `${API}/places`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('category')).toBe('museum');
    expect(req.request.params.get('limit')).toBe('10');
    expect(req.request.params.get('offset')).toBe('20');
    req.flush(page);

    expect(result).toEqual(page);
  });

  it('list() omite parâmetros vazios', () => {
    service.list({ category: null }).subscribe();

    const req = http.expectOne(`${API}/places`);
    expect(req.request.params.keys()).toEqual([]);
    req.flush({ items: [], total: 0 });
  });

  it('near() usa radius_m e devolve apenas os itens', () => {
    const items: PlaceWithDistance[] = [
      {
        id: 2,
        name: 'Congresso',
        category: 'government',
        lat: -15.79,
        lon: -47.86,
        distance_m: 120.5,
      },
    ];
    let result: PlaceWithDistance[] | undefined;

    service
      .near({ lat: -15.7939, lon: -47.8828, radiusM: 2000, category: 'government' })
      .subscribe((r) => (result = r));

    const req = http.expectOne((r) => r.url === `${API}/places/near`);
    expect(req.request.params.get('lat')).toBe('-15.7939');
    expect(req.request.params.get('lon')).toBe('-47.8828');
    expect(req.request.params.get('radius_m')).toBe('2000');
    expect(req.request.params.get('category')).toBe('government');
    expect(req.request.params.has('limit')).toBe(false);
    req.flush({ items });

    expect(result).toEqual(items);
  });

  it('near() propaga o erro do gateway', () => {
    let status: number | undefined;

    service.near({ lat: 0, lon: 0 }).subscribe({ error: (err) => (status = err.status) });

    http
      .expectOne((r) => r.url === `${API}/places/near`)
      .flush(
        { error: { code: 'GEO_UNAVAILABLE', message: 'geo service unavailable' } },
        { status: 502, statusText: 'Bad Gateway' },
      );

    expect(status).toBe(502);
  });

  it('getById() busca um lugar pelo id', () => {
    const place: Place = {
      id: 7,
      name: 'Parque da Cidade',
      category: 'park',
      lat: -15.8,
      lon: -47.9,
    };
    let result: Place | undefined;

    service.getById(7).subscribe((r) => (result = r));
    http.expectOne(`${API}/places/7`).flush(place);

    expect(result).toEqual(place);
  });

  it('create() faz POST com o corpo do lugar', () => {
    const body = {
      name: 'Feira da Torre',
      category: 'shopping' as const,
      lat: -15.79,
      lon: -47.89,
    };

    service.create(body).subscribe();

    const req = http.expectOne(`${API}/places`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ id: 99, ...body }, { status: 201, statusText: 'Created' });
  });
});
