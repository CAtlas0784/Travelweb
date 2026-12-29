import { describe, expect, it } from 'vitest';
import { photoIsHere, type FileInfo } from '../../scripts/commons-lib';

const file = (title: string, overrides: Partial<FileInfo> = {}): FileInfo => ({
  title: `File:${title}.jpg`,
  url: 'https://upload.wikimedia.org/a.jpg',
  width: 1200,
  height: 800,
  mime: 'image/jpeg',
  license: 'CC BY-SA 4.0',
  artist: 'x',
  desc: '',
  context: '',
  lat: null,
  lng: null,
  ...overrides,
});
const temple = {
  nameTh: 'วัดโพธิ์ชัย', nameEn: 'Wat Pho Chai', provinceSlug: 'nong-khai', latitude: 17.88, longitude: 102.75,
};

describe('photos found by name', () => {
  it('accepts a photo that names the place and its province', () => {
    expect(photoIsHere(file('วัดโพธิ์ชัย หนองคาย'), temple)).toBe(true);
    expect(photoIsHere(file('Wat Pho Chai', { context: 'Temples in Nong Khai Province' }), temple)).toBe(true);
  });

  it('accepts a photo taken there, and rejects one of the same name elsewhere', () => {
    expect(photoIsHere(file('วัดโพธิ์ชัย', { lat: 17.881, lng: 102.751 }), temple)).toBe(true);
    expect(photoIsHere(file('วัดโพธิ์ชัย หนองคาย', { lat: 15.2, lng: 104.8 }), temple)).toBe(false);
    expect(photoIsHere(file('วัดโพธิ์ชัย ขอนแก่น'), temple)).toBe(false);
    expect(photoIsHere(file('วัดโพธิ์ชัย'), temple)).toBe(false);
  });

  it('rejects a photo of something else in the province', () => {
    expect(photoIsHere(file('ตลาดท่าเสด็จ หนองคาย'), temple)).toBe(false);
  });

  it('does not trust a name that many places share', () => {
    const view = { ...temple, nameTh: 'จุดชมวิว', nameEn: null };
    expect(photoIsHere(file('จุดชมวิว หนองคาย'), view)).toBe(false);
    expect(photoIsHere(file('จุดชมวิว หนองคาย', { lat: 17.88, lng: 102.75 }), view)).toBe(true);
  });
});
