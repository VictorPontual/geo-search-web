export const CATEGORIES = [
  'museum',
  'park',
  'government',
  'landmark',
  'food',
  'education',
  'health',
  'shopping',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  museum: 'Museu',
  park: 'Parque',
  government: 'Governo',
  landmark: 'Ponto turístico',
  food: 'Alimentação',
  education: 'Educação',
  health: 'Saúde',
  shopping: 'Compras',
};

export interface Place {
  id: number;
  name: string;
  category: Category;
  lat: number;
  lon: number;
}

export interface PlaceWithDistance extends Place {
  /** Distância até o ponto de busca, em metros (1 casa decimal). */
  distance_m: number;
}

export interface PlacesPage {
  items: Place[];
  total: number;
}

export interface NearbyResponse {
  items: PlaceWithDistance[];
}

export type NewPlace = Omit<Place, 'id'>;

/** Formato de erro devolvido pelo gateway para qualquer status >= 400. */
export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}
