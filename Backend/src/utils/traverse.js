import { math } from './calculations.js';

/**
 * Extract the two reference points from raw traverse data.
 *
 * @param {Object} data - traverse data with referencepoint and referencepoint2
 * @returns {Promise<{ referencePoint: Object, referencePoint2: Object }>}
 */
const extractData = async (data) => {
  return {
    referencePoint: data.referencepoint,
    referencePoint2: data.referencepoint2,
  };
};

/**
 * Calculate the distance and azimuth between two reference points.
 * Uses the inverse COGO calculation (rectangular → polar).
 *
 * @param {Object} data - traverse data containing two reference points with { Easting, Northing }
 * @returns {Promise<{ distance: number, azimuth: number }>}
 */
const distanceAndAzimuth = async (data) => {
  try {
    const extractedData = await extractData(data);
    const point1 = {
      easting: extractedData.referencePoint.Easting,
      northing: extractedData.referencePoint.Northing,
    };

    const point2 = {
      easting: extractedData.referencePoint2.Easting,
      northing: extractedData.referencePoint2.Northing,
    };

    const result = math.calculateFromRectangular(point1, point2);

    return {
      distance: result.distance,
      azimuth: result.azimuth,
    };
  } catch (error) {
    console.error('Error calculating distance and azimuth:', error);
    throw error;
  }
};

/**
 * Calculate new point coordinates from a starting point, distance, and azimuth.
 * Uses the forward COGO calculation (polar → rectangular).
 *
 * @param {Object} startPoint - starting point with { Easting, Northing }
 * @param {number} distance - distance to the new point
 * @param {number} azimuth - bearing in degrees
 * @returns {Promise<{ Easting: number, Northing: number }>}
 */
const calculateNewPoint = async (startPoint, distance, azimuth) => {
  try {
    const point = {
      easting: startPoint.Easting,
      northing: startPoint.Northing,
    };

    const newPoint = math.calculateToRectangular(point, distance, azimuth);

    return {
      Easting: newPoint.easting,
      Northing: newPoint.northing,
    };
  } catch (error) {
    console.error('Error calculating new point:', error);
    throw error;
  }
};
