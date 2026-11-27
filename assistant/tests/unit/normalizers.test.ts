import { describe, expect, it } from 'vitest';
import { parseLatLng, sanitizeUrl, slugifyLatin, stripHtml } from '@/lib/data-sources/normalizers/text';

describe('stripHtml', () => {
  it('strips tags and inline styles from TAT descriptions', () => {
    const input = '<span style="font-size:16px"><span style="background-color:transparent">สวยงาม</span></span>';
    expect(stripHtml(input)).toBe('สวยงาม');
  });

  it('converts paragraph and break tags to newlines', () => {
    expect(stripHtml('<p>one</p><p>two</p>')).toBe('one\ntwo');
    expect(stripHtml('a<br/>b')).toBe('a\nb');
  });

  it('decodes common entities', () => {
    expect(stripHtml('A &amp; B &quot;quoted&quot; &rsquo;')).toBe('A & B "quoted" ’');
  });

  it('returns null for null/undefined/empty input', () => {
    expect(stripHtml(null)).toBeNull();
    expect(stripHtml(undefined)).toBeNull();
    expect(stripHtml('<p></p>')).toBeNull();
    expect(stripHtml('   ')).toBeNull();
  });
});

describe('slugifyLatin', () => {
  it('produces kebab-case slugs', () => {
    expect(slugifyLatin('Chanthaboon Waterfront Community')).toBe('chanthaboon-waterfront-community');
    expect(slugifyLatin("Phra Nakhon Si Ayutthaya")).toBe('phra-nakhon-si-ayutthaya');
  });

  it('returns null for non-Latin text (never fabricates transliterations)', () => {
    expect(slugifyLatin('อุทัยธานี')).toBeNull();
    expect(slugifyLatin('')).toBeNull();
    expect(slugifyLatin(null)).toBeNull();
  });
});

describe('parseLatLng', () => {
  it('parses "lat, lng" strings as produced by the TAT dataset', () => {
    expect(parseLatLng('12.6127731, 102.1136881')).toEqual({ lat: 12.6127731, lng: 102.1136881 });
    expect(parseLatLng('15.1 101.0')).toEqual({ lat: 15.1, lng: 101.0 });
  });

  it('rejects out-of-range coordinates', () => {
    expect(parseLatLng('999, 200')).toBeNull();
    expect(parseLatLng('-100, 50')).toBeNull();
  });

  it('returns null for garbage', () => {
    expect(parseLatLng('not coordinates')).toBeNull();
    expect(parseLatLng('')).toBeNull();
    expect(parseLatLng(null)).toBeNull();
  });
});

describe('sanitizeUrl', () => {
  it('accepts absolute http(s) URLs', () => {
    expect(sanitizeUrl('https://example.org/page')).toBe('https://example.org/page');
    expect(sanitizeUrl('http://example.org')).toBe('http://example.org');
  });

  it('rejects javascript:, relative, and overlong values', () => {
    expect(sanitizeUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeUrl('/relative/path')).toBeNull();
    expect(sanitizeUrl(`https://example.org/${'a'.repeat(600)}`)).toBeNull();
    expect(sanitizeUrl(null)).toBeNull();
  });
});
