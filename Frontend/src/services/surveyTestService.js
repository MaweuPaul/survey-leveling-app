import { toast } from '@/Hooks/use-toast';

// Mock survey data for testing
const mockSurveys = [
  {
    _id: 'mock-survey-1',
    projectName: 'Downtown Elevation Survey',
    projectLocation: 'Main Street, City',
    company: 'Survey Corp',
    surveyor: 'John Doe',
    startBenchMark: 23.918,
    weather: 'Sunny',
    date: new Date('2023-04-11'),
    instrument: 'mock-instrument-1',
    surveyPoints: [
      {
        pointId: 'P1',
        stationName: 'BM',
        backSight: 4.212,
        intermediateSight: null,
        foreSight: null,
        interval: 0,
        remarks: 'Starting Benchmark',
      },
      {
        pointId: 'P2',
        stationName: 'CP1',
        backSight: 4.153,
        intermediateSight: null,
        foreSight: 0.718,
        interval: 0,
        remarks: 'CP',
      },
      {
        pointId: 'P3',
        stationName: 'CP2',
        backSight: 2.518,
        intermediateSight: null,
        foreSight: 0.556,
        interval: 0,
        remarks: 'CP',
      },
      {
        pointId: 'P4',
        stationName: 'B',
        backSight: null,
        intermediateSight: null,
        foreSight: 3.729,
        interval: 0,
        remarks: 'Closing Point',
      },
    ],
  },
];

// Create a new survey
export const createSurveyTest = async (surveyData) => {
  return new Promise((resolve) => {
    // Simulate API delay
    setTimeout(() => {
      const newSurvey = {
        _id: `mock-survey-${Date.now()}`,
        ...surveyData,
      };

      // Log the created survey for debugging
      console.log('Survey created:', newSurvey);

      resolve({
        success: true,
        data: newSurvey,
      });
    }, 1000); // Simulate 1 second delay
  });
};

// Get all surveys
export const getSurveysTest = async () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        data: mockSurveys,
      });
    }, 500);
  });
};

// Get a specific survey by ID - uses the exact API response structure
export const getSurveyByIdTest = async (id) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const testData = {
        success: true,
        message: 'Survey fetched successfully',
        data: {
          survey: {
            user: '67fa1f626142dcb251bbb1f1',
            projectName: 'Levelling Survey Test',
            projectLocation: 'Test Location',
            company: 'Test Survey Company',
            surveyor: 'John Smith',
            startBenchMark: 23.918,
            weather: 'Sunny',
            instrument: '67fa34a42e16686361c2a9f9',
            surveyPoints: [
              {
                pointId: 'P1',
                stationName: 'BM',
                backSight: 4.212,
                foreSight: null,
                reducedLevel: 23.918,
                interval: 30,
                remarks: 'Starting Benchmark',
                movementType: 'benchmark',
                rise: null,
                fall: null,
                _id: '67fcfb6469044c6029c3f6d7',
              },
              {
                pointId: 'P2',
                stationName: 'CP1',
                backSight: 4.153,
                foreSight: 0.718,
                reducedLevel: 27.412,
                interval: 30,
                remarks: 'Change Point 1',
                movementType: 'rise',
                rise: 3.494,
                fall: null,
                _id: '67fcfb6469044c6029c3f6d8',
              },
              {
                pointId: 'P3',
                stationName: 'CP2',
                backSight: 2.518,
                foreSight: 0.556,
                reducedLevel: 31.009,
                interval: 30,
                remarks: 'Change Point 2',
                movementType: 'rise',
                rise: 3.597,
                fall: null,
                _id: '67fcfb6469044c6029c3f6d9',
              },
              {
                pointId: 'P4',
                stationName: 'B',
                backSight: null,
                foreSight: 3.729,
                reducedLevel: 27.28,
                interval: 0,
                remarks: 'Closing Point',
                movementType: 'fall',
                rise: null,
                fall: 3.729,
                _id: '67fcfb6469044c6029c3f6da',
              },
            ],
            totalDistance: 90,
            closingError: 5.88,
            status: 'completed',
            isTemporary: true,
            calculations: {
              backSightSum: 10.883,
              foreSightSum: 5.003,
              sumDifference: 5.88,
              levelDifference: 3.362,
              allowableError: 0.007,
              isWithinTolerance: false,
              rise: 7.091,
              fall: 3.729,
            },
            _id: id || '67fcfb6469044c6029c3f6d6',
            surveyId: id || 'TEST123',
            surveyDate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          summary: {
            totalPoints: 4,
            totalRise: 7.091,
            totalFall: 3.729,
            closingError: 5.88,
            isLoop: false,
            totalDistance: 90,
            allowableError: 0.007,
            isWithinTolerance: false,
            calculations: {
              backSightSum: 10.883,
              foreSightSum: 5.003,
              sumDifference: 5.88,
              levelDifference: 3.362,
            },
          },
        },
      };

      resolve(testData);
    }, 500);
  });
};

// Update a survey
export const updateSurveyTest = async (id, surveyData) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const surveyIndex = mockSurveys.findIndex((s) => s._id === id);

      if (surveyIndex !== -1) {
        const updatedSurvey = {
          ...mockSurveys[surveyIndex],
          ...surveyData,
          _id: id, // Ensure ID doesn't change
        };

        console.log('Survey updated:', updatedSurvey);

        resolve({
          success: true,
          data: updatedSurvey,
        });
      } else {
        reject({
          success: false,
          message: 'Survey not found',
        });
      }
    }, 1000);
  });
};

// Delete a survey
export const deleteSurveyTest = async (id) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const surveyIndex = mockSurveys.findIndex((s) => s._id === id);

      if (surveyIndex !== -1) {
        console.log('Survey deleted:', id);

        resolve({
          success: true,
          message: 'Survey deleted successfully',
        });
      } else {
        reject({
          success: false,
          message: 'Survey not found',
        });
      }
    }, 800);
  });
};

// Function to test the service
export const testSurveyService = async () => {
  try {
    // Test creating a survey
    const newSurvey = {
      projectName: 'Test Project',
      projectLocation: 'Test Location',
      company: 'Test Company',
      surveyor: 'Test User',
      startBenchMark: 25.0,
      weather: 'Cloudy',
      date: new Date(),
      instrument: 'mock-instrument-2',
      surveyPoints: [
        {
          pointId: 'P1',
          stationName: 'BM',
          backSight: 3.0,
          intermediateSight: null,
          foreSight: null,
          interval: 0,
          remarks: 'Starting Benchmark',
        },
        {
          pointId: 'P2',
          stationName: 'CP1',
          backSight: 2.5,
          intermediateSight: null,
          foreSight: 1.5,
          interval: 0,
          remarks: 'CP',
        },
      ],
    };

    const createResult = await createSurveyTest(newSurvey);
    console.log('Create test result:', createResult);

    // Test getting all surveys
    const getAllResult = await getSurveysTest();
    console.log('Get all test result:', getAllResult);

    // Test getting a survey by ID
    const getByIdResult = await getSurveyByIdTest('mock-survey-1');
    console.log('Get by ID test result:', getByIdResult);

    // Test updating a survey
    const updateResult = await updateSurveyTest('mock-survey-1', {
      weather: 'Rainy',
    });
    console.log('Update test result:', updateResult);

    toast({
      title: 'Survey Service Test',
      description:
        'All tests completed successfully. Check console for details.',
    });

    return true;
  } catch (error) {
    console.error('Test failed:', error);

    toast({
      variant: 'destructive',
      title: 'Survey Service Test Failed',
      description: error.message || 'An error occurred during testing',
    });

    return false;
  }
};
