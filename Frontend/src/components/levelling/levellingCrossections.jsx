import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import DatePicker from 'react-datepicker';
import { useAuth } from '@/Hooks/useAuth';
import { useToast } from '@/Hooks/use-toast';
import { Button } from '@/components/ui/button';
import DashboardLayout from '@/components/layout/DashboardLayout';
import AppTour from '@/components/tour/AppTour';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Loader2, Plus, CalendarIcon, Save } from 'lucide-react';
import {
  createSurvey,
  getSurveyById,
  updateSurvey,
} from '@/services/surveyService';
import { getInstruments } from '@/services/intruments';
import { getProjects } from '@/services/projectService';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { format } from 'date-fns';
import 'react-datepicker/dist/react-datepicker.css';
import SurveyPointsTable from '@/components/survey/SurveyPointsTable';
import BorderedInput from '@/components/survey/BorderedInput';
import BorderedSelect from '@/components/survey/BorderedSelect';
import BorderedButton from '@/components/survey/BorderedButton';

// Test data for quick loading
const testData = {
  projectName: 'survey load test data',
  projectLocation: 'Survey Site',
  company: 'Survey Company Ltd',
  surveyor: 'Field Surveyor',
  benchmarkElevation: 500.0,
  weather: 'Clear',
  date: '2023-08-01T00:00:00.000Z',
  calculations: {
    calculationType: 'riseAndFall',
    adjustmentMethod: 'none',
  },
  surveyPoints: [
    // Station A - Benchmark only
    {
      pointId: 'P1',
      stationName: 'A',
      backSight: 1.5,
      intermediateSight: null,
      foreSight: null,
      interval: 0,
      crossSectionType: 'center',
      offset: 0,
      remarks: 'Starting Benchmark RL+500.000m',
    },

    // Station B
    {
      pointId: 'P2',
      stationName: 'B',
      backSight: 2.17,
      intermediateSight: null,
      foreSight: null,
      interval: 30,
      crossSectionType: 'center',
      offset: 0,
      remarks: 'Center line',
    },
    {
      pointId: 'P3',
      stationName: 'B',
      backSight: null,
      intermediateSight: 1.3,
      foreSight: null,
      interval: 30,
      crossSectionType: 'left',
      offset: 10,
      remarks: 'Left 10m',
    },
    {
      pointId: 'P4',
      stationName: 'B',
      backSight: null,
      intermediateSight: 1.38,
      foreSight: null,
      interval: 30,
      crossSectionType: 'left',
      offset: 20,
      remarks: 'Left 20m',
    },
    {
      pointId: 'P5',
      stationName: 'B',
      backSight: null,
      intermediateSight: 1.389,
      foreSight: null,
      interval: 30,
      crossSectionType: 'left',
      offset: 30,
      remarks: 'Left 30m',
    },
    {
      pointId: 'P6',
      stationName: 'B',
      backSight: null,
      intermediateSight: 2.365,
      foreSight: null,
      interval: 30,
      crossSectionType: 'right',
      offset: 10,
      remarks: 'Right 10m',
    },
    {
      pointId: 'P7',
      stationName: 'B',
      backSight: null,
      intermediateSight: 1.685,
      foreSight: null,
      interval: 30,
      crossSectionType: 'right',
      offset: 20,
      remarks: 'Right 20m',
    },
    {
      pointId: 'P8',
      stationName: 'B',
      backSight: null,
      intermediateSight: 2.31,
      foreSight: 0.855,
      interval: 30,
      crossSectionType: 'right',
      offset: 30,
      remarks: 'Right 30m',
    },

    // Station C
    {
      pointId: 'P9',
      stationName: 'C',
      backSight: 1.265,
      intermediateSight: null,
      foreSight: null,
      interval: 60,
      crossSectionType: 'center',
      offset: 0,
      remarks: 'CP',
    },
    {
      pointId: 'P10',
      stationName: 'C',
      backSight: null,
      intermediateSight: 1.25,
      foreSight: null,
      interval: 60,
      crossSectionType: 'left',
      offset: 10,
      remarks: 'Left 10m',
    },
    {
      pointId: 'P11',
      stationName: 'C',
      backSight: null,
      intermediateSight: 2.69,
      foreSight: null,
      interval: 60,
      crossSectionType: 'left',
      offset: 20,
      remarks: 'Left 20m',
    },
    {
      pointId: 'P12',
      stationName: 'C',
      backSight: null,
      intermediateSight: 3.15,
      foreSight: null,
      interval: 60,
      crossSectionType: 'left',
      offset: 30,
      remarks: 'Left 30m',
    },
    {
      pointId: 'P13',
      stationName: 'C',
      backSight: null,
      intermediateSight: 2.53,
      foreSight: null,
      interval: 60,
      crossSectionType: 'right',
      offset: 10,
      remarks: 'Right 10m',
    },
    {
      pointId: 'P14',
      stationName: 'C',
      backSight: null,
      intermediateSight: 2.93,
      foreSight: null,
      interval: 60,
      crossSectionType: 'right',
      offset: 20,
      remarks: 'Right 20m',
    },
    {
      pointId: 'P15',
      stationName: 'C',
      backSight: null,
      intermediateSight: 3.25,
      foreSight: 2.815,
      interval: 60,
      crossSectionType: 'right',
      offset: 30,
      remarks: 'Right 30m',
    },

    // Station D
    {
      pointId: 'P16',
      stationName: 'D',
      backSight: 2.71,
      intermediateSight: null,
      foreSight: null,
      interval: 90,
      crossSectionType: 'center',
      offset: 0,
      remarks: 'CP',
    },
    {
      pointId: 'P17',
      stationName: 'D',
      backSight: null,
      intermediateSight: 1.258,
      foreSight: null,
      interval: 90,
      crossSectionType: 'left',
      offset: 10,
      remarks: 'Left 10m',
    },
    {
      pointId: 'P18',
      stationName: 'D',
      backSight: null,
      intermediateSight: 2.315,
      foreSight: null,
      interval: 90,
      crossSectionType: 'left',
      offset: 20,
      remarks: 'Left 20m',
    },
    {
      pointId: 'P19',
      stationName: 'D',
      backSight: null,
      intermediateSight: 2.905,
      foreSight: null,
      interval: 90,
      crossSectionType: 'left',
      offset: 30,
      remarks: 'Left 30m',
    },
    {
      pointId: 'P20',
      stationName: 'D',
      backSight: null,
      intermediateSight: 1.61,
      foreSight: null,
      interval: 90,
      crossSectionType: 'right',
      offset: 10,
      remarks: 'Right 10m',
    },
    {
      pointId: 'P21',
      stationName: 'D',
      backSight: null,
      intermediateSight: 2.215,
      foreSight: null,
      interval: 90,
      crossSectionType: 'right',
      offset: 20,
      remarks: 'Right 20m',
    },
    {
      pointId: 'P22',
      stationName: 'D',
      backSight: null,
      intermediateSight: 2.89,
      foreSight: 3.285,
      interval: 90,
      crossSectionType: 'right',
      offset: 30,
      remarks: 'Right 30m',
    },

    // Station E
    {
      pointId: 'P23',
      stationName: 'E',
      backSight: null,
      intermediateSight: null,
      foreSight: 1.565,
      interval: 120,
      crossSectionType: 'center',
      offset: 0,
      remarks: 'Closing Point',
    },
  ],
};
const SurveyFormContent = () => {
  const navigate = useNavigate();
  const { surveyId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [instruments, setInstruments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [pointToDelete, setPointToDelete] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  // Tour state
  const [isTourOpen, setIsTourOpen] = useState(false);

  // Tour steps configuration with detailed explanations
  const tourSteps = [
    {
      selector: '.survey-card',
      content:
        'This is the main survey form where you can input and manage your leveling survey with cross-sections.',
      title: 'Survey Form',
      additionalInfo:
        'Leveling surveys with cross-sections are useful for creating terrain profiles and calculating earthwork volumes.',
    },
    {
      selector: '.project-info-section',
      content:
        'Enter your project details like name, location, company, and surveyor information here.',
      title: 'Project Information',
      additionalInfo:
        'Complete documentation is essential for survey validation and future reference.',
    },
    {
      selector: '.benchmark-field',
      content:
        'Enter the benchmark elevation - the reference height for all survey calculations.',
      title: 'Benchmark Elevation',
      additionalInfo:
        'The benchmark is a fixed reference point with a known elevation from which other elevations are measured.',
    },
    {
      selector: '.calculation-method-field',
      content:
        "Choose between 'Height of Collimation' or 'Rise and Fall' calculation methods.",
      title: 'Calculation Method',
      additionalInfo:
        'Height of Collimation uses the instrument height as reference, while Rise and Fall compares consecutive points.',
    },
    {
      selector: '.survey-points-section',
      content:
        'This table contains all your survey points, including station points and cross-section measurements.',
      title: 'Survey Points Table',
      additionalInfo:
        'A well-structured survey includes main stations and cross-section points at each station.',
    },
    {
      selector: '.add-point-button',
      content: 'Click here to add a new survey point to your data.',
      title: 'Add Survey Point',
      additionalInfo:
        'You can add as many points as needed to accurately represent the terrain.',
    },
    {
      selector: '.cross-section-controls',
      content:
        'Specify if a point is on the centerline, left, or right, and set the offset distance.',
      title: 'Cross-Section Controls',
      additionalInfo:
        'Cross-sections create a profile view of the terrain perpendicular to your main survey line.',
    },
    {
      selector: '.point-readings',
      content:
        'Enter backsight, intermediate sight, or foresight readings for each point.',
      title: 'Survey Readings',
      additionalInfo:
        'Backsight is a reading on a rod at a point of known elevation, foresight is a reading to determine an unknown elevation, and intermediate sight is taken on points between instrument stations.',
    },
    {
      selector: '.station-name-field',
      content:
        'The station name identifies groups of points at the same location. Cross-sections are organized by station.',
      title: 'Station Names',
      additionalInfo:
        'A station typically consists of a centerline point plus left and right cross-section points.',
    },
    {
      selector: '.remarks-field',
      content:
        'Add notes about each point to provide context and additional information.',
      title: 'Remarks',
      additionalInfo:
        "Common remarks include 'BM' for benchmark, 'CP' for change point, and descriptions of terrain features.",
    },
    {
      selector: '.test-data-button',
      content:
        'Load sample data to see how a completed survey looks and to practice with the application.',
      title: 'Test Data',
      additionalInfo:
        'This is useful for training or to understand the expected data format.',
    },
    {
      selector: '.submit-button',
      content: "Save your survey to the database when you're finished.",
      title: 'Save Survey',
      additionalInfo:
        'You can choose to calculate results immediately or save without calculations.',
    },
  ];

  const getPreferences = () => {
    try {
      const stored = localStorage.getItem('survey_preferences');
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  };
  const prefs = getPreferences();

  const defaultValues = {
    projectId: '',
    projectName: '',
    projectLocation: '',
    company: user?.company || '',
    surveyor: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
    startBenchMark: '',
    weather: 'Sunny',
    instrument: '',
    date: new Date(),
    calculationType: prefs.defaultCalcMethod || 'riseAndFall',
    calculateImmediately: true,
    surveyPoints: [
      {
        pointId: 'P1',
        stationName: 'BM',
        backSight: '',
        intermediateSight: null,
        foreSight: null,
        interval: 0,
        remarks: 'Starting Benchmark',
      },
    ],
  };

  const form = useForm({ defaultValues });
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'surveyPoints',
  });

  const surveyPoints = watch('surveyPoints');

  // Load instruments and projects on component mount
  useEffect(() => {
    fetchInstruments();
    fetchProjects();
    // If surveyId is present, we're in edit mode
    if (surveyId) {
      setIsEditMode(true);
      fetchSurveyData();
    }
  }, [surveyId]);

  const fetchSurveyData = async () => {
    try {
      setLoading(true);
      const response = await getSurveyById(surveyId);
      const surveyData = response.data?.data || response.data;

      if (!surveyData) {
        toast({
          title: 'Error',
          description: 'Could not load survey data',
          variant: 'destructive',
        });
        return;
      }

      // Process the survey points to ensure they have the right format for the form
      const processedPoints = surveyData.surveyPoints.map((point) => ({
        pointId: point.pointId,
        stationName: point.stationName,
        remarks: point.remarks,
        backSight: point.backSight ? parseFloat(point.backSight) : null,
        intermediateSight: point.intermediateSight
          ? parseFloat(point.intermediateSight)
          : null,
        foreSight: point.foreSight ? parseFloat(point.foreSight) : null,
        interval: point.interval ? parseFloat(point.interval) : 0,
        crossSectionType: point.crossSectionType || 'center',
        offset: point.offset ? parseFloat(point.offset) : 0,
      }));
      // Format the data for the form
      const formattedData = {
        projectId: surveyData.projectId || '',
        projectName: surveyData.projectName || '',
        projectLocation: surveyData.projectLocation || '',
        company: surveyData.company || '',
        surveyor: surveyData.surveyor || '',
        startBenchMark: surveyData.startBenchMark || '',
        weather: surveyData.weather || 'Sunny',
        instrument: surveyData.instrument || '',
        date: surveyData.surveyDate
          ? new Date(surveyData.surveyDate)
          : new Date(),
        calculationType:
          surveyData.calculations?.calculationType || 'heightOfCollimation',
        calculateImmediately: true,
        surveyPoints: processedPoints,
      };

      // Reset form with the loaded data
      reset(formattedData);

      toast({
        title: 'Success',
        description: 'Survey data loaded',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to load survey data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchInstruments = async () => {
    setLoading(true);
    try {
      const response = await getInstruments();

      // Properly extract the instruments array from the response
      if (response && response.data && response.data.instruments) {
        setInstruments(response.data.instruments);
      } else {
        // Fallback if the structure is different than expected
        setInstruments([]);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load instruments. ' + error.message,
        variant: 'destructive',
      });
      setInstruments([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    setLoadingProjects(true);
    try {
      const response = await getProjects();
      // API returns { success, data: [...] }
      if (response?.success && Array.isArray(response.data)) {
        setProjects(response.data);
      } else {
        setProjects([]);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load projects. ' + (error.message || ''),
        variant: 'destructive',
      });
      setProjects([]);
    } finally {
      setLoadingProjects(false);
    }
  };

  // Apply leveling survey rules to the last point
  useEffect(() => {
    if (surveyPoints.length > 0) {
      const lastIndex = surveyPoints.length - 1;

      // First point can only have BS
      if (lastIndex === 0) {
        setValue(`surveyPoints.${lastIndex}.foreSight`, null);
      }

      // Last point can only have FS - but allow BS for middle points
      if (lastIndex > 0) {
        // Only apply this to the last point, not to middle points
        if (surveyPoints.length > 1 && lastIndex === surveyPoints.length - 1) {
          setValue(`surveyPoints.${lastIndex}.backSight`, null);
        }
      }
    }
  }, [surveyPoints.length, setValue]);

  // Update remarks based on point position and values
  useEffect(() => {
    surveyPoints.forEach((point, index) => {
      // First point is always Starting Benchmark
      if (index === 0) {
        setValue(`surveyPoints.${index}.remarks`, 'Starting Benchmark');
      }
      // For last point, only set if not manually edited
      else if (
        index === surveyPoints.length - 1 &&
        (!point.remarks ||
          point.remarks === 'Closing Point' ||
          point.remarks === 'Change Point')
      ) {
        setValue(`surveyPoints.${index}.remarks`, 'Closing Point');
      }
      // For middle points, set CP only if both BS and FS exist and not manually edited
      else if (
        point.backSight &&
        point.foreSight &&
        (!point.remarks ||
          point.remarks === 'CP' ||
          point.remarks === 'Change Point')
      ) {
        setValue(`surveyPoints.${index}.remarks`, 'CP');
      }
      // For new points with no remarks, set default
      else if (!point.remarks) {
        setValue(`surveyPoints.${index}.remarks`, 'Change Point');
      }
      // Otherwise keep user-edited remarks
    });
  }, [surveyPoints.length, setValue]);

  const addNewPoint = () => {
    const pointCount = fields.length + 1;

    const newPoint = {
      pointId: `P${pointCount}`,
      stationName: '',
      backSight: '',
      intermediateSight: null,
      foreSight: '',
      interval: 0,
      crossSectionType: 'center',
      offset: 0,
      remarks:
        pointCount === 1
          ? 'Starting Benchmark'
          : pointCount === fields.length + 1
          ? 'Closing Point'
          : 'Change Point',
    };

    append(newPoint);
  };

  const handleDeletePoint = (index) => {
    if (index === 0) {
      setPointToDelete(index);
      setShowDeleteDialog(true);
    } else {
      remove(index);
    }
  };

  const confirmDelete = () => {
    if (pointToDelete !== null) {
      remove(pointToDelete);
      setPointToDelete(null);
    }
    setShowDeleteDialog(false);
  };

  const onSubmit = async (data) => {
    // Prepare survey points data
    const processedPoints = data.surveyPoints.map((point) => ({
      pointId: point.pointId,
      stationName: point.stationName,
      remarks: point.remarks,
      backSight: point.backSight ? parseFloat(point.backSight) : null,
      intermediateSight: point.intermediateSight
        ? parseFloat(point.intermediateSight)
        : null,
      foreSight: point.foreSight ? parseFloat(point.foreSight) : null,
      interval: point.interval ? parseFloat(point.interval) : 0,
      crossSectionType: point.crossSectionType || 'center',
      offset: point.offset ? parseFloat(point.offset) : 0,
    }));

    setIsSubmitting(true);

    try {
      let response;

      // Extract calculation options from form data
      const calculationType = data.calculationType || 'riseAndFall';
      const calculate = data.calculateImmediately;

      if (isEditMode) {
        // Update existing survey
        response = await updateSurvey(
          surveyId,
          {
            ...data,
            surveyPoints: processedPoints,
          },
          {
            calculationType,
            skipCalculations: !calculate,
          }
        );

        toast({
          title: 'Success',
          description: calculate
            ? 'Survey updated and calculated successfully!'
            : 'Survey updated successfully!',
        });
      } else {
        // Create new survey
        response = await createSurvey(
          {
            ...data,
            surveyPoints: processedPoints,
          },
          {
            calculationType,
            calculate,
          }
        );

        toast({
          title: 'Success',
          description: calculate
            ? 'Survey saved and calculated successfully!'
            : 'Survey saved successfully!',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save survey',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Function to load test data into the form
  const loadTestData = () => {
    form.reset({
      ...testData,
      date: new Date(testData.date),
      surveyPoints: JSON.parse(JSON.stringify(testData.surveyPoints)),
    });

    toast({
      title: 'Test Data Loaded',
      description: 'Survey form has been populated with test data',
    });
  };

  // Add a function to launch the tour manually
  const startTour = () => {
    setIsTourOpen(true);
  };

  return (
    <Form {...form}>
      {/* Tour component */}
      <AppTour
        isOpen={isTourOpen}
        setIsOpen={setIsTourOpen}
        tourSteps={tourSteps}
        currentPage="levellingCrossSections"
      />

      <form onSubmit={handleSubmit(onSubmit)} className="p-4 md:p-6">
        <Card className="bg-white rounded-lg overflow-hidden border border-gray-300 shadow-sm w-full survey-card">
          <CardHeader className="bg-gray-50 border-b border-gray-200 pb-4 md:pb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Badge
                  variant="outline"
                  className="px-3 py-1 bg-yellow-100 text-yellow-800 border-yellow-300 font-medium"
                >
                  Leveling
                </Badge>
                <CardTitle className="text-lg md:text-xl font-semibold text-gray-800">
                  {isEditMode ? 'Edit Survey' : 'Create Survey'}
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  onClick={startTour}
                  size="sm"
                  className="bg-blue-500 hover:bg-blue-600 text-white"
                >
                  Start Tour
                </Button>
              </div>
            </div>
            <CardDescription className="text-gray-600 mt-1">
              {isEditMode
                ? 'Update survey details and points'
                : 'Enter survey details and add leveling points below'}
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 md:p-6 space-y-6 md:space-y-8">
            {/* Survey metadata section */}
            <section className="project-info-section">
              <h3 className="text-base font-medium text-gray-800 mb-4 bg-gray-50 p-2 border-l-4 border-yellow-400 rounded-md">
                Survey Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <FormField
                  control={control}
                  name="projectId"
                  rules={{ required: 'Project is required' }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Project
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Select the project this survey belongs to
                          </span>
                        </span>
                      </FormLabel>
                      <FormControl>
                        <BorderedSelect
                          {...field}
                          onChange={(e) => {
                            const selectedId = e.target.value;
                            field.onChange(selectedId);
                            const selectedProject = projects.find(p => p._id === selectedId);
                            if (selectedProject) {
                              setValue('projectName', selectedProject.name || '');
                              setValue('projectLocation', selectedProject.location || '');
                            }
                          }}
                        >
                          <option value="">Select a Project</option>
                          {projects.map((project) => (
                            <option key={project._id} value={project._id}>
                              {project.name}
                            </option>
                          ))}
                        </BorderedSelect>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="projectName"
                  rules={{ required: 'Project name is required' }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Project Name
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Name or title of the survey project
                          </span>
                        </span>
                      </FormLabel>
                      <FormControl>
                        <BorderedInput
                          {...field}
                          placeholder="e.g. Downtown Elevation Survey"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="projectLocation"
                  rules={{ required: 'Project location is required' }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Project Location
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Physical location where the survey is being
                            conducted
                          </span>
                        </span>
                      </FormLabel>
                      <FormControl>
                        <BorderedInput
                          {...field}
                          placeholder="e.g. Main Street, City"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="company"
                  rules={{ required: 'Company is required' }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Company
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Organization conducting the survey
                          </span>
                        </span>
                      </FormLabel>
                      <FormControl>
                        <BorderedInput {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="surveyor"
                  rules={{ required: 'Surveyor name is required' }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Surveyor
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Name of the person conducting the survey
                          </span>
                        </span>
                      </FormLabel>
                      <FormControl>
                        <BorderedInput {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="startBenchMark"
                  rules={{
                    required: 'Benchmark elevation is required',
                    pattern: {
                      value: /^-?\d*\.?\d*$/,
                      message: 'Please enter a valid number',
                    },
                  }}
                  render={({ field }) => (
                    <FormItem className="benchmark-field">
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Benchmark Elevation
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Reference elevation point for the survey
                            measurements
                          </span>
                        </span>
                      </FormLabel>
                      <FormControl>
                        <BorderedInput
                          {...field}
                          type="number"
                          step="0.001"
                          placeholder="e.g. 23.918"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="weather"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Weather
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Weather conditions during the survey
                          </span>
                        </span>
                      </FormLabel>
                      <FormControl>
                        <BorderedSelect {...field}>
                          <option value="Sunny">Sunny</option>
                          <option value="Cloudy">Cloudy</option>
                          <option value="Rainy">Rainy</option>
                          <option value="Windy">Windy</option>
                          <option value="Snowy">Snowy</option>
                        </BorderedSelect>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Survey Date
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Date when the survey was conducted
                          </span>
                        </span>
                      </FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <BorderedButton
                              variant="outline"
                              className={
                                !field.value && 'text-muted-foreground'
                              }
                            >
                              {field.value ? (
                                format(field.value, 'PPP')
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </BorderedButton>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <DatePicker
                            selected={field.value}
                            onChange={(date) => field.onChange(date)}
                            inline
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="instrument"
                  rules={{
                    required: 'Instrument is required',
                  }}
                  render={({ field }) => (
                    <FormItem className="instrument-field">
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Instrument
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Survey equipment used for taking measurements
                          </span>
                        </span>
                      </FormLabel>
                      <FormControl>
                        <BorderedSelect
                          {...field}
                          disabled={loading || instruments.length === 0}
                        >
                          <option value="">Select an instrument</option>
                          {Array.isArray(instruments) &&
                          instruments.length > 0 ? (
                            instruments.map((instrument) => (
                              <option
                                key={instrument._id}
                                value={instrument._id}
                              >
                                {instrument.type} - {instrument.manufacturer}{' '}
                                {instrument.model} (SN:{' '}
                                {instrument.serialNumber})
                              </option>
                            ))
                          ) : (
                            <option value="" disabled>
                              {loading
                                ? 'Loading instruments...'
                                : 'No instruments available'}
                            </option>
                          )}
                        </BorderedSelect>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Added Calculation Method Selector */}
                <FormField
                  control={control}
                  name="calculationType"
                  defaultValue="heightOfCollimation"
                  render={({ field }) => (
                    <FormItem className="calculation-method-field">
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Calculation Method
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Choose between Rise and Fall or Height of
                            Collimation methods
                          </span>
                        </span>
                      </FormLabel>
                      <FormControl>
                        <BorderedSelect {...field}>
                          <option value="heightOfCollimation">
                            Height of Collimation
                          </option>
                          <option value="riseAndFall">Rise and Fall</option>
                        </BorderedSelect>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Added Calculate Immediately Option */}
                <FormField
                  control={control}
                  name="calculateImmediately"
                  defaultValue={true}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Calculate
                        <span className="ml-1 text-gray-500 text-xs cursor-help group relative inline-block">
                          (?)
                          <span className="hidden group-hover:block absolute left-0 bottom-full mb-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50">
                            Choose whether to calculate the survey now or later
                          </span>
                        </span>
                      </FormLabel>
                      <FormControl>
                        <BorderedSelect
                          value={field.value ? 'true' : 'false'}
                          onChange={(e) =>
                            field.onChange(e.target.value === 'true')
                          }
                        >
                          <option value="true">Calculate Now</option>
                          <option value="false">Calculate Later</option>
                        </BorderedSelect>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </section>

            <Separator className="my-4 md:my-6" />

            {/* Survey points section */}
            <section className="survey-points-section">
              <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 mb-4">
                <h3 className="text-base font-medium text-gray-800 bg-gray-50 p-2 border-l-4 border-yellow-400 rounded-md w-full md:w-auto">
                  Survey Points
                </h3>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        onClick={addNewPoint}
                        size="sm"
                        className="bg-yellow-500 hover:bg-yellow-600 text-white border border-yellow-600 px-3 py-1 h-8 rounded w-full md:w-auto add-point-button"
                      >
                        <Plus size={15} className="mr-1" /> Add Point
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Add a new survey point</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>

              <div className="overflow-x-auto">
                <SurveyPointsTable
                  fields={fields}
                  control={control}
                  handleDeletePoint={handleDeletePoint}
                  append={append}
                  showCrossSections={true}
                />
              </div>
            </section>
          </CardContent>

          <CardFooter className="flex flex-col-reverse md:flex-row md:justify-between p-4 bg-gray-50 border-t border-gray-200 space-y-4 space-y-reverse md:space-y-0 md:space-x-4">
            {!isEditMode && (
              <Button
                type="button"
                onClick={loadTestData}
                className="bg-green-500 hover:bg-green-600 text-white border border-green-600 px-4 py-2 rounded shadow-sm w-full md:w-auto mt-4 md:mt-0 test-data-button"
              >
                Load Test Data
              </Button>
            )}
            <div className="flex flex-col md:flex-row space-y-3 md:space-y-0 md:space-x-4 w-full md:w-auto md:ml-auto">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-yellow-500 hover:bg-yellow-600 text-white border border-yellow-600 px-4 py-2 rounded shadow-sm w-full md:w-auto submit-button"
              >
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save size={15} className="mr-2" />
                )}
                {isSubmitting
                  ? isEditMode
                    ? 'Updating...'
                    : 'Saving...'
                  : isEditMode
                  ? 'Update Survey'
                  : 'Create Survey'}
              </Button>
            </div>
          </CardFooter>
        </Card>
      </form>

      {/* Delete confirmation dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Benchmark Point?</AlertDialogTitle>
            <AlertDialogDescription>
              The first point is your benchmark and serves as the reference for
              all survey calculations. Deleting it will significantly change
              your survey data and results. It is recommended to keep the
              benchmark point.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPointToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              Delete Anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Form>
  );
};

const LevellingWithCrossections = () => {
  return <SurveyFormContent />;
};

export default LevellingWithCrossections;
