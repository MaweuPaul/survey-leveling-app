/**
 * Traverse Calculation Utilities
 * Supports: Open, Closed, and Loop traverses
 * Adjustment methods: Compass (Bowditch), Transit, None
 */

// Convert degrees to radians
const toRadians = (degrees) => (degrees * Math.PI) / 180;
// Convert radians to degrees
const toDegrees = (radians) => (radians * 180) / Math.PI;

// Convert angle based on unit type to degrees
const toDegreesFromUnit = (angle, unit) => {
  switch (unit) {
    case 'gon':
      return angle * 0.9; // 1 gon = 0.9 degrees
    case 'radian':
      return toDegrees(angle);
    default:
      return angle; // already degrees
  }
};

// Normalize angle to 0-360
const normalizeAngle = (angle) => {
  let a = angle % 360;
  if (a < 0) a += 360;
  return a;
};

/**
 * Calculate horizontal distance from slope distance and zenith angle
 */
const calcHorizontalDistance = (slopeDistance, zenithAngle) => {
  if (!slopeDistance) return 0;
  if (!zenithAngle || zenithAngle === 90) return slopeDistance;
  return slopeDistance * Math.sin(toRadians(zenithAngle));
};

/**
 * Calculate delta elevation from slope distance and zenith angle
 */
const calcDeltaElevation = (slopeDistance, zenithAngle, instrumentHeight = 0, targetHeight = 0) => {
  if (!slopeDistance || !zenithAngle) return 0;
  return slopeDistance * Math.cos(toRadians(zenithAngle)) + instrumentHeight - targetHeight;
};

/**
 * Calculate azimuths from horizontal angles
 * Starting from a known azimuth and working forward
 */
const calculateAzimuths = (observations, stations, startAzimuth, angleUnit) => {
  const azimuths = [];
  let currentAzimuth = startAzimuth;

  for (let i = 0; i < observations.length; i++) {
    const obs = observations[i];
    const angleDeg = toDegreesFromUnit(obs.horizontalAngle || 0, angleUnit);

    if (i === 0 && obs.azimuth != null) {
      // Use provided azimuth for first observation
      currentAzimuth = obs.azimuth;
    } else if (obs.horizontalAngle != null) {
      // Forward azimuth = back azimuth + observed angle
      // Back azimuth = forward azimuth of previous leg ± 180
      const backAzimuth = normalizeAngle(currentAzimuth + 180);
      currentAzimuth = normalizeAngle(backAzimuth + angleDeg);
    }

    azimuths.push(currentAzimuth);
  }

  return azimuths;
};

/**
 * Calculate coordinate differences (departures and latitudes)
 */
const calculateCoordDifferences = (observations, azimuths, angleUnit) => {
  return observations.map((obs, i) => {
    const dist = obs.horizontalDistance ||
      calcHorizontalDistance(obs.slopeDistance, toDegreesFromUnit(obs.zenithAngle || 90, angleUnit));
    const azRad = toRadians(azimuths[i]);

    return {
      departure: dist * Math.sin(azRad), // ΔE (Easting)
      latitude: dist * Math.cos(azRad),   // ΔN (Northing)
      distance: dist,
      azimuth: azimuths[i],
    };
  });
};

/**
 * Calculate traverse closure errors
 */
const calculateClosure = (coordDiffs, stations, traverseType) => {
  const totalDeparture = coordDiffs.reduce((sum, d) => sum + d.departure, 0);
  const totalLatitude = coordDiffs.reduce((sum, d) => sum + d.latitude, 0);
  const totalDistance = coordDiffs.reduce((sum, d) => sum + d.distance, 0);

  let closureEasting = totalDeparture;
  let closureNorthing = totalLatitude;

  // For closed traverse, compare with known coordinates
  if (traverseType === 'closed' && stations.length >= 2) {
    const firstKnown = stations.find((s) => s.isKnownPoint);
    const lastKnown = [...stations].reverse().find((s) => s.isKnownPoint);

    if (firstKnown && lastKnown && firstKnown !== lastKnown) {
      const expectedDE = (lastKnown.easting || 0) - (firstKnown.easting || 0);
      const expectedDN = (lastKnown.northing || 0) - (firstKnown.northing || 0);
      closureEasting = totalDeparture - expectedDE;
      closureNorthing = totalLatitude - expectedDN;
    }
  }

  // For loop traverse, closure should be zero (return to start)
  // closureEasting and closureNorthing are already the errors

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
 * Calculate angular closure for closed/loop traverses
 */
const calculateAngularClosure = (observations, stations, traverseType, angleUnit) => {
  const n = observations.length; // number of angles
  if (n === 0) return { angularError: 0, angularCorrection: 0 };

  const totalAngle = observations.reduce(
    (sum, obs) => sum + toDegreesFromUnit(obs.horizontalAngle || 0, angleUnit),
    0
  );

  let theoreticalSum = 0;
  if (traverseType === 'loop') {
    // Interior angles of polygon: (n - 2) * 180
    theoreticalSum = (n - 2) * 180;
  } else if (traverseType === 'closed') {
    // For a closed traverse with known bearings at both ends
    theoreticalSum = (n - 2) * 180; // simplified
  }

  const angularError = totalAngle - theoreticalSum;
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
 * Apply Compass (Bowditch) Rule adjustment
 * correction = -(closure * leg_distance / total_distance)
 */
const adjustCompass = (coordDiffs, closure) => {
  const { closureEasting, closureNorthing, totalDistance } = closure;

  return coordDiffs.map((diff) => ({
    ...diff,
    adjustedDeparture:
      diff.departure - (closureEasting * diff.distance) / totalDistance,
    adjustedLatitude:
      diff.latitude - (closureNorthing * diff.distance) / totalDistance,
    departureCorrection: -(closureEasting * diff.distance) / totalDistance,
    latitudeCorrection: -(closureNorthing * diff.distance) / totalDistance,
  }));
};

/**
 * Apply Transit Rule adjustment
 * correction proportional to absolute coordinate difference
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
 * Calculate final coordinates from adjusted departures/latitudes
 */
const calculateCoordinates = (stations, adjustedDiffs, observations) => {
  const coords = [];
  const firstStation = stations[0];
  // Parse as numbers — empty string '' coerces to 0 with Number()
  let currentE = Number(firstStation?.easting) || 0;
  let currentN = Number(firstStation?.northing) || 0;

  // First station
  coords.push({
    stationName: firstStation?.stationName || 'A',
    easting: currentE,
    northing: currentN,
    isKnownPoint: firstStation?.isKnownPoint || false,
  });

  // Calculate each subsequent station
  for (let i = 0; i < adjustedDiffs.length; i++) {
    const diff = adjustedDiffs[i];
    currentE += diff.adjustedDeparture ?? diff.departure;
    currentN += diff.adjustedLatitude ?? diff.latitude;

    const toStationName = observations[i]?.toStation;
    const matchingStation = stations.find(
      (s) => s.stationName === toStationName
    );

    // If this is a known station, snap to its exact coords (avoids drift)
    if (matchingStation?.isKnownPoint) {
      const knownE = Number(matchingStation.easting);
      const knownN = Number(matchingStation.northing);
      if (!isNaN(knownE) && knownE !== 0) currentE = knownE;
      if (!isNaN(knownN) && knownN !== 0) currentN = knownN;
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
 * Main traverse calculation function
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

  // Step 1: Determine starting azimuth
  let startAzimuth = observations[0]?.azimuth || 0;

  // Step 2: Calculate azimuths
  const azimuths = calculateAzimuths(observations, stations, startAzimuth, angleUnit);

  // Step 3: Calculate coordinate differences
  const coordDiffs = calculateCoordDifferences(observations, azimuths, angleUnit);

  // Step 4: Calculate closure
  const closure = calculateClosure(coordDiffs, stations, traverseType);

  // Step 5: Angular closure (for closed/loop)
  let angularClosure = null;
  if (traverseType === 'closed' || traverseType === 'loop') {
    angularClosure = calculateAngularClosure(observations, stations, traverseType, angleUnit);
  }

  // Step 6: Apply adjustment
  let adjustedDiffs = coordDiffs;
  if (adjustmentMethod === 'compass') {
    adjustedDiffs = adjustCompass(coordDiffs, closure);
  } else if (adjustmentMethod === 'transit') {
    adjustedDiffs = adjustTransit(coordDiffs, closure);
  } else {
    // No adjustment — copy as adjusted
    adjustedDiffs = coordDiffs.map((d) => ({
      ...d,
      adjustedDeparture: d.departure,
      adjustedLatitude: d.latitude,
      departureCorrection: 0,
      latitudeCorrection: 0,
    }));
  }

  // Step 7: Calculate final coordinates
  const calculatedCoordinates = calculateCoordinates(
    stations,
    adjustedDiffs,
    observations
  );

  // Step 8: Calculate adjusted closure (after adjustment)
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
