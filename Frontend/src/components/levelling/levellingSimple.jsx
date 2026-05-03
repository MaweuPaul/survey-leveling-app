import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import DatePicker from 'react-datepicker';
import { useAuth } from '@/Hooks/useAuth';
import { useToast } from '@/Hooks/use-toast';
import { Button } from '@/components/ui/button';
import DashboardLayout from '@/components/layout/DashboardLayout';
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
import {
  Loader2,
  Plus,
  CalendarIcon,
  Save,
  ChevronDown,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import {
  createSurvey,
  getSurveyById,
  updateSurvey,
} from '@/services/surveyService';
import { getInstruments, registerInstrument, INSTRUMENT_TYPES } from '@/services/intruments';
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
import BorderedInput from '@/components/survey/BorderedInput';
import BorderedSelect from '@/components/survey/BorderedSelect';
import BorderedButton from '@/components/survey/BorderedButton';
import AddInstrumentForm from '@/components/levelling/AddInstrumentForm';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Test data for quick loading
const testData = {
  projectName: 'Levelling test data',
  projectLocation: 'Site Location',
  company: 'Survey Company',
  surveyor: 'Field Surveyor',
  benchmarkElevation: 50.0,
  weather: 'Clear',
  date: '2023-08-01T00:00:00.000Z',
  calculations: {
    calculationType: 'heightOfCollimation',
    adjustmentMethod: 'none',
  },
  surveyPoints: [
    {
      pointId: 'P1',
      stationName: 'BM',
      backSight: 2.554,
      intermediateSight: null,
      foreSight: null,
      interval: 0,
      remarks: 'Datum RL+50 m',
    },
    {
      pointId: 'P2',
      stationName: 'A',
      backSight: null,
      intermediateSight: 1.786,
      foreSight: null,
      interval: 14.99,
      remarks: 'A',
    },
    {
      pointId: 'P3',
      stationName: 'B',
      backSight: null,
      intermediateSight: 0.927,
      foreSight: null,
      interval: 29.105,
      remarks: 'B',
    },
    {
      pointId: 'P4',
      stationName: 'C',
      backSight: null,
      intermediateSight: 1.983,
      foreSight: null,
      interval: 48.49,
      remarks: 'C',
    },
    {
      pointId: 'P5',
      stationName: 'D',
      backSight: 1.305,
      intermediateSight: null,
      foreSight: 3.589,
      interval: 63.54,
      remarks: 'D / change point 1',
    },
    {
      pointId: 'P6',
      stationName: 'E',
      backSight: null,
      intermediateSight: 1.422,
      foreSight: null,
      interval: 87.665,
      remarks: 'E',
    },
    {
      pointId: 'P7',
      stationName: 'F',
      backSight: 3.25,
      intermediateSight: null,
      foreSight: 0.571,
      interval: 102.05,
      remarks: 'F / change point 2',
    },
    {
      pointId: 'P8',
      stationName: 'G',
      backSight: null,
      intermediateSight: 1.925,
      foreSight: null,
      interval: 113.285,
      remarks: 'G',
    },
    {
      pointId: 'P9',
      stationName: 'H',
      backSight: 3.015,
      intermediateSight: null,
      foreSight: 0.462,
      interval: 128.345,
      remarks: 'H / change point 3',
    },
    {
      pointId: 'P10',
      stationName: 'J',
      backSight: null,
      intermediateSight: null,
      foreSight: 0.78,
      interval: 150.46,
      remarks: 'J',
    },
  ],
};
const SurveyFormContent = ({ showCrossSections = false }) => {
  const navigate = useNavigate();
  const { surveyId } = useParams(); // Get surveyId from URL if in edit mode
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
  const [showAddInstrumentModal, setShowAddInstrumentModal] = useState(false);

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

      console.log('Survey data for editing:', surveyData);

      // Process the survey points to ensure they have the right format for the form
      const processedPoints = surveyData.surveyPoints.map((point) => ({
        pointId: point.pointId || '',
        stationName: point.stationName || '',
        backSight: point.backSight !== null ? point.backSight : '',
        intermediateSight: point.intermediateSight || null,
        foreSight: point.foreSight !== null ? point.foreSight : '',
        interval: point.interval !== null ? point.interval : 0,
        remarks: point.remarks || '',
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

      console.log('Formatted data for form:', formattedData);

      // Reset form with the loaded data
      reset(formattedData);

      toast({
        title: 'Success',
        description: 'Survey data loaded',
      });
    } catch (error) {
      console.error('Error fetching survey data:', error);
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
      console.log('API Response:', response);

      // Properly extract the instruments array from the response
      if (response && response.data && response.data.instruments) {
        setInstruments(response.data.instruments);
      } else {
        // Fallback if the structure is different than expected
        setInstruments([]);
        console.error('Unexpected API response structure:', response);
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
      remarks:
        pointCount === 1
          ? 'Starting Benchmark'
          : pointCount === 2
          ? 'Change Point'
          : pointCount === fields.length - 1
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
    }));

    setIsSubmitting(true);

    try {
      let response;

      // Extract calculation options from form data
      const calculationType = data.calculationType || 'riseAndFall';
      const calculate = data.calculateImmediately;

      console.log('Form data being submitted:', {
        ...data,
        surveyPoints: processedPoints,
        calculationType,
        calculate,
      });

      console.log('Selected calculation type for submission:', calculationType);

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

        console.log('Update survey response:', {
          fullResponse: response,
          data: response?.data,
          nestedData: response?.data?.data,
          id: response?.data?.data?._id,
          calculationType: response?.data?.data?.calculationType,
        });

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

        console.log('Create survey response:', {
          fullResponse: response,
          data: response?.data,
          nestedData: response?.data?.data,
          id: response?.data?.data?._id,
          surveyId: response?.data?.data?.survey?._id,
        });

        toast({
          title: 'Success',
          description: calculate
            ? 'Survey saved and calculated successfully!'
            : 'Survey saved successfully!',
        });
      }
    } catch (error) {
      console.error('Error in form submission:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response,
        stack: error.stack,
      });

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

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit(onSubmit)} className="p-4 md:p-6">
        <Card className="bg-white rounded-lg overflow-hidden border border-gray-300 shadow-sm w-full">
          <CardHeader className="bg-gray-50 border-b border-gray-200 pb-4 md:pb-6">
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
            <CardDescription className="text-gray-600 mt-1">
              {isEditMode
                ? 'Update survey details and points'
                : 'Enter survey details and add leveling points below'}
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 md:p-6 space-y-6 md:space-y-8">
            {/* Survey metadata section */}
            <section>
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
                      </FormLabel>
                      <FormControl>
                        <BorderedInput
                          {...field}
                          readOnly
                          disabled
                          className="bg-gray-50 cursor-not-allowed"
                          title="Automatically set from your account"
                        />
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
                      </FormLabel>
                      <FormControl>
                        <BorderedInput
                          {...field}
                          readOnly
                          disabled
                          className="bg-gray-50 cursor-not-allowed"
                          title="Automatically set from your account"
                        />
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
                    <FormItem>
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
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Instrument
                      </FormLabel>
                      <div className="flex gap-2">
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
                                  : 'No instruments — add one →'}
                              </option>
                            )}
                          </BorderedSelect>
                        </FormControl>
                        <button
                          type="button"
                          onClick={() => setShowAddInstrumentModal(true)}
                          className="flex-shrink-0 px-3 py-2 text-xs font-medium border border-gray-300 rounded-md bg-white hover:bg-yellow-50 hover:border-yellow-400 transition-colors text-gray-700"
                          title="Add a new instrument"
                        >
                          + Add
                        </button>
                      </div>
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
                    <FormItem>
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
            <section>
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
                        className="bg-yellow-500 hover:bg-yellow-600 text-white border border-yellow-600 px-3 py-1 h-8 rounded w-full md:w-auto"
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
                <div className="rounded-lg border border-gray-300 shadow-sm overflow-hidden w-full">
                  <Table className="border-collapse">
                    <TableHeader className="bg-gray-100">
                      <TableRow className="border-b border-gray-300">
                        <TableHead className="w-[5%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                          Station
                        </TableHead>
                        <TableHead className="w-[8%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                          Point ID
                        </TableHead>
                        <TableHead className="w-[8%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                          Chainage (m)
                        </TableHead>
                        <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                          BS (m)
                        </TableHead>
                        <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                          IS (m)
                        </TableHead>
                        <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                          FS (m)
                        </TableHead>
                        <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                          Remarks
                        </TableHead>
                        <TableHead className="w-[10%] font-semibold text-sm text-gray-700 p-2">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fields.length > 0 ? (
                        fields.map((field, index) => (
                          <TableRow
                            key={field.id}
                            className="bg-white border-b border-gray-300"
                          >
                            {/* Station name */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.stationName`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput {...field} />
                                )}
                              />
                            </TableCell>

                            {/* Point ID */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.pointId`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput {...field} />
                                )}
                              />
                            </TableCell>

                            {/* Chainage */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.interval`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput
                                    {...field}
                                    type="number"
                                    step="0.001"
                                    value={
                                      field.value === null ? '' : field.value
                                    }
                                    onChange={(e) => {
                                      field.onChange(
                                        e.target.value === ''
                                          ? null
                                          : parseFloat(e.target.value)
                                      );
                                    }}
                                  />
                                )}
                              />
                            </TableCell>

                            {/* BS */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.backSight`}
                                control={control}
                                render={({ field: inputField }) => (
                                  <BorderedInput
                                    {...inputField}
                                    type="number"
                                    step="0.001"
                                    value={
                                      inputField.value === null
                                        ? ''
                                        : inputField.value
                                    }
                                    onChange={(e) => {
                                      inputField.onChange(
                                        e.target.value === ''
                                          ? null
                                          : parseFloat(e.target.value)
                                      );
                                    }}
                                  />
                                )}
                              />
                            </TableCell>

                            {/* IS */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.intermediateSight`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput
                                    {...field}
                                    type="number"
                                    step="0.001"
                                    value={
                                      field.value === null ? '' : field.value
                                    }
                                    onChange={(e) => {
                                      field.onChange(
                                        e.target.value === ''
                                          ? null
                                          : parseFloat(e.target.value)
                                      );
                                    }}
                                  />
                                )}
                              />
                            </TableCell>

                            {/* FS */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.foreSight`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput
                                    {...field}
                                    type="number"
                                    step="0.001"
                                    value={
                                      field.value === null ? '' : field.value
                                    }
                                    onChange={(e) => {
                                      field.onChange(
                                        e.target.value === ''
                                          ? null
                                          : parseFloat(e.target.value)
                                      );
                                    }}
                                  />
                                )}
                              />
                            </TableCell>

                            {/* Remarks */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.remarks`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput {...field} />
                                )}
                              />
                            </TableCell>

                            {/* Actions */}
                            <TableCell className="p-1 text-center">
                              <Button
                                type="button"
                                onClick={() => handleDeletePoint(index)}
                                size="sm"
                                className="bg-red-500 hover:bg-red-600 text-white border border-red-600 px-3 py-1 h-8"
                              >
                                <Trash2 size={15} className="mr-1" />
                                Delete
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={8}
                            className="text-center py-8 text-gray-500"
                          >
                            No survey points added yet.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </section>
          </CardContent>

          <CardFooter className="flex flex-col-reverse md:flex-row md:justify-between p-4 bg-gray-50 border-t border-gray-200 space-y-4 space-y-reverse md:space-y-0 md:space-x-4">
            {!isEditMode && (
              <Button
                type="button"
                onClick={loadTestData}
                className="bg-green-500 hover:bg-green-600 text-white border border-green-600 px-4 py-2 rounded shadow-sm w-full md:w-auto mt-4 md:mt-0"
              >
                Load Test Data
              </Button>
            )}
            <div className="flex flex-col md:flex-row space-y-3 md:space-y-0 md:space-x-4 w-full md:w-auto md:ml-auto">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-yellow-500 hover:bg-yellow-600 text-white border border-yellow-600 px-4 py-2 rounded shadow-sm w-full md:w-auto"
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
                  : 'Save Survey'}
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

      {/* Add Instrument Modal */}
      {showAddInstrumentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 mx-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Add New Instrument</h2>
            <AddInstrumentForm
              onSuccess={(newInstrument) => {
                setInstruments((prev) => [...prev, newInstrument]);
                setValue('instrument', newInstrument._id);
                setShowAddInstrumentModal(false);
                toast({ title: 'Instrument added', description: `${newInstrument.type} added and selected.` });
              }}
              onClose={() => setShowAddInstrumentModal(false)}
            />
          </div>
        </div>
      )}
    </Form>
  );
};

const LevellingSimple = ({ showCrossSections = false }) => {
  return <SurveyFormContent showCrossSections={showCrossSections} />;
};

export default LevellingSimple;
