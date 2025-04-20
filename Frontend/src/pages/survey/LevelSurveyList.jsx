import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';

// Helper function to get display name for calculation type
const getCalculationMethodDisplayName = (calculationType) => {
  if (!calculationType) return 'Unknown';

  if (calculationType === 'riseAndFall') {
    return 'Rise & Fall';
  } else if (
    calculationType === 'heightOfCollimation' ||
    calculationType === 'hoc'
  ) {
    return 'Height of Collimation';
  } else {
    return calculationType;
  }
};

const LevelSurveyList = () => {
  // ... existing code ...

  return (
    <DashboardLayout>
      {/* ... existing code ... */}
      <TableCell>
        {survey.calculations && (
          <div className="flex items-center gap-1">
            <Badge
              className={`
                                    ${
                                      survey.calculations.calculationType ===
                                      'riseAndFall'
                                        ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                        : 'bg-purple-100 text-purple-800 hover:bg-purple-200'
                                    }
                                  `}
            >
              {getCalculationMethodDisplayName(
                survey.calculations.calculationType
              )}
            </Badge>
          </div>
        )}
      </TableCell>
      {/* ... rest of desktop view ... */}

      {/* For mobile view */}
      {survey.calculations && survey.calculations.calculationType && (
        <Badge
          className={`
                                ${
                                  survey.calculations.calculationType ===
                                  'riseAndFall'
                                    ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                    : 'bg-purple-100 text-purple-800 hover:bg-purple-200'
                                }
                              `}
        >
          {getCalculationMethodDisplayName(survey.calculations.calculationType)}
        </Badge>
      )}
      {/* ... rest of mobile view ... */}
      {/* ... rest of component ... */}
    </DashboardLayout>
  );
};
