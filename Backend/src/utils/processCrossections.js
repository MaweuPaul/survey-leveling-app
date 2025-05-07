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
      } else {
        // Count as centerline if it's explicitly 'center' or if no type is specified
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
