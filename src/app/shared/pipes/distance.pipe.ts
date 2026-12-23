import { Pipe, PipeTransform } from '@angular/core';

const kmFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Formata metros: "850 m" abaixo de 1 km, "1,2 km" a partir disso. */
export function formatDistance(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || !Number.isFinite(meters) || meters < 0) {
    return '';
  }
  const rounded = Math.round(meters);
  if (rounded < 1000) {
    return `${rounded} m`;
  }
  return `${kmFormatter.format(meters / 1000)} km`;
}

@Pipe({ name: 'distance' })
export class DistancePipe implements PipeTransform {
  transform(meters: number | null | undefined): string {
    return formatDistance(meters);
  }
}
