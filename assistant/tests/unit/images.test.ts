import { describe, expect, it } from 'vitest';
import { thumb } from '@/lib/images';

const URL_960 =
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Doi%2C_Thailand.jpg/960px-Doi%2C_Thailand.jpg?utm_source=x';

describe('thumb', () => {
  it('requests a smaller width without touching the encoding', () => {
    expect(thumb(URL_960, 120)).toBe(
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Doi%2C_Thailand.jpg/120px-Doi%2C_Thailand.jpg',
    );
  });
  it('never upsizes and leaves other URLs alone', () => {
    const small = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/250px-X.jpg';
    expect(thumb(small, 500)).toBe(small);
    expect(thumb('https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg', 120)).toBe(
      'https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg',
    );
  });
});
