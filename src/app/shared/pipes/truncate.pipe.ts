import { Pipe, PipeTransform } from '@angular/core';

/**
 * Shortens text to at most `limit` characters (ellipsis included), cutting at the
 * last word boundary when possible so words aren't split.
 */
@Pipe({ name: 'truncate', standalone: true })
export class TruncatePipe implements PipeTransform {
  transform(value: string | null | undefined, limit = 250, ellipsis = '…'): string {
    const text = (value ?? '').trim();
    if (text.length <= limit) {
      return text;
    }

    const cut = text.slice(0, Math.max(0, limit - ellipsis.length));
    const lastSpace = cut.lastIndexOf(' ');
    const base = lastSpace > cut.length * 0.6 ? cut.slice(0, lastSpace) : cut;
    return base.replace(/[\s.,;:!?\-–—]+$/, '') + ellipsis;
  }
}
