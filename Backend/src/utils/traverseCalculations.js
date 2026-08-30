/**
 * Traverse Calculation Utilities
 * Supports open, closed, and loop traverses.
 * Adjustment methods: Compass (Bowditch), Transit, or none.
 */

/**
 * @param {number} degrees
 * @returns {number} radians
 */
const toRadians = (degrees) => (degrees * Math.PI) / 180;

/**
 * @param {number} radians
 * @returns {number} degrees
 */
const toDegrees = (radians) => (radians * 180) / Math.PI;

/**
 * Convert an angle from gon or radian to degrees.
 *
 * @param {number} angle - angle value in the given unit
 * @param {string} unit - 'gon', 'radian', or 'degree'
 * @returns {number} angle in degrees
 */
const toDegreesFromUnit = (angle, unit) => {
  switch (unit) {
    case 'gon':
      return angle * 0.9; // 1 gon = 0.9 degrees
    case 'radian':
      return toDegrees(angle);
    default:
      return angle;
  }
};

/**
 * Normalize an angle to the range 0–360°.
 *
 * @param {number} angle - angle in degrees (can be negative or > 360)
 * @returns {number} normalized angle in degrees
 */
const normalizeAngle = (angle) => {
  let a = angle % 360;
  if (a < 0) a += 360;
  return a;
};

/**
 * Project slope distance onto the horizontal plane using zenith angle.
 *
 * @param {number} slopeDistance - measured slope distance
 * @param {number} zenithAngle - zenith angle in degrees (90° = horizontal)
 * @returns {number} horizontal distance
 */
const calcHorizontalDistance = (slopeDistance, zenithAngle) => {
  if (!slopeDistance) return 0;
  if (!zenithAngle || zenithAngle === 90) return slopeDistance;
  return slopeDistance * Math.sin(toRadians(zenithAngle));
};

/**
 * Elevation change from slope distance and zenith angle,
 * corrected for instrument and target heights.
 *
 * @param {number} slopeDistance - measured slope distance
 * @param {number} zenithAngle - zenith angle in degrees
 * @param {number} instrumentHeight - height of instrument above ground
 * @param {number} targetHeight - height of target/prism above ground
 * @returns {number} elevation difference
 */
const calcDeltaElevation = (slopeDistance, zenithAngle, instrumentHeight = 0, targetHeight = 0) => {
  if (!slopeDistance || !zenithAngle) return 0;
  return slopeDistance * Math.cos(toRadians(zenithAngle)) + instrumentHeight - targetHeight;
};

/**
 * Walk forward through observations computing azimuth at each leg.
 * For each leg: back azimuth = previous forward azimuth ± 180°,
 * then new forward azimuth = back azimuth + observed horizontal angle.
 *
 * @param {Array} observations - array of observation objects with horizontalAngle and optional azimuth
 * @param {Array} stations - array of station objects
 * @param {number} startAzimuth - initial azimuth in degrees
 * @param {string} angleUnit - 'degree', 'gon', or 'radian'
 * @returns {Array<number>} computed azimuth for each observation leg
 */
const calculateAzimuths = (observations, stations, startAzimuth, angleUnit) => {
  const azimuths = [];
  let currentAzimuth = startAzimuth;

  for (let i = 0; i < observations.length; i++) {
    const obs = observations[i];
    const angleDeg = toDegreesFromUnit(obs.horizontalAngle || 0, angleUnit);

    if (i === 0 && obs.azimuth != null) {
      // First observation has a known azimuth — use it directly
      currentAzimuth = obs.azimuth;
    } else if (obs.horizontalAngle != null) {
      // Compute forward azimuth from back azimuth + observed angle
      const backAzimuth = normalizeAngle(currentAzimuth + 180);
      currentAzimuth = normalizeAngle(backAzimuth + angleDeg);
    }

    azimuths.push(currentAzimuth);
  }

  return azimuths;
};

/**
 * Compute departures (ΔE) and latitudes (ΔN) for each leg
 * from the horizontal distance and azimuth.
 *
 * @param {Array} observations - observation objects with distance data
 * @param {Array<number>} azimuths - computed azimuth per leg
 * @param {string} angleUnit - angle unit for zenith angle conversion
 * @returns {Array<{ departure: number, latitude: number, distance: number, azimuth: number }>}
 */
const calculateCoordDifferences = (observations, azimuths, angleUnit) => {
  return observations.map((obs, i) => {
    const dist = obs.horizontalDistance ||
      calcHorizontalDistance(obs.slopeDistance, toDegreesFromUnit(obs.zenithAngle || 90, angleUnit));
    const azRad = toRadians(azimuths[i]);

    return {
      departure: dist * Math.sin(azRad),  // ΔE (easting component)
      latitude: dist * Math.cos(azRad),    // ΔN (northing component)
      distance: dist,
      azimuth: azimuths[i],
    };
  });
};

/**
 * Compute linear closure error for the traverse.
 * For closed traverses, compares accumulated deltas against the known coordinate difference.
 * For loop traverses, the accumulated deltas should be zero.
 *
 * @param {Array} coordDiffs - coordinate differences per leg
 * @param {Array} stations - station objects with known point flags
 * @param {string} traverseType - 'open', 'closed', or 'loop'
 * @returns {{ closureEasting: number, closureNorthing: number, linearError: number, totalDistance: number, relativeAccuracy: number, precisionRatio: string }}
 */
const calculateClosure = (coordDiffs, stations, traverseType) => {
  const totalDeparture = coordDiffs.reduce((sum, d) => sum + d.departure, 0);
  const totalLatitude = coordDiffs.reduce((sum, d) => sum + d.latitude, 0);
  const totalDistance = coordDiffs.reduce((sum, d) => sum + d.distance, 0);

  if (traverseType === 'open') {
    // An open traverse never returns to a known point, so there is no
    // closure error to report — the raw sum of departures/latitudes is
    // just the traverse's net displacement, not a meaningful "error".
    // Reporting it as one previously showed a fabricated closure/precision
    // for traverses that were never meant to close.
    return {
      closureEasting: null,
      closureNorthing: null,
      linearError: null,
      totalDistance,
      relativeAccuracy: null,
      precisionRatio: null,
    };
  }

  let closureEasting = totalDeparture;
  let closureNorthing = totalLatitude;

  if (traverseType === 'closed' && stations.length >= 2) {
    // For closed traverses: closure = accumulated - expected
    const firstKnown = stations.find((s) => s.isKnownPoint);
    const lastKnown = [...stations].reverse().find((s) => s.isKnownPoint);

    if (firstKnown && lastKnown && firstKnown !== lastKnown) {
      const expectedDE = (lastKnown.easting || 0) - (firstKnown.easting || 0);
      const expectedDN = (lastKnown.northing || 0) - (firstKnown.northing || 0);
      closureEasting = totalDeparture - expectedDE;
      closureNorthing = totalLatitude - expectedDN;
    }
  }
  // For loop traverses, closure is just the raw totals (should be near zero)

  const linearError = Math.sqrt(closureEasting ** 2 + closureNorthing ** 2);
  const relativeAccuracy = totalDistance > 0 ? linearError / totalDistance : 0;
  const precisionDenom = relativeAccuracy > 0 ? Math.round(1 / relativeAccuracy) : Infinity;
  const precisionRatio = precisionDenom === Infinity ? '∞' : `1:${precisionDenom}`;

  return {
    closureEasting,
    closureNorthing,
    linearError,
    totalDistance,
    relativeAccuracy,
    precisionRatio,
  };
};

/**
 * Angular closure: compare the sum of observed angles against
 * the theoretical sum for a polygon — (n-2) × 180°.
 *
 * @param {Array} observations - observation objects with horizontalAngle
 * @param {Array} stations - station objects
 * @param {string} traverseType - 'closed' or 'loop'
 * @param {string} angleUnit - angle unit
 * @returns {{ totalAngle: number, theoreticalSum: number, angularError: number, angularCorrection: number, correctionPerAngle: number }}
 */
const calculateAngularClosure = (observations, stations, traverseType, angleUnit) => {
  const n = observations.length;
  if (n === 0) return { angularError: 0, angularCorrection: 0 };

  const totalAngle = observations.reduce(
    (sum, obs) => sum + toDegreesFromUnit(obs.horizontalAngle || 0, angleUnit),
    0
  );

  let theoreticalSum = 0;
  if (traverseType === 'loop' || traverseType === 'closed') {
    // Interior angles of an n-sided polygon
    theoreticalSum = (n - 2) * 180;
  }

  const angularError = totalAngle - theoreticalSum;
  // Distribute error equally across all observed angles
  const angularCorrection = n > 0 ? -angularError / n : 0;

  return {
    totalAngle,
    theoreticalSum,
    angularError,
    angularCorrection,
    correctionPerAngle: angularCorrection,
  };
};

/**
 * Bowditch (Compass) rule adjustment.
 * Distributes closure error proportionally to each leg's distance.
 * correction = -(closure × leg_distance / total_distance)
 *
 * @param {Array} coordDiffs - unadjusted coordinate differences
 * @param {Object} closure - closure object with closureEasting, closureNorthing, totalDistance
 * @returns {Array} adjusted coordinate differences with correction values
 */
const adjustCompass = (coordDiffs, closure) => {
  const { closureEasting, closureNorthing, totalDistance } = closure;
  const canAdjust =
    totalDistance > 0 && closureEasting !== null && closureNorthing !== null;

  return coordDiffs.map((diff) => {
    const depCorrection = canAdjust
      ? -(closureEasting * diff.distance) / totalDistance
      : 0;
    const latCorrection = canAdjust
      ? -(closureNorthing * diff.distance) / totalDistance
      : 0;

    return {
      ...diff,
      adjustedDeparture: diff.departure + depCorrection,
      adjustedLatitude: diff.latitude + latCorrection,
      departureCorrection: depCorrection,
      latitudeCorrection: latCorrection,
    };
  });
};

/**
 * Transit rule adjustment.
 * Distributes closure proportionally to each leg's absolute coordinate difference.
 *
 * @param {Array} coordDiffs - unadjusted coordinate differences
 * @param {Object} closure - closure object with closureEasting, closureNorthing
 * @returns {Array} adjusted coordinate differences with correction values
 */
const adjustTransit = (coordDiffs, closure) => {
  const { closureEasting, closureNorthing } = closure;
  const totalAbsDep = coordDiffs.reduce((s, d) => s + Math.abs(d.departure), 0);
  const totalAbsLat = coordDiffs.reduce((s, d) => s + Math.abs(d.latitude), 0);

  return coordDiffs.map((diff) => ({
    ...diff,
    adjustedDeparture:
      diff.departure -
      (totalAbsDep > 0
        ? (closureEasting * Math.abs(diff.departure)) / totalAbsDep
        : 0),
    adjustedLatitude:
      diff.latitude -
      (totalAbsLat > 0
        ? (closureNorthing * Math.abs(diff.latitude)) / totalAbsLat
        : 0),
    departureCorrection:
      totalAbsDep > 0
        ? -(closureEasting * Math.abs(diff.departure)) / totalAbsDep
        : 0,
    latitudeCorrection:
      totalAbsLat > 0
        ? -(closureNorthing * Math.abs(diff.latitude)) / totalAbsLat
        : 0,
  }));
};

/**
 * Build final coordinates by accumulating adjusted departures/latitudes from a starting point.
 * Known points snap to their exact coords to prevent accumulated drift.
 *
 * @param {Array} stations - station objects with optional known coordinates
 * @param {Array} adjustedDiffs - adjusted coordinate differences per leg
 * @param {Array} observations - observations with toStation names
 * @returns {Array<{ stationName: string, easting: number, northing: number, isKnownPoint: boolean }>}
 */
const calculateCoordinates = (stations, adjustedDiffs, observations) => {
  const coords = [];
  const firstStation = stations[0];
  let currentE = Number(firstStation?.easting) || 0;
  let currentN = Number(firstStation?.northing) || 0;

  coords.push({
    stationName: firstStation?.stationName || 'A',
    easting: currentE,
    northing: currentN,
    isKnownPoint: firstStation?.isKnownPoint || false,
  });

  for (let i = 0; i < adjustedDiffs.length; i++) {
    const diff = adjustedDiffs[i];
    currentE += diff.adjustedDeparture ?? diff.departure;
    currentN += diff.adjustedLatitude ?? diff.latitude;

    const toStationName = observations[i]?.toStation;
    const matchingStation = stations.find(
      (s) => s.stationName === toStationName
    );

    // Snap to known coordinates to avoid drift from accumulated rounding.
    // isNaN alone is the right guard here — a known point can legitimately
    // sit at easting/northing 0 (e.g. a local grid origin), and the old
    // `&& known !== 0` check silently refused to snap that case, letting
    // rounding drift accumulate at exactly the point meant to prevent it.
    if (matchingStation?.isKnownPoint) {
      const knownE = Number(matchingStation.easting);
      const knownN = Number(matchingStation.northing);
      if (!isNaN(knownE)) currentE = knownE;
      if (!isNaN(knownN)) currentN = knownN;
    }

    coords.push({
      stationName: toStationName || `P${i + 2}`,
      easting: currentE,
      northing: currentN,
      isKnownPoint: matchingStation?.isKnownPoint || false,
    });
  }

  return coords;
};


/**
 * Main traverse calculation — runs the full pipeline:
 * azimuths → coord differences → closure → angular closure → adjustment → final coordinates
 *
 * @param {Object} traverseData
 * @param {Array} traverseData.stations - station objects with names and optional known coordinates
 * @param {Array} traverseData.observations - observation objects with angles and distances
 * @param {string} [traverseData.traverseType='open'] - 'open', 'closed', or 'loop'
 * @param {string} [traverseData.angleUnit='degree'] - 'degree', 'gon', or 'radian'
 * @param {string} [traverseData.adjustmentMethod='none'] - 'compass', 'transit', or 'none'
 * @returns {{ success: boolean, azimuths?: Array, coordDiffs?: Array, closure?: Object, calculatedCoordinates?: Array }}
 */
export const calculateTraverse = (traverseData) => {
  const {
    stations = [],
    observations = [],
    traverseType = 'open',
    angleUnit = 'degree',
    adjustmentMethod = 'none',
  } = traverseData;

  if (observations.length === 0) {
    return {
      success: false,
      message: 'No observations to calculate',
    };
  }

  // Step 1: Starting azimuth from the first observation
  let startAzimuth = observations[0]?.azimuth || 0;

  // Step 2: Angular closure — only meaningful for a 'loop' traverse, where
  // the stations form a closed polygon and interior angles must sum to
  // (n-2)*180. A 'closed' traverse here means a LINK traverse between two
  // independently known points (see calculateClosure below); its stations
  // don't form a polygon, so the (n-2)*180 check doesn't apply — computing
  // it for a link traverse manufactures a large fake angular error and,
  // once applied, corrupts otherwise-good azimuths. Without a known closing
  // azimuth (not currently captured for closed traverses), there's no valid
  // angular check to make for that case, so it's skipped — the linear
  // (coordinate) closure below still adjusts the traverse.
  let angularClosure = null;
  if (traverseType === 'loop') {
    angularClosure = calculateAngularClosure(observations, stations, traverseType, angleUnit);
  }

  // Step 3: apply the angular correction to each turning angle so it
  // actually changes the computed coordinates, instead of being reported
  // and then silently discarded — azimuths and everything downstream are
  // now derived from the corrected angles, not the raw ones.
  const correctedObservations =
    angularClosure && angularClosure.angularCorrection
      ? observations.map((obs) =>
          obs.horizontalAngle != null
            ? { ...obs, horizontalAngle: obs.horizontalAngle + angularClosure.angularCorrection }
            : obs
        )
      : observations;

  // Step 4: Compute azimuth for each leg
  const azimuths = calculateAzimuths(correctedObservations, stations, startAzimuth, angleUnit);

  // Step 5: Departures and latitudes
  const coordDiffs = calculateCoordDifferences(correctedObservations, azimuths, angleUnit);

  // Step 6: Linear closure
  const closure = calculateClosure(coordDiffs, stations, traverseType);

  // Step 7: Apply adjustment method
  let adjustedDiffs = coordDiffs;
  if (adjustmentMethod === 'compass') {
    adjustedDiffs = adjustCompass(coordDiffs, closure);
  } else if (adjustmentMethod === 'transit') {
    adjustedDiffs = adjustTransit(coordDiffs, closure);
  } else {
    // No adjustment — just copy values through as "adjusted"
    adjustedDiffs = coordDiffs.map((d) => ({
      ...d,
      adjustedDeparture: d.departure,
      adjustedLatitude: d.latitude,
      departureCorrection: 0,
      latitudeCorrection: 0,
    }));
  }

  // Step 8: Final station coordinates
  const calculatedCoordinates = calculateCoordinates(
    stations,
    adjustedDiffs,
    correctedObservations
  );

  // Step 9: Verify residual closure after adjustment
  let adjustedClosure = null;
  if (adjustmentMethod !== 'none') {
    const adjTotalDep = adjustedDiffs.reduce((s, d) => s + (d.adjustedDeparture || 0), 0);
    const adjTotalLat = adjustedDiffs.reduce((s, d) => s + (d.adjustedLatitude || 0), 0);
    adjustedClosure = {
      closureEasting: adjTotalDep,
      closureNorthing: adjTotalLat,
      linearError: Math.sqrt(adjTotalDep ** 2 + adjTotalLat ** 2),
    };
  }

  return {
    success: true,
    azimuths,
    coordDiffs: adjustedDiffs,
    closure: {
      linearError: closure.linearError,
      angularError: angularClosure?.angularError || 0,
      relativeAccuracy: closure.relativeAccuracy,
      precisionRatio: closure.precisionRatio,
      totalDistance: closure.totalDistance,
      closureEasting: closure.closureEasting,
      closureNorthing: closure.closureNorthing,
    },
    angularClosure,
    adjustedClosure,
    calculatedCoordinates,
    adjustmentMethod,
    traverseType,
  };
};
