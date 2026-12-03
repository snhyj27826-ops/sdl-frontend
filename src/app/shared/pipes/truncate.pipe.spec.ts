/// <reference types="jasmine" />

import { TruncatePipe } from './truncate.pipe';

describe('TruncatePipe', () => {
  const pipe = new TruncatePipe();

  it('returns empty string for null/undefined', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('leaves short text untouched', () => {
    expect(pipe.transform('Кратко резиме', 250)).toBe('Кратко резиме');
  });

  it('limits long text to 250 characters including the ellipsis', () => {
    const long = 'збор '.repeat(100);
    const result = pipe.transform(long, 250);
    expect(result.length).toBeLessThanOrEqual(250);
    expect(result.endsWith('…')).toBeTrue();
    expect(result).not.toContain(' …');
  });

  it('cuts at a word boundary', () => {
    expect(pipe.transform('one two three four', 12)).toBe('one two…');
  });

  it('hard-cuts a single very long word', () => {
    expect(pipe.transform('a'.repeat(20), 10)).toBe('a'.repeat(9) + '…');
  });
});
