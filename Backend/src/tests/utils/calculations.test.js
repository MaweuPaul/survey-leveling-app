import { describe, it, expect } from 'vitest';
import { math } from '../../utils/calculations.js';

describe('calculations (COGO helpers)', () => {
  describe('calculateFromRectangular', () => {
    it('computes distance and azimuth for a 3-4-5 triangle', () => {
      // 3 east, 4 north -> classic 3-4-5 right triangle, hypotenuse 5
      const result = math.calculateFromRectangular(
        { easting: 0, northing: 0 },
        { easting: 3, northing: 4 }
      );

      expect(result.distance).toBeCloseTo(5, 6);
      // atan2(3, 4) in degrees
      expect(result.azimuth).toBeCloseTo(36.8699, 3);
    });

    it('normalizes azimuth to 0-360 for a point to the south-west', () => {
      const result = math.calculateFromRectangular(
        { easting: 0, northing: 0 },
        { easting: -1, northing: -1 }
      );

      expect(result.azimuth).toBeGreaterThanOrEqual(0);
      expect(result.azimuth).toBeLessThan(360);
      expect(result.azimuth).toBeCloseTo(225, 3);
    });
  });

  describe('calculateToRectangular', () => {
    it('is the inverse of calculateFromRectangular', () => {
      const start = { easting: 100, northing: 200 };
      const end = { easting: 103, northing: 204 };

      const { distance, azimuth } = math.calculateFromRectangular(start, end);
      const projected = math.calculateToRectangular(start, distance, azimuth);

      expect(projected.easting).toBeCloseTo(end.easting, 6);
      expect(projected.northing).toBeCloseTo(end.northing, 6);
    });

    it('moves due north for a 0 degree azimuth', () => {
      const result = math.calculateToRectangular({ easting: 0, northing: 0 }, 50, 0);
      expect(result.easting).toBeCloseTo(0, 6);
      expect(result.northing).toBeCloseTo(50, 6);
    });

    it('moves due east for a 90 degree azimuth', () => {
      const result = math.calculateToRectangular({ easting: 0, northing: 0 }, 50, 90);
      expect(result.easting).toBeCloseTo(50, 6);
      expect(result.northing).toBeCloseTo(0, 6);
    });
  });

  describe('calculateAngleBetweenAzimuths', () => {
    it('returns the smaller angle regardless of direction', () => {
      expect(math.calculateAngleBetweenAzimuths(10, 30)).toBeCloseTo(20, 6);
      expect(math.calculateAngleBetweenAzimuths(30, 10)).toBeCloseTo(20, 6);
    });

    it('wraps around 0/360 correctly', () => {
      // 350 and 10 are only 20 degrees apart around the compass
      expect(math.calculateAngleBetweenAzimuths(350, 10)).toBeCloseTo(20, 6);
    });

    it('never returns more than 180 degrees', () => {
      expect(math.calculateAngleBetweenAzimuths(0, 180)).toBeCloseTo(180, 6);
      expect(math.calculateAngleBetweenAzimuths(0, 270)).toBeCloseTo(90, 6);
    });
  });

  describe('calculateDeflectionAngle', () => {
    it('reports a right deflection for a clockwise turn', () => {
      const result = math.calculateDeflectionAngle(0, 90);
      expect(result.direction).toBe('right');
      expect(result.angle).toBeCloseTo(90, 6);
    });

    it('reports a left deflection for a counter-clockwise turn', () => {
      const result = math.calculateDeflectionAngle(90, 0);
      expect(result.direction).toBe('left');
      expect(result.angle).toBeCloseTo(90, 6);
    });

    it('handles wraparound past 360 degrees', () => {
      const result = math.calculateDeflectionAngle(350, 10);
      expect(result.direction).toBe('right');
      expect(result.angle).toBeCloseTo(20, 6);
    });
  });
});
