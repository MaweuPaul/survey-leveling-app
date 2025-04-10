import React from 'react';

const SurveyorLogo = () => {
  return (
    <div className="flex items-center">
      <div className="relative">
        {/* Yellow S with creative styling */}
        <div className="relative">
          <span className="text-3xl font-bold text-amber-500 mr-0.5">S</span>
          {/* Small decorative element resembling a surveyor's mark */}
          <div className="absolute -top-2 -right-1 w-3 h-3 bg-amber-500 rounded-full"></div>
          {/* Horizontal measurement line */}
          <div className="absolute bottom-0 left-1 w-5 h-0.5 bg-amber-500"></div>
        </div>
        {/* Rest of the text */}
        <span className="text-3xl font-bold text-gray-800">urveyor</span>
      </div>

      {/* Subtle surveyor tool icon */}
      <div className="ml-2 relative">
        <div className="w-6 h-6 border-2 border-gray-600 rounded-sm transform rotate-45"></div>
        <div className="absolute top-3 left-3 w-4 h-0.5 bg-amber-500 transform -rotate-45"></div>
      </div>
    </div>
  );
};

// Alternative version with tagline
const SurveyorLogoWithTagline = () => {
  return (
    <div className="flex flex-col">
      <div className="flex items-center">
        <div className="relative">
          {/* Yellow S with creative styling */}
          <div className="relative">
            <span className="text-3xl font-bold text-amber-500 mr-0.5">S</span>
            {/* Small decorative element resembling a surveyor's mark */}
            <div className="absolute -top-2 -right-1 w-3 h-3 bg-amber-500 rounded-full"></div>
            {/* Horizontal measurement line */}
            <div className="absolute bottom-0 left-1 w-5 h-0.5 bg-amber-500"></div>
          </div>
          {/* Rest of the text */}
          <span className="text-3xl font-bold text-gray-800">urveyor</span>
        </div>

        {/* Subtle surveyor tool icon */}
        <div className="ml-2 relative">
          <div className="w-6 h-6 border-2 border-gray-600 rounded-sm transform rotate-45"></div>
          <div className="absolute top-3 left-3 w-4 h-0.5 bg-amber-500 transform -rotate-45"></div>
        </div>
      </div>
      <h2 className="text-lg font-medium text-gray-600 mt-1">
        Precision in every measurement
      </h2>
    </div>
  );
};

export default SurveyorLogo;
export { SurveyorLogoWithTagline };
