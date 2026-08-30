import { describe, it, expect } from 'vitest';
import { calculateHeightOfCollimation } from '../../utils/heightOfCollimation.js';

// Hand-verified textbook-style levelling run:
// A (BM, RL=100.000) --BS 1.115--> HoC 101.115
// B (IS 1.605)                     RL = 101.115 - 1.605 = 99.510
// C (FS 1.325, BS 1.825)           RL = 101.115 - 1.325 = 99.790, new HoC = 99.790 + 1.825 = 101.615
// D (FS 0.965)                     RL = 101.615 - 0.965 = 100.650
const standardRun = [
  { pointId: 1, stationName: 'A', backSight: 1.115, interval: 0 },
  { pointId: 2, stationName: 'B', intermediateSight: 1.605, interval: 20 },
  { pointId: 3, stationName: 'C', backSight: 1.825, foreSight: 1.325, interval: 40 },
  { pointId: 4, stationName: 'D', foreSight: 0.965, interval: 60 },
];

describe('calculateHeightOfCollimation', () => {
  it('computes reduced levels matching a hand-verified levelling run', () => {
    const result = calculateHeightOfCollimation(standardRun, 100.0);

    expect(result.points[0].reducedLevel).toBe(100.0);
    expect(result.points[1].reducedLevel).toBeCloseTo(99.51, 3);
    expect(result.points[2].reducedLevel).toBeCloseTo(99.79, 3);
    expect(result.points[3].reducedLevel).toBeCloseTo(100.65, 3);
  });

  it('carries the height of collimation through a change point', () => {
    const result = calculateHeightOfCollimation(standardRun, 100.0);

    expect(result.points[0].heightOfCollimation).toBeCloseTo(101.115, 3);
    expect(result.points[2].heightOfCollimation).toBeCloseTo(101.615, 3);
  });

  it('passes the arithmetic check when the run is internally consistent', () => {
    const result = calculateHeightOfCollimation(standardRun, 100.0);

    expect(result.summary.arithmeticCheck.bsMinusFs).toBeCloseTo(0.65, 3);
    expect(result.summary.arithmeticCheck.lastMinusFirstRL).toBeCloseTo(0.65, 3);
    expect(result.summary.arithmeticCheck.isValid).toBe(true);
    expect(result.summary.closingError).toBeCloseTo(0.65, 3);
  });

  it('flags the arithmetic check as invalid when a benchmark is missing its backsight', () => {
    // A has no backsight, so the HoC chain never starts (currentHoC stays
    // null). B's foresight still gets summed into foreSightSum even though
    // B's RL falls back to inheriting A's RL instead of being derived from
    // it — exactly the kind of data-entry mistake this check exists to catch.
    const brokenRun = [
      { pointId: 1, stationName: 'A', interval: 0 },
      { pointId: 2, stationName: 'B', foreSight: 1.0, interval: 10 },
    ];

    const result = calculateHeightOfCollimation(brokenRun, 100.0);

    expect(result.summary.arithmeticCheck.bsMinusFs).toBeCloseTo(-1.0, 3);
    expect(result.summary.arithmeticCheck.lastMinusFirstRL).toBeCloseTo(0, 3);
    expect(result.summary.arithmeticCheck.isValid).toBe(false);
  });

  it('derives cross-section point elevations from the centerline point at the same station', () => {
    const withCrossSection = [
      { pointId: 1, stationName: 'A', backSight: 1.0, interval: 0 },
      {
        pointId: 2,
        stationName: 'S1',
        intermediateSight: 1.2,
        crossSectionType: 'center',
        interval: 20,
      },
      {
        pointId: 3,
        stationName: 'S1',
        intermediateSight: 1.7,
        crossSectionType: 'left',
        offset: 5,
        interval: 20,
      },
    ];

    const result = calculateHeightOfCollimation(withCrossSection, 100.0);

    // Center point: RL = HoC(101.0) - IS(1.2) = 99.800
    const center = result.points.find((p) => p.crossSectionType === 'center' && p.stationName === 'S1');
    expect(center.reducedLevel).toBeCloseTo(99.8, 3);

    // Left point reads 0.5m more on the staff than center, so the ground is
    // 0.5m lower there: RL = 99.800 - 0.5 = 99.300
    const left = result.points.find((p) => p.crossSectionType === 'left');
    expect(left.reducedLevel).toBeCloseTo(99.3, 3);
  });

  it('falls back through multiple stations without leaving a centerline RL null', () => {
    // Reproduces a real bug found while testing the cross-section survey
    // form's "Load Test Data" sample: each station's center reading is a
    // lone backsight (no foresight to close the previous setup), so the
    // HoC never advances past A, and every center point has to fall back
    // to the previous point's RL. The bug was that the fallback used
    // calculatedPoints[i - 1] — the raw array predecessor — which for a
    // station following a cross-section block is an unresolved left/right
    // point (still null, since those are only resolved in a second pass
    // *after* this loop finishes), so the fallback silently failed and
    // left B, and every station after it, with reducedLevel: null.
    const multiStationRun = [
      { pointId: 1, stationName: 'A', backSight: 1.5, interval: 0 },
      { pointId: 2, stationName: 'B', backSight: 2.17, crossSectionType: 'center', interval: 10 },
      { pointId: 3, stationName: 'B', intermediateSight: 1.3, crossSectionType: 'left', offset: 10, interval: 10 },
      { pointId: 4, stationName: 'B', intermediateSight: 2.0, crossSectionType: 'right', offset: 10, interval: 10 },
      { pointId: 5, stationName: 'C', backSight: 1.265, crossSectionType: 'center', interval: 20 },
      { pointId: 6, stationName: 'C', intermediateSight: 1.25, crossSectionType: 'left', offset: 10, interval: 20 },
    ];

    const result = calculateHeightOfCollimation(multiStationRun, 100.0);

    const stationRL = (name, type) =>
      result.points.find((p) => p.stationName === name && p.crossSectionType === type)
        .reducedLevel;

    expect(stationRL('A', 'center')).toBe(100.0);
    expect(stationRL('B', 'center')).not.toBeNull();
    expect(stationRL('C', 'center')).not.toBeNull();
    // With no foresight anywhere to re-derive elevation, both centers can
    // only fall back to the last known centerline RL (A's), same as B's.
    expect(stationRL('B', 'center')).toBeCloseTo(100.0, 3);
    expect(stationRL('C', 'center')).toBeCloseTo(100.0, 3);
  });

  it('re-derives the height of collimation after a backsight-only setup change', () => {
    // A backsight with no matching foresight opens a new instrument setup
    // (e.g. the surveyor moved but didn't record a closing foresight at the
    // old position). Before this fix, currentHoC was never updated for such
    // a row, so every point reduced after it used a stale instrument height.
    const points = [
      { pointId: 1, stationName: 'BM', backSight: 1.5, interval: 0 },
      { pointId: 2, stationName: 'P2', intermediateSight: 1.0, interval: 10 },
      { pointId: 3, stationName: 'P3', backSight: 2.0, interval: 20 },
      { pointId: 4, stationName: 'P4', foreSight: 1.0, interval: 30 },
    ];

    const result = calculateHeightOfCollimation(points, 100);

    expect(result.points[1].reducedLevel).toBeCloseTo(100.5, 3);
    expect(result.points[2].reducedLevel).toBeCloseTo(100.5, 3);
    // P4 = new HoC (100.5 + 2.0 = 102.5) - FS(1.0) = 101.5, not the stale
    // 100.5 the bug would have produced by reusing the pre-P3 HoC of 101.5.
    expect(result.points[3].reducedLevel).toBeCloseTo(101.5, 3);
  });

  it('computes the arithmetic check off the last centerline point, not the raw last row', () => {
    // A survey commonly ends with a station's left/right cross-section rows
    // after its centerline (closing) point — those aren't valid endpoints
    // for the last-RL-minus-first-RL check, even though they're the last
    // rows in the array.
    const endsInCrossSection = [
      { pointId: 1, stationName: 'A', backSight: 1.5, interval: 0 },
      {
        pointId: 2,
        stationName: 'B',
        foreSight: 1.0,
        crossSectionType: 'center',
        interval: 20,
      },
      {
        pointId: 3,
        stationName: 'B',
        intermediateSight: 1.8,
        crossSectionType: 'left',
        offset: 5,
        interval: 20,
      },
    ];

    const result = calculateHeightOfCollimation(endsInCrossSection, 100);

    // Centerline: A=100, B (closing FS) = 101.5-1.0=100.5 -> ΣBS-ΣFS = 0.5,
    // lastMinusFirstRL = 0.5 -> matches, so the check is valid despite the
    // array's actual last row being an unrelated cross-section point.
    expect(result.summary.arithmeticCheck.lastMinusFirstRL).toBeCloseTo(0.5, 3);
    expect(result.summary.closingError).toBeCloseTo(0.5, 3);
    expect(result.summary.arithmeticCheck.bsMinusFs).toBeCloseTo(0.5, 3);
    expect(result.summary.arithmeticCheck.isValid).toBe(true);
  });

  it('throws when points are missing or empty', () => {
    expect(() => calculateHeightOfCollimation([], 100.0)).toThrow();
    expect(() => calculateHeightOfCollimation(null, 100.0)).toThrow();
  });

  it('throws when the benchmark elevation is missing or invalid', () => {
    expect(() => calculateHeightOfCollimation(standardRun, undefined)).toThrow();
    expect(() => calculateHeightOfCollimation(standardRun, NaN)).toThrow();
  });
});
