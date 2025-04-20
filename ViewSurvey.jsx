const getMovementType = (point, index, isHeightOfCollimation) => {
  // First point is always benchmark
  if (index === 0 || point.movementType === 'benchmark') {
    return 'benchmark';
  }

  // For Rise and Fall method
  if (point.rise !== undefined && point.rise !== null && point.rise > 0) {
    return 'rise';
  } else if (
    point.fall !== undefined &&
    point.fall !== null &&
    point.fall > 0
  ) {
    return 'fall';
  } else {
    return point.movementType || 'level';
  }
};

const handleCalculationMethodChange = (method) => {
  console.log('Setting calculation method:', method);

  // Just update the selected method without triggering calculation
  setSelectedCalculationMethod(method);

  // Only show toast if not immediately recalculating
  if (method !== selectedCalculationMethod) {
    // Get the display name for the calculation method
    const displayMethodName =
      method === 'hoc' || method === 'heightOfCollimation'
        ? 'Height of Collimation'
        : 'Rise and Fall';

    toast({
      title: 'Calculation Method Changed',
      description: `Selected method: ${displayMethodName}. Click "Recalculate" to apply.`,
    });
  }
};

// Handler to calculate using current method
const handleRecalculate = () => {
  recalculateSurvey(selectedCalculationMethod);
};
