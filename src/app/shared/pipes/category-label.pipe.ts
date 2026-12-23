import { Pipe, PipeTransform } from '@angular/core';
import { CATEGORY_LABELS, Category } from '../../core/models/place.model';

@Pipe({ name: 'categoryLabel' })
export class CategoryLabelPipe implements PipeTransform {
  transform(category: string | null | undefined): string {
    if (!category) {
      return '';
    }
    return CATEGORY_LABELS[category as Category] ?? category;
  }
}
