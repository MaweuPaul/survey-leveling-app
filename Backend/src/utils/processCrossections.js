/**
 * Count cross-section point types in a survey.
 * Points with no crossSectionType or empty string default to 'center'.
 *
 * @param {Array} surveyPoints - array of survey point objects
 * @returns {{ hasCrossSections: boolean, leftPoints: number, rightPoints: number, centerlinePoints: number }}
 */
export const processCrossSectionInfo = (surveyPoints) => {
  let leftPoints = 0;
  let rightPoints = 0;
  let centerlinePoints = 0;
  let hasCrossSections = false;

  if (Array.isArray(surveyPoints)) {
    surveyPoints.forEach((point) => {
      if (point.crossSectionType === 'left') {
        leftPoints++;
        hasCrossSections = true;
      } else if (point.crossSectionType === 'right') {
        rightPoints++;
        hasCrossSections = true;
      } else if (
        point.crossSectionType === 'center' ||
        !point.crossSectionType ||
        point.crossSectionType === ''
      ) {
        centerlinePoints++;
      }
    });
  }

  return {
    hasCrossSections,
    leftPoints,
    rightPoints,
    centerlinePoints,
  };
};
