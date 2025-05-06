/**
 * Calculate distance and azimuth between two points using rectangular coordinates
 * @param {Object} point1 - First point with easting and northing properties
 * @param {Object} point2 - Second point with easting and northing properties
 * @returns {Object} Object containing distance and azimuth values
 */
const calculateFromRectangular = (point1, point2) => {
  // Calculate differences in coordinates
  const deltaE = point2.easting - point1.easting;
  const deltaN = point2.northing - point1.northing;

  // Calculate distance using Pythagorean theorem
  const distance = Math.sqrt(deltaE * deltaE + deltaN * deltaN);

  // Calculate azimuth (angle from north, clockwise)
  // Math.atan2 returns angle in radians, convert to degrees
  let azimuth = Math.atan2(deltaE, deltaN) * (180 / Math.PI);

  // Normalize azimuth to 0-360 degrees
  azimuth = (azimuth + 360) % 360;

  return {
    distance,
    azimuth,
  };
};

/**
 * Calculate rectangular coordinates from a point, distance and azimuth
 * @param {Object} startPoint - Starting point with easting and northing properties
 * @param {number} distance - Distance to the new point
 * @param {number} azimuth - Azimuth (bearing) in degrees
 * @returns {Object} New point with easting and northing properties
 */
const calculateToRectangular = (startPoint, distance, azimuth) => {
  // Convert azimuth from degrees to radians
  const azimuthRad = azimuth * (Math.PI / 180);

  // Calculate new coordinates
  const easting = startPoint.easting + distance * Math.sin(azimuthRad);
  const northing = startPoint.northing + distance * Math.cos(azimuthRad);

  return {
    easting,
    northing,
  };
};

/**
 * Calculate angle between two azimuths
 * @param {number} azimuth1 - First azimuth in degrees
 * @param {number} azimuth2 - Second azimuth in degrees
 * @returns {number} Angle between azimuths in degrees (0-180)
 */
const calculateAngleBetweenAzimuths = (azimuth1, azimuth2) => {
  // Normalize both azimuths to 0-360
  azimuth1 = ((azimuth1 % 360) + 360) % 360;
  azimuth2 = ((azimuth2 % 360) + 360) % 360;

  // Calculate the absolute difference
  let angle = Math.abs(azimuth1 - azimuth2);

  // Get the smaller angle
  if (angle > 180) {
    angle = 360 - angle;
  }

  return angle;
};

/**
 * Calculate deflection angle from a back azimuth to a forward azimuth
 * @param {number} backAzimuth - Back azimuth in degrees
 * @param {number} forwardAzimuth - Forward azimuth in degrees
 * @returns {Object} Object with angle value and direction (right/left)
 */
const calculateDeflectionAngle = (backAzimuth, forwardAzimuth) => {
  // Normalize both azimuths to 0-360
  backAzimuth = ((backAzimuth % 360) + 360) % 360;
  forwardAzimuth = ((forwardAzimuth % 360) + 360) % 360;

  // Calculate the clockwise angle from back to forward
  let clockwiseAngle = (forwardAzimuth - backAzimuth + 360) % 360;

  // Determine if it's a right or left deflection
  const direction = clockwiseAngle <= 180 ? 'right' : 'left';

  // Get the smaller angle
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
