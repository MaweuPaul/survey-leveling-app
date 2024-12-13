import '../mongoose/mongoose.js'; // Import your database connection
import { User, Survey } from '../models/schema.js';

async function testSchema() {
  try {
    // Create a test user
    const user = new User({
      name: 'Test Surveyor',
      email: 'test@example.com',
      password: 'password123',
      company: 'Survey Co',
    });
    await user.save();
    console.log('Test user created:', user);

    // Create a test survey
    const survey = new Survey({
      user: user._id,
      surveyId: `SURV_${Date.now()}`,
      projectName: 'Test Project',
      projectLocation: 'Test Location',
      surveyor: user.name,
      instrumentDetails: {
        type: 'Digital Level',
        serialNumber: 'DL123',
        lastCalibrationDate: new Date(),
      },
      startBenchMark: 100.0,
      surveyPoints: [
        {
          pointId: 'P1',
          stationName: 'STA1',
          backSight: 1.5,
          foreSight: 1.6,
          reducedLevel: 99.9,
          coordinates: {
            latitude: -1.2921,
            longitude: 36.8219,
          },
        },
      ],
    });
    await survey.save();
    console.log('Test survey created:', survey);

    // Test fetching survey with user details
    const foundSurvey = await Survey.findOne({ _id: survey._id }).populate(
      'user'
    );
    console.log('Found survey with user details:', foundSurvey);
  } catch (error) {
    console.error('Error testing schema:', error);
  }
}

// Run the test
testSchema();
