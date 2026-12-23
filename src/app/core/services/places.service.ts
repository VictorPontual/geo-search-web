import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import {
  Category,
  NearbyResponse,
  NewPlace,
  Place,
  PlaceWithDistance,
  PlacesPage,
} from '../models/place.model';

export interface ListPlacesParams {
  category?: Category | null;
  limit?: number;
  offset?: number;
}

export interface NearbyParams {
  lat: number;
  lon: number;
  radiusM?: number;
  category?: Category | null;
  limit?: number;
}

type QueryValue = string | number | null | undefined;

function toParams(values: Record<string, QueryValue>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== null && value !== undefined && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}

@Injectable({ providedIn: 'root' })
export class PlacesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(APP_CONFIG).apiBaseUrl}/places`;

  list(params: ListPlacesParams = {}): Observable<PlacesPage> {
    return this.http.get<PlacesPage>(this.baseUrl, {
      params: toParams({
        category: params.category,
        limit: params.limit,
        offset: params.offset,
      }),
    });
  }

  near(params: NearbyParams): Observable<PlaceWithDistance[]> {
    return this.http
      .get<NearbyResponse>(`${this.baseUrl}/near`, {
        params: toParams({
          lat: params.lat,
          lon: params.lon,
          radius_m: params.radiusM,
          category: params.category,
          limit: params.limit,
        }),
      })
      .pipe(map((response) => response.items));
  }

  getById(id: number): Observable<Place> {
    return this.http.get<Place>(`${this.baseUrl}/${id}`);
  }

  create(place: NewPlace): Observable<Place> {
    return this.http.post<Place>(this.baseUrl, place);
  }
}
