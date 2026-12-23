import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Busca por proximidade · Geo Search',
    loadComponent: () => import('./features/search/search-page').then((m) => m.SearchPage),
  },
  {
    path: 'lugares',
    title: 'Lugares · Geo Search',
    loadComponent: () => import('./features/places/places-list-page').then((m) => m.PlacesListPage),
  },
  { path: '**', redirectTo: '' },
];
