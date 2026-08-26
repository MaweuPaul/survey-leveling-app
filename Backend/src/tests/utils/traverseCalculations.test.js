import { describe, it, expect } from 'vitest';
import { calculateTraverse } from '../../utils/traverseCalculations.js';

describe('calculateTraverse', () => {
  it('returns an unsuccessful result when there are no observations', () => {
    const result = calculateTraverse({ stations: [], observations: [] });
    expect(result.success).toBe(false);
  });

  it('closes a perfect square loop traverse back to its starting coordinates', () => {
    // Four 100m legs walking a square: east, south, west, north.
    // Turning angle 270 at each vertex keeps the azimuth chain on track
    // (back-azimuth + 270 normalizes to the next cardinal direction).
    const traverseData = {
      stations: [{ stationName: 'A', easting: 1000, northing: 1000 }],
      observations: [
        { azimuth: 90, horizontalDistance: 100 }, // A->B, east
        { horizontalAngle: 270, horizontalDistance: 100 }, // B->C, south
        { horizontalAngle: 270, horizontalDistance: 100 }, // C->D, west
        { horizontalAngle: 270, horizontalDistance: 100 }, // D->A, north
      ],
      traverseType: 'loop',
      adjustmentMethod: 'none',
    };

    const result = calculateTraverse(traverseData);

    expect(result.success).toBe(true);
    expect(result.azimuths).toEqual([90, 180, 270, 0]);
    expect(result.closure.linearError).toBeLessThan(0.0001);

    const coords = result.calculatedCoordinates;
    expect(coords).toHaveLength(5);
    const last = coords[coords.length - 1];
    expect(last.easting).toBeCloseTo(1000, 5);
    expect(last.northing).toBeCloseTo(1000, 5);
  });

  it('computes angular closure against the theoretical interior-angle sum for a polygon', () => {
    const traverseData = {
      stations: [{ stationName: 'A' }],
      observations: [
        { azimuth: 90, horizontalDistance: 100 },
        { horizontalAngle: 270, horizontalDistance: 100 },
        { horizontalAngle: 270, horizontalDistance: 100 },
        { horizontalAngle: 270, horizontalDistance: 100 },
      ],
      traverseType: 'loop',
    };

    const result = calculateTraverse(traverseData);

    // theoretical sum for a 4-sided polygon = (4-2) * 180 = 360
    // observed total = 0 (first leg has no turning angle) + 270*3 = 810
    expect(result.angularClosure.theoreticalSum).toBe(360);
    expect(result.angularClosure.totalAngle).toBe(810);
    expect(result.angularClosure.angularError).toBeCloseTo(450, 3);
  });

  it('distributes Compass (Bowditch) correction proportionally to leg distance', () => {
    // Leg 1: north, 10m. Leg 2: east, 20m (twice the distance of leg 1).
    const traverseData = {
      stations: [{ stationName: 'A' }],
      observations: [
        { azimuth: 0, horizontalDistance: 10 },
        { horizontalAngle: 270, horizontalDistance: 20 },
      ],
      traverseType: 'loop',
      adjustmentMethod: 'compass',
    };

    const result = calculateTraverse(traverseData);
    const [leg1, leg2] = result.coordDiffs;

    // Compass rule splits the closure error in proportion to distance, so
    // the 20m leg should receive exactly twice the correction of the 10m leg.
    expect(Math.abs(leg2.departureCorrection)).toBeCloseTo(
      2 * Math.abs(leg1.departureCorrection),
      6
    );
    expect(Math.abs(leg2.latitudeCorrection)).toBeCloseTo(
      2 * Math.abs(leg1.latitudeCorrection),
      6
    );
  });

  it('distributes Transit correction proportionally to each leg\'s own coordinate difference, unlike Compass', () => {
    // Same two legs as the Compass test, but leg 1 (due north) has a
    // departure of ~0, so under the Transit rule it should receive ~0
    // easting correction even though it has real distance.
    const traverseData = {
      stations: [{ stationName: 'A' }],
      observations: [
        { azimuth: 0, horizontalDistance: 10 },
        { horizontalAngle: 270, horizontalDistance: 20 },
      ],
      traverseType: 'loop',
      adjustmentMethod: 'transit',
    };

    const result = calculateTraverse(traverseData);
    const [leg1, leg2] = result.coordDiffs;

    expect(leg1.departureCorrection).toBeCloseTo(0, 6);
    expect(Math.abs(leg2.departureCorrection)).toBeGreaterThan(0);
  });

  it('snaps to a known station\'s coordinates instead of the accumulated total', () => {
    const traverseData = {
      stations: [
        { stationName: 'A', easting: 0, northing: 0, isKnownPoint: true },
        { stationName: 'B', easting: 500, northing: 500, isKnownPoint: true },
      ],
      observations: [
        // Deliberately "wrong" distance/azimuth so the accumulated position
        // would NOT be (500, 500) without snapping.
        { azimuth: 45, horizontalDistance: 10, toStation: 'B' },
      ],
      traverseType: 'closed',
      adjustmentMethod: 'none',
    };

    const result = calculateTraverse(traverseData);
    const last = result.calculatedCoordinates[result.calculatedCoordinates.length - 1];

    expect(last.easting).toBe(500);
    expect(last.northing).toBe(500);
    expect(last.isKnownPoint).toBe(true);
  });
});
