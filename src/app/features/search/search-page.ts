import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription, finalize } from 'rxjs';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  Category,
  PlaceWithDistance,
} from '../../core/models/place.model';
import { PlacesService } from '../../core/services/places.service';
import { toUserMessage } from '../../core/utils/api-error';
import { CategoryLabelPipe } from '../../shared/pipes/category-label.pipe';
import { DistancePipe } from '../../shared/pipes/distance.pipe';
import { LatLon, PlacesMap } from '../../shared/components/places-map/places-map';

/** Centro padrão do mapa: Brasília (Esplanada dos Ministérios). */
export const DEFAULT_CENTER: LatLon = { lat: -15.7939, lon: -47.8828 };
export const DEFAULT_RADIUS_M = 1000;
export const MAX_RADIUS_M = 50000;

type FieldName = 'lat' | 'lon' | 'radiusM';

const FIELD_RULES: Record<
  FieldName,
  { min: number; max: number; label: string; required: string }
> = {
  lat: { min: -90, max: 90, label: 'A latitude', required: 'Informe a latitude.' },
  lon: { min: -180, max: 180, label: 'A longitude', required: 'Informe a longitude.' },
  radiusM: { min: 1, max: MAX_RADIUS_M, label: 'O raio', required: 'Informe o raio.' },
};

@Component({
  selector: 'app-search-page',
  imports: [ReactiveFormsModule, DistancePipe, CategoryLabelPipe, PlacesMap],
  templateUrl: './search-page.html',
  styleUrl: './search-page.scss',
})
export class SearchPage implements OnDestroy {
  private readonly placesService = inject(PlacesService);
  private readonly fb = inject(FormBuilder);
  private searchSub?: Subscription;

  readonly categories = CATEGORIES;
  readonly categoryLabels = CATEGORY_LABELS;

  readonly form = this.fb.group({
    lat: this.fb.control<number | null>(DEFAULT_CENTER.lat, [
      Validators.required,
      Validators.min(-90),
      Validators.max(90),
    ]),
    lon: this.fb.control<number | null>(DEFAULT_CENTER.lon, [
      Validators.required,
      Validators.min(-180),
      Validators.max(180),
    ]),
    radiusM: this.fb.control<number | null>(DEFAULT_RADIUS_M, [
      Validators.required,
      Validators.min(1),
      Validators.max(MAX_RADIUS_M),
    ]),
    category: this.fb.nonNullable.control<Category | ''>(''),
  });

  readonly submitted = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly results = signal<PlaceWithDistance[] | null>(null);
  readonly selectedId = signal<number | null>(null);
  readonly mapCenter = signal<LatLon>(DEFAULT_CENTER);
  readonly mapRadius = signal<number | null>(null);
  readonly locating = signal(false);
  readonly locationError = signal<string | null>(null);

  errorFor(field: FieldName): string | null {
    const control = this.form.controls[field];
    if (control.valid || !(control.touched || this.submitted())) {
      return null;
    }
    const { min, max, label, required } = FIELD_RULES[field];
    if (control.hasError('required')) {
      return required;
    }
    if (control.hasError('min') || control.hasError('max')) {
      return `${label} deve estar entre ${min} e ${max}.`;
    }
    return null;
  }

  search(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { lat, lon, radiusM, category } = this.form.getRawValue();
    const center = { lat: lat!, lon: lon! };

    this.searchSub?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    this.selectedId.set(null);
    this.mapCenter.set(center);
    this.mapRadius.set(radiusM);

    this.searchSub = this.placesService
      .near({ ...center, radiusM: radiusM!, category: category || null })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (items) => this.results.set(items),
        error: (err: unknown) => {
          this.results.set(null);
          this.error.set(toUserMessage(err));
        },
      });
  }

  useMyLocation(): void {
    this.locationError.set(null);
    if (!('geolocation' in navigator)) {
      this.locationError.set('Seu navegador não suporta geolocalização.');
      return;
    }
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lon = Number(position.coords.longitude.toFixed(6));
        this.form.patchValue({ lat, lon });
        this.mapCenter.set({ lat, lon });
        this.locating.set(false);
      },
      (err) => {
        this.locating.set(false);
        this.locationError.set(
          err.code === err.PERMISSION_DENIED
            ? 'Permissão de localização negada.'
            : 'Não foi possível obter sua localização.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  select(id: number): void {
    this.selectedId.set(id);
  }

  ngOnDestroy(): void {
    this.searchSub?.unsubscribe();
  }
}
