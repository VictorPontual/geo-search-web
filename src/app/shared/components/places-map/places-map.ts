import {
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { CATEGORY_LABELS, PlaceWithDistance } from '../../../core/models/place.model';
import { formatDistance } from '../../pipes/distance.pipe';

export interface LatLon {
  lat: number;
  lon: number;
}

const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; colaboradores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

@Component({
  selector: 'app-places-map',
  template: `<div #mapEl class="map" role="region" aria-label="Mapa com os resultados"></div>`,
  styles: `
    :host {
      display: block;
    }
    .map {
      height: 100%;
      min-height: 360px;
      border-radius: var(--radius);
      border: 1px solid var(--border);
    }
  `,
})
export class PlacesMap implements OnDestroy {
  readonly center = input.required<LatLon>();
  readonly radiusM = input<number | null>(null);
  readonly places = input<PlaceWithDistance[]>([]);
  readonly selectedId = input<number | null>(null);
  readonly markerSelected = output<number>();

  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');
  private readonly ready = signal(false);

  private map?: L.Map;
  private centerMarker?: L.CircleMarker;
  private radiusCircle?: L.Circle;
  private readonly resultsLayer = L.layerGroup();
  private readonly markers = new Map<number, L.CircleMarker>();

  constructor() {
    afterNextRender(() => {
      const { lat, lon } = this.center();
      this.map = L.map(this.mapEl().nativeElement).setView([lat, lon], 14);
      L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(this.map);
      this.resultsLayer.addTo(this.map);
      this.ready.set(true);
    });

    effect(() => {
      if (!this.ready()) return;
      this.drawSearchArea(this.center(), this.radiusM());
    });

    effect(() => {
      if (!this.ready()) return;
      this.drawResults(this.places());
    });

    effect(() => {
      if (!this.ready()) return;
      this.focus(this.selectedId());
    });
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  private drawSearchArea(center: LatLon, radiusM: number | null): void {
    const map = this.map!;
    const latLng = L.latLng(center.lat, center.lon);

    this.centerMarker?.remove();
    this.radiusCircle?.remove();
    this.radiusCircle = undefined;

    this.centerMarker = L.circleMarker(latLng, {
      radius: 7,
      color: '#ffffff',
      weight: 2,
      fillColor: '#dc2626',
      fillOpacity: 1,
    })
      .bindTooltip('Centro da busca')
      .addTo(map);

    if (radiusM && radiusM > 0) {
      this.radiusCircle = L.circle(latLng, {
        radius: radiusM,
        color: '#2563eb',
        weight: 1,
        fillOpacity: 0.08,
      }).addTo(map);
      map.fitBounds(this.radiusCircle.getBounds(), { padding: [16, 16] });
    } else {
      map.setView(latLng, map.getZoom());
    }
  }

  private drawResults(places: PlaceWithDistance[]): void {
    this.resultsLayer.clearLayers();
    this.markers.clear();

    for (const place of places) {
      const marker = L.circleMarker([place.lat, place.lon], {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: '#2563eb',
        fillOpacity: 0.9,
      }).bindPopup(
        `<strong>${escapeHtml(place.name)}</strong><br>` +
          `${escapeHtml(CATEGORY_LABELS[place.category] ?? place.category)} · ` +
          `${formatDistance(place.distance_m)}`,
      );
      marker.on('click', () => this.markerSelected.emit(place.id));
      marker.addTo(this.resultsLayer);
      this.markers.set(place.id, marker);
    }
  }

  private focus(id: number | null): void {
    this.markers.forEach((marker, markerId) =>
      marker.setStyle({ fillColor: markerId === id ? '#f59e0b' : '#2563eb' }),
    );
    if (id === null) return;
    const marker = this.markers.get(id);
    if (!marker) return;
    marker.bringToFront();
    this.map!.panTo(marker.getLatLng());
    marker.openPopup();
  }
}
