import { describe, it, expect } from 'vitest';
import { calculateRiseAndFall } from '../../utils/riseAndFall.js';

// Same physical levelling run as the Height of Collimation test — Rise &
// Fall should land on the same reduced levels via a different method.
// A (BM, RL=100.000)
// B (IS 1.605):            diff = prevBS(1.115) - IS(1.605) = -0.490 (fall) -> RL 99.510
// C (BS 1.825, FS 1.325):  diff = prevIS(1.605) - FS(1.325) = +0.280 (rise) -> RL 99.790
// D (FS 0.965):            diff = lastBS(1.825) - FS(0.965) = +0.860 (rise) -> RL 100.650
const standardRun = [
  { pointId: 1, stationName: 'A', backSight: 1.115, interval: 0 },
  { pointId: 2, stationName: 'B', intermediateSight: 1.605, interval: 20 },
  { pointId: 3, stationName: 'C', backSight: 1.825, foreSight: 1.325, interval: 40 },
  { pointId: 4, stationName: 'D', foreSight: 0.965, interval: 60 },
];

describe('calculateRiseAndFall', () => {
  it('computes reduced levels matching the equivalent Height of Collimation run', () => {
    const result = calculateRiseAndFall(standardRun, 100.0);

    expect(result.points[0].reducedLevel).toBe(100.0);
    expect(result.points[1].reducedLevel).toBeCloseTo(99.51, 3);
    expect(result.points[2].reducedLevel).toBeCloseTo(99.79, 3);
    expect(result.points[3].reducedLevel).toBeCloseTo(100.65, 3);
  });

  it('classifies each height difference as a rise or a fall', () => {
    const result = calculateRiseAndFall(standardRun, 100.0);

    expect(result.points[1].movementType).toBe('fall');
    expect(result.points[1].fall).toBeCloseTo(0.49, 3);
    expect(result.points[1].rise).toBeNull();

    expect(result.points[2].movementType).toBe('rise');
    expect(result.points[2].rise).toBeCloseTo(0.28, 3);

    expect(result.points[3].movementType).toBe('rise');
    expect(result.points[3].rise).toBeCloseTo(0.86, 3);
  });

  it('walks back to the last backsight for consecutive foresights', () => {
    // D has no intermediate sight of its own to chain from — the algorithm
    // must look back past C to find the last recorded backsight (also C's,
    // in this dataset) rather than using C's foresight.
    const result = calculateRiseAndFall(standardRun, 100.0);
    expect(result.points[3].heightDifference).toBeCloseTo(0.86, 3);
  });

  it('agrees across all three arithmetic checks when the run is consistent', () => {
    const result = calculateRiseAndFall(standardRun, 100.0);
    const check = result.summary.arithmeticCheck;

    expect(check.bsMinusFs).toBeCloseTo(0.65, 3);
    expect(check.riseMinusFall).toBeCloseTo(0.65, 3);
    expect(check.lastMinusFirstRL).toBeCloseTo(0.65, 3);
    expect(check.isValid).toBe(true);
    expect(result.summary.totalRise).toBeCloseTo(1.14, 3);
    expect(result.summary.totalFall).toBeCloseTo(0.49, 3);
  });

  it('uses survey entry order for the arithmetic check, not a re-sort by interval', () => {
    // interval is each point's own spacing, not a chainage — sorting by it
    // reorders the survey whenever spacings differ and disagrees with
    // heightOfCollimation.js (which uses entry order) on identical input.
    const points = [
      { pointId: 1, stationName: 'BM', backSight: 1.5, interval: 0 },
      { pointId: 2, stationName: 'P2', intermediateSight: 1.2, interval: 20 },
      { pointId: 3, stationName: 'P3', intermediateSight: 1.1, interval: 50 },
      { pointId: 4, stationName: 'P4', foreSight: 1.0, interval: 10 },
    ];

    const result = calculateRiseAndFall(points, 100);
    const check = result.summary.arithmeticCheck;

    // P4 (last by entry order, but NOT last by interval) closes at 100.5.
    expect(result.points[3].reducedLevel).toBeCloseTo(100.5, 3);
    expect(check.lastMinusFirstRL).toBeCloseTo(0.5, 3);
    expect(check.bsMinusFs).toBeCloseTo(0.5, 3);
    expect(check.isValid).toBe(true);
  });

  it('preserves crossSectionType and offset even though it does not use them', () => {
    // Found while live-testing the cross-section feature: these fields were
    // silently dropped during point normalization, so every left/right
    // point round-tripped as an indistinguishable 'center' at offset 0 —
    // collapsing a cross-section chart to a single stack of points.
    const points = [
      { pointId: 1, stationName: 'A', backSight: 1.5, interval: 0, crossSectionType: 'center' },
      { pointId: 2, stationName: 'B', intermediateSight: 1.2, interval: 20, crossSectionType: 'center' },
      { pointId: 3, stationName: 'B', intermediateSight: 1.8, interval: 20, crossSectionType: 'left', offset: 5 },
    ];

    const result = calculateRiseAndFall(points, 100);

    expect(result.points[2].crossSectionType).toBe('left');
    expect(result.points[2].offset).toBe(5);
  });

  it('throws when points are missing or empty', () => {
    expect(() => calculateRiseAndFall([], 100.0)).toThrow();
    expect(() => calculateRiseAndFall(undefined, 100.0)).toThrow();
  });

  it('throws when the benchmark elevation is missing or invalid', () => {
    expect(() => calculateRiseAndFall(standardRun, null)).toThrow();
    expect(() => calculateRiseAndFall(standardRun, NaN)).toThrow();
  });
});
