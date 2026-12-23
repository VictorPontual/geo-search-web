import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription, finalize } from 'rxjs';
import { CATEGORIES, CATEGORY_LABELS, Category, Place } from '../../core/models/place.model';
import { PlacesService } from '../../core/services/places.service';
import { toUserMessage } from '../../core/utils/api-error';
import { CategoryLabelPipe } from '../../shared/pipes/category-label.pipe';

export const PAGE_SIZE = 10;

@Component({
  selector: 'app-places-list-page',
  imports: [FormsModule, CategoryLabelPipe],
  templateUrl: './places-list-page.html',
  styleUrl: './places-list-page.scss',
})
export class PlacesListPage implements OnInit {
  private readonly placesService = inject(PlacesService);
  private loadSub?: Subscription;

  readonly categories = CATEGORIES;
  readonly categoryLabels = CATEGORY_LABELS;
  readonly pageSize = PAGE_SIZE;

  readonly category = signal<Category | ''>('');
  readonly page = signal(1);
  readonly items = signal<Place[]>([]);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / PAGE_SIZE)));
  readonly hasPrevious = computed(() => this.page() > 1);
  readonly hasNext = computed(() => this.page() < this.totalPages());

  ngOnInit(): void {
    this.load();
  }

  changeCategory(category: Category | ''): void {
    this.category.set(category);
    this.page.set(1);
    this.load();
  }

  goTo(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.load();
  }

  load(): void {
    this.loadSub?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    this.loadSub = this.placesService
      .list({
        category: this.category() || null,
        limit: PAGE_SIZE,
        offset: (this.page() - 1) * PAGE_SIZE,
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ items, total }) => {
          this.items.set(items);
          this.total.set(total);
        },
        error: (err: unknown) => {
          this.items.set([]);
          this.total.set(0);
          this.error.set(toUserMessage(err));
        },
      });
  }
}
