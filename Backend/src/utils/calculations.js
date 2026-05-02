/**
 * Coordinate geometry helpers for traverse and COGO work.
 */

/**
 * Compute distance and azimuth between two known points.
 * Uses inverse calculation: atan2(ΔE, ΔN) gives bearing from north, clockwise.
 *
 * @param {Object} point1 - first point with { easting, northing }
 * @param {Object} point2 - second point with { easting, northing }
 * @returns {{ distance: number, azimuth: number }} distance in coordinate units, azimuth in degrees (0-360)
 */
const calculateFromRectangular = (point1, point2) => {
  const deltaE = point2.easting - point1.easting;
  const deltaN = point2.northing - point1.northing;

  const distance = Math.sqrt(deltaE * deltaE + deltaN * deltaN);

  let azimuth = Math.atan2(deltaE, deltaN) * (180 / Math.PI);
  azimuth = (azimuth + 360) % 360; // normalize to 0-360

  return {
    distance,
    azimuth,
  };
};

/**
 * Compute new point coordinates from a start point, distance, and bearing.
 * Forward calculation: E = startE + dist × sin(az), N = startN + dist × cos(az).
 *
 * @param {Object} startPoint - starting point with { easting, northing }
 * @param {number} distance - distance to the new point
 * @param {number} azimuth - bearing in degrees (0-360, clockwise from north)
 * @returns {{ easting: number, northing: number }}
 */
const calculateToRectangular = (startPoint, distance, azimuth) => {
  const azimuthRad = azimuth * (Math.PI / 180);

  const easting = startPoint.easting + distance * Math.sin(azimuthRad);
  const northing = startPoint.northing + distance * Math.cos(azimuthRad);

  return {
    easting,
    northing,
  };
};

/**
 * Angle between two bearings. Always returns the smaller angle (0-180°).
 *
 * @param {number} azimuth1 - first bearing in degrees
 * @param {number} azimuth2 - second bearing in degrees
 * @returns {number} included angle in degrees (0-180)
 */
const calculateAngleBetweenAzimuths = (azimuth1, azimuth2) => {
  azimuth1 = ((azimuth1 % 360) + 360) % 360;
  azimuth2 = ((azimuth2 % 360) + 360) % 360;

  let angle = Math.abs(azimuth1 - azimuth2);
  if (angle > 180) {
    angle = 360 - angle;
  }

  return angle;
};

/**
 * Deflection angle from a back azimuth to a forward azimuth,
 * with left/right direction indicator.
 *
 * @param {number} backAzimuth - incoming bearing in degrees
 * @param {number} forwardAzimuth - outgoing bearing in degrees
 * @returns {{ angle: number, direction: 'right' | 'left' }}
 */
const calculateDeflectionAngle = (backAzimuth, forwardAzimuth) => {
  backAzimuth = ((backAzimuth % 360) + 360) % 360;
  forwardAzimuth = ((forwardAzimuth % 360) + 360) % 360;

  // Clockwise rotation from back to forward
  let clockwiseAngle = (forwardAzimuth - backAzimuth + 360) % 360;

  const direction = clockwiseAngle <= 180 ? 'right' : 'left';
  const angle = clockwiseAngle <= 180 ? clockwiseAngle : 360 - clockwiseAngle;

  return {
    angle,
    direction,
  };
};

export const math = {
  calculateFromRectangular,
  calculateToRectangular,
  calculateAngleBetweenAzimuths,
  calculateDeflectionAngle,
};
