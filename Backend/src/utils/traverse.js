import { math } from './calculations';

const extractData = async (data) => {
  return {
    referencePoint: data.referencepoint,
    referencePoint2: data.referencepoint2,
  };
};

// Calculate distance and azimuth between two points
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

    // Use the math function to calculate distance and azimuth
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

// Calculate coordinates for a new point given a starting point, distance and azimuth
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
