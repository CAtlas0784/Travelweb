import { describe, expect, it } from 'vitest';
import {
  formatDMS,
  pixelsToKm,
  THAILAND_BOUNDS,
  THAILAND_CENTER,
  THAILAND_PATH,
} from '@/lib/geo/thailand';

describe('chart geometry helpers', () => {
  it('formats DMS coordinates with hemisphere letters', () => {
    expect(formatDMS(100.517, 'lng')).toBe('100°31′E');
    expect(formatDMS(15.25, 'lat')).toBe('15°15′N');
    expect(formatDMS(-98.5, 'lng')).toBe('98°30′W');
    expect(formatDMS(-15.0, 'lat')).toBe('15°00′S');
  });

  it('carries minute rounding into the degree (no 60′)', () => {
    const out = formatDMS(100.999, 'lng');
    expect(out).toBe('101°00′E');
    expect(out).not.toContain('60′');
  });

  it('computes a sane, stepped scale-bar distance', () => {
    const km = pixelsToKm(106);
    expect(km).toBeGreaterThan(0);
    expect([5, 10, 20, 25, 50, 100, 200, 500]).toContain(km);
  });

  it('derives the center readout from the real bounds (no hardcoding)', () => {
    expect(THAILAND_CENTER.lng).toBeCloseTo((THAILAND_BOUNDS.minLng + THAILAND_BOUNDS.maxLng) / 2, 6);
    expect(THAILAND_CENTER.lat).toBeCloseTo((THAILAND_BOUNDS.minLat + THAILAND_BOUNDS.maxLat) / 2, 6);
    // Thailand's real coordinates: roughly 97-106E, 5-21N.
    expect(THAILAND_CENTER.lng).toBeGreaterThan(95);
    expect(THAILAND_CENTER.lng).toBeLessThan(108);
    expect(THAILAND_CENTER.lat).toBeGreaterThan(4);
    expect(THAILAND_CENTER.lat).toBeLessThan(22);
  });

  it('the landmass path is derived from the committed outline, not empty', () => {
    expect(THAILAND_PATH.startsWith('M')).toBe(true);
    expect(THAILAND_PATH.length).toBeGreaterThan(500);
  });
});

import { haversineKm } from '@/lib/geo/distance';

describe('haversine distance (nearby places)', () => {
  it('computes Bangkok → Chiang Mai ≈ 580 km', () => {
    const km = haversineKm(13.7563, 100.5018, 18.7883, 98.9853);
    expect(km).toBeGreaterThan(540);
    expect(km).toBeLessThan(620);
  });

  it('is zero for identical points', () => {
    expect(haversineKm(15.15, 100.5, 15.15, 100.5)).toBe(0);
  });
});
