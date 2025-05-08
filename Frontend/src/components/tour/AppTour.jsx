import React, { useState, useEffect } from 'react';
import Joyride, { STATUS } from 'react-joyride';
import { useLocalStorage } from '@/Hooks/useLocalStorage';

const AppTour = ({ isOpen, setIsOpen, tourSteps, currentPage }) => {
  // Track if user has seen the tour for this page
  const [hasSeenTour, setHasSeenTour] = useLocalStorage(
    `tourSeen_${currentPage}`,
    false
  );

  // Prepare steps for Joyride - ensure tourSteps is valid
  const joyrideSteps = Array.isArray(tourSteps)
    ? tourSteps.map((step) => ({
        target: step.selector || '.survey-card', // Fallback if selector is missing
        content: (
          <div>
            <h3 className="text-lg font-medium mb-2">
              {step.title || 'Guide'}
            </h3>
            <p>{step.content || ''}</p>
            {step.additionalInfo && (
              <div className="mt-2 text-sm text-gray-500 italic bg-gray-50 p-2 rounded">
                {step.additionalInfo}
              </div>
            )}
          </div>
        ),
        disableBeacon: true,
      }))
    : [];

  // Set tour open if user hasn't seen it yet
  useEffect(() => {
    if (!hasSeenTour && currentPage) {
      setIsOpen(true);
    }
  }, [currentPage, hasSeenTour, setIsOpen]);

  // Handle tour callbacks
  const handleJoyrideCallback = (data) => {
    const { status } = data;
    const finishedStatuses = [STATUS.FINISHED, STATUS.SKIPPED];

    if (finishedStatuses.includes(status)) {
      setHasSeenTour(true);
      setIsOpen(false);
    }
  };

  // Don't render if no steps or not open
  if (!isOpen || joyrideSteps.length === 0) {
    return null;
  }

  return (
    <Joyride
      callback={handleJoyrideCallback}
      continuous
      hideCloseButton={false}
      run={isOpen}
      scrollToFirstStep
      showProgress
      showSkipButton
      steps={joyrideSteps}
      styles={{
        options: {
          arrowColor: '#ffffff',
          backgroundColor: '#ffffff',
          primaryColor: '#f59e0b',
          textColor: '#334155',
          zIndex: 10000,
        },
        spotlight: {
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
        },
        buttonNext: {
          backgroundColor: '#f59e0b',
          color: '#ffffff',
          fontSize: 14,
          padding: '8px 16px',
        },
        buttonBack: {
          color: '#f59e0b',
          fontSize: 14,
          marginRight: 10,
        },
        buttonSkip: {
          color: '#6b7280',
        },
        tooltip: {
          borderRadius: 8,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          padding: '16px',
          maxWidth: '350px',
        },
      }}
      locale={{
        back: 'Previous',
        close: 'Close',
        last: 'Done',
        next: 'Next',
        skip: 'Skip',
      }}
    />
  );
};

export default AppTour;
