import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useToast } from '@/Hooks/use-toast';
import { format } from 'date-fns';
import {
  getSurveyById,
  updateSurvey,
  recalculateSurvey as recalculateSurveyApi,
} from '@/services/surveyService';
import { getSurveyByIdTest } from '@/services/surveyTestService';
import { useQuery } from '@tanstack/react-query';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Printer,
  Download,
  Edit,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
  CheckCircle,
  RotateCw,
  Info as InfoIcon,
} from 'lucide-react';
import CalculationMethodSelector from '@/components/survey/CalculationMethodSelector';
import { queryClient } from '@/lib/react-query';
import { printSurvey, exportToCsv, exportToPdf } from '@/utils/exportUtils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// Helper functions for formatting and displaying data
const formatValue = (value, decimals = 3) => {
  if (value === null || value === undefined) return '-';
  return Number(value).toFixed(decimals);
};

const getMovementType = (point, index, isHeightOfCollimation) => {
  // First point is always benchmark
  if (index === 0 || point.movementType === 'benchmark') {
    return 'benchmark';
  }

  // For Height of Collimation method
  if (isHeightOfCollimation) {
    if (point.heightDifference > 0) {
      return 'rise';
    } else if (point.heightDifference < 0) {
      return 'fall';
    } else {
      return point.movementType || 'level';
    }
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

const ViewSurveyContent = () => {
  const { surveyId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  // Set initial state to null to indicate it hasn't been determined yet
  const [selectedCalculationMethod, setSelectedCalculationMethod] =
    useState(null);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [lastCalculationTime, setLastCalculationTime] = useState(Date.now());

  // Helper function to extract calculation type from data
  const getCalculationTypeFromData = (data) => {
    // Debug info
    console.log(
      'Determining calculation type from data:',
      data?.calculationType
    );

    // Check for the calculationType field directly
    if (data?.calculationType) {
      console.log(`Found calculation type: ${data.calculationType}`);
      return data.calculationType; // Return exactly as it appears in the API
    }

    // Check in calculations object if main property not found
    if (data?.calculations?.calculationType) {
      return data.calculations.calculationType;
    }

    // For draft surveys, check project name as a fallback
    if (data?.status === 'draft' && data?.projectName) {
      const projectName = data.projectName.toLowerCase();
      if (
        projectName.includes('height of collimation') ||
        projectName.includes('hoc')
      ) {
        console.log('Using HOC based on project name');
        return 'heightOfCollimation';
      }
    }

    // Default to riseAndFall if nothing else found
    console.log('Defaulting to riseAndFall');
    return 'riseAndFall';
  };

  // Use React Query for data fetching
  const {
    data: survey,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['survey', surveyId, lastCalculationTime],
    queryFn: async () => {
      try {
        // Get the survey data without calculation - fetch as-is from DB
        const response = await getSurveyById(surveyId, {
          calculate: false, // Never auto-calculate
          calculationType: selectedCalculationMethod,
        });

        // Handle different response formats
        let surveyData;

        if (response.success && response.data) {
          // Format: { success: true, data: {...} }
          surveyData = response.data;
        } else if (response.data?.data) {
          // Format: { data: { data: {...} } }
          surveyData = response.data.data;
        } else if (response.data) {
          // Format: { data: {...} }
          surveyData = response.data;
        } else {
          // Fallback to the entire response if no other format matches
          surveyData = response;
        }

        // Add detailed logging for debugging
        console.log('Survey data raw:', response);
        console.log('Survey data extracted:', surveyData);
        console.log('Survey calculationType:', surveyData.calculationType);

        // Special handling for draft surveys to detect the correct calculation method
        if (surveyData?.status === 'draft') {
          // Check if the project name indicates a specific calculation method
          const projectName = surveyData.projectName || '';
          const projectNameLower = projectName.toLowerCase();

          // If project name mentions "Height of Collimation" but the API returns riseAndFall
          if (
            projectNameLower.includes('height of collimation') ||
            projectNameLower.includes('hoc')
          ) {
            // Override the calculation type to match the project name
            surveyData.calculationType = 'heightOfCollimation';
            console.log('Detected HOC calculation type from project name');
          }
        }

        return surveyData;
      } catch (e) {
        console.error('Error fetching survey:', e);
        // Use the test service as fallback for development
        const response = await getSurveyByIdTest(surveyId);
        console.log('Fallback to test service:', response);
        return response.data || response;
      }
    },
    staleTime: 0,
    cacheTime: 5 * 60 * 1000,
    onError: (error) => {
      console.error('Error fetching survey:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to load survey',
        variant: 'destructive',
      });
    },
    onSuccess: (data) => {
      console.log('Survey data fetched successfully:', data);

      // Use the helper function to determine calculation type
      const calculationType = getCalculationTypeFromData(data);

      // Only update if different or not set yet
      if (calculationType !== selectedCalculationMethod) {
        console.log(
          `Setting calculation method to ${calculationType} based on survey data`
        );
        setSelectedCalculationMethod(calculationType);
      }

      setIsRecalculating(false);
    },
  });

  // NOW ADD THE USEEFFECT HERE AFTER THE QUERY IS DEFINED
  useEffect(() => {
    if (survey && selectedCalculationMethod === null) {
      console.log(
        'Setting initial calculation method from survey data:',
        survey
      );

      // Get calculation method from survey data
      const calculationType = getCalculationTypeFromData(survey);
      console.log('Detected calculation type:', calculationType);

      // Update state with the detected calculation type
      setSelectedCalculationMethod(calculationType);
    }
  }, [survey, selectedCalculationMethod]);

  // Function to recalculate the survey with the selected method
  const recalculateSurvey = async (method) => {
    try {
      setIsRecalculating(true);

      console.log('Starting recalculation with method:', method);

      // Ensure we use the proper format for the method
      let apiMethod = method;

      // Convert hoc -> heightOfCollimation for API compatibility if needed
      if (method === 'hoc') {
        apiMethod = 'heightOfCollimation';
      }

      console.log('Using API method:', apiMethod);

      // Use the dedicated recalculate function which is optimized for calculation operations
      const updateResponse = await recalculateSurveyApi(surveyId, apiMethod);

      console.log('Recalculation response:', updateResponse);

      // Extract the survey data from the response
      if (updateResponse?.data) {
        // Directly update the cache with the API response data
        queryClient.setQueryData(
          ['survey', surveyId, lastCalculationTime],
          updateResponse.data
        );

        // Also update the selected calculation method to match the response
        const newCalcType = getCalculationTypeFromData(updateResponse.data);
        setSelectedCalculationMethod(newCalcType);

        // Update lastCalculationTime to force a refresh
        setLastCalculationTime(Date.now());
      } else {
        // If for some reason we don't have data in the response, force a refetch
        await queryClient.removeQueries(['survey', surveyId]);
        await queryClient.invalidateQueries(['survey', surveyId]);
        setLastCalculationTime(Date.now());
        await refetch();
      }

      setIsRecalculating(false);

      // Get the display name for the method
      const displayMethodName =
        method === 'hoc' || method === 'heightOfCollimation'
          ? 'Height of Collimation'
          : 'Rise and Fall';

      toast({
        title: 'Calculation Complete',
        description: `Survey calculated using ${displayMethodName} method`,
      });
    } catch (error) {
      console.error('Calculation error:', error);
      toast({
        title: 'Calculation Failed',
        description: error.message || 'Failed to calculate survey',
        variant: 'destructive',
      });
      setIsRecalculating(false);
    }
  };

  const handleCalculationMethodChange = (method) => {
    console.log('Setting calculation method:', method);

    // Just update the selected method without triggering calculation
    setSelectedCalculationMethod(method);

    // Don't show toast - the component will handle the UI feedback
  };

  // Handler to calculate using current method
  const handleRecalculate = () => {
    recalculateSurvey(selectedCalculationMethod);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <Card className="bg-red-50 border border-red-300">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-red-600">
              <AlertTriangle size={20} />
              <h3 className="text-lg font-semibold">Error Loading Survey</h3>
            </div>
            <p className="mt-2 text-red-700">{error.message}</p>
            <Button
              onClick={() => navigate('/level')}
              className="mt-4 bg-red-600 hover:bg-red-700 text-white"
            >
              <ArrowLeft size={16} className="mr-2" /> Return to Survey List
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold">Survey Not Found</h3>
            <p className="mt-2">The requested survey could not be found.</p>
            <Button onClick={() => navigate('/level')} className="mt-4">
              <ArrowLeft size={16} className="mr-2" /> Return to Survey List
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const surveyData = survey;
  const summary = surveyData.summary || {};
  const isDraft = surveyData.status === 'draft';

  // Use the selectedCalculationMethod instead of looking at the survey data
  const isHeightOfCollimation =
    selectedCalculationMethod === 'hoc' ||
    selectedCalculationMethod === 'heightOfCollimation' ||
    surveyData?.calculationType === 'heightOfCollimation' ||
    surveyData?.calculationType === 'hoc' ||
    surveyData?.calculations?.calculationType === 'heightOfCollimation' ||
    surveyData?.calculations?.calculationType === 'hoc';

  // Get the original calculation type for comparison
  const originalCalculationType =
    surveyData?.calculationType ||
    surveyData?.calculations?.calculationType ||
    'riseAndFall';

  // Debug the current calculation method
  console.log('Current calculation method state:', {
    selectedMethod: selectedCalculationMethod,
    originalType: originalCalculationType,
    surveyCalculationType: surveyData?.calculations?.calculationType,
    isHeightOfCollimation: isHeightOfCollimation,
  });

  // Check if data was already calculated
  const hasCalculationResults = Boolean(
    summary?.arithmeticCheck ||
      summary?.calculations ||
      (surveyData.points &&
        surveyData.points.some(
          (p) =>
            p.heightOfCollimation !== undefined ||
            p.heightDifference !== undefined ||
            p.rise !== undefined ||
            p.fall !== undefined ||
            p.reducedLevel !== undefined
        ))
  );

  // Check if survey has reduced levels calculated
  const hasReducedLevels = Boolean(
    surveyData.points &&
      surveyData.points.some(
        (p) =>
          p.reducedLevel !== undefined &&
          p.reducedLevel !== null &&
          // For first point, it would match benchmark elevation
          (p.pointId !== 'P1'
            ? p.reducedLevel !== surveyData.benchmarkElevation
            : true)
      )
  );

  // Check if this is a completed survey missing calculation data
  const isIncompleteCompletedSurvey =
    surveyData.status === 'completed' &&
    (!hasCalculationResults || !hasReducedLevels);

  // Always show recalculate button
  const shouldShowRecalculateButton = true;

  // Calculate formatted date if available
  const formattedDate = surveyData.date
    ? format(new Date(surveyData.date), 'MMMM do, yyyy')
    : null;

  // Extract survey ID from _id if needed
  const displaySurveyId =
    surveyData.surveyId ||
    (surveyData._id
      ? surveyData._id.toString().slice(-6).toUpperCase()
      : 'Unknown');

  return (
    <div className="space-y-6 pb-10">
      {/* Header section with back button, title and actions */}
      <div className="flex-col md:flex-row flex-start md:justify-between items-center">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate('/level')}
            title="Back to Surveys List"
          >
            <ArrowLeft size={18} />
          </Button>
          <h1 className="text-2xl font-bold">Levelling Survey</h1>
        </div>
        <div className="flex gap-2 mt-2 md:mt-0">
          <Button
            variant="outline"
            title="Print Survey"
            onClick={() => printSurvey(surveyData)}
          >
            <Printer size={18} className="mr-2" />
            Print
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" title="Export Survey">
                <Download size={18} className="mr-2" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => exportToPdf(surveyData)}>
                Export as PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportToCsv(surveyData)}>
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            onClick={() => navigate(`/level/edit/${surveyId}`)}
            className="bg-yellow-500 hover:bg-yellow-600 text-white"
          >
            <Edit size={18} className="mr-2" />
            Edit
          </Button>
        </div>
      </div>

      {/* Survey details and badges */}
      <div className="flex flex-wrap gap-2 items-center">
        <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
          Leveling
        </Badge>
        <h2 className="text-lg font-semibold">Survey Details</h2>
        {isDraft && (
          <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
            Draft
          </Badge>
        )}
      </div>

      <div className="text-gray-600">
        ID: {displaySurveyId} {formattedDate && <span>• {formattedDate}</span>}
      </div>

      {/* Warning for incomplete calculation data - only show this if it has some calculation data */}
      {hasCalculationResults && !hasReducedLevels && (
        <Card className="bg-yellow-50 border-yellow-200">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={20}
                className="text-yellow-600 flex-shrink-0 mt-0.5"
              />
              <div>
                <h3 className="font-medium text-yellow-800">
                  Incomplete Calculation Data
                </h3>
                <p className="text-sm text-yellow-700">
                  This survey has some calculation data but appears to be
                  incomplete. Click the "Calculate" button to fully calculate
                  all values.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Survey Calculation Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4">
          <CalculationMethodSelector
            currentMethod={selectedCalculationMethod}
            onMethodChange={handleCalculationMethodChange}
            isLoading={isRecalculating}
            hasCalculationResults={hasCalculationResults}
            onRecalculate={handleRecalculate}
            activeMethod={originalCalculationType}
          />
        </div>
      </div>

      {/* Main content grid with 3 sections */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Project Information */}
        <Card className="md:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Project Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Project:</span>
                <span className="font-medium">{surveyData.projectName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Location:</span>
                <span className="font-medium">
                  {surveyData.projectLocation}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Company:</span>
                <span className="font-medium">{surveyData.company}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Surveyor:</span>
                <span className="font-medium">{surveyData.surveyor}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Weather:</span>
                <span className="font-medium">{surveyData.weather}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Survey Setup */}
        <Card className="md:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Survey Setup</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Benchmark Elevation:</span>
                <span className="font-medium">
                  {formatValue(surveyData.benchmarkElevation)} m
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Distance:</span>
                <span className="font-medium">
                  {formatValue(summary.totalDistance || 0)} m
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Points:</span>
                <span className="font-medium">
                  {surveyData.points?.length || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Survey Type:</span>
                <span className="font-medium">Levelling</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Calculations */}
        <Card className="md:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Calculations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Total Rise:</span>
                <span className="font-medium text-green-600 flex items-center">
                  <ChevronUp size={14} className="mr-1" />
                  {formatValue(
                    summary.riseSum || summary.calculations?.riseSum || 0
                  )}{' '}
                  m
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Fall:</span>
                <span className="font-medium text-red-600 flex items-center">
                  <ChevronDown size={14} className="mr-1" />
                  {formatValue(
                    summary.fallSum || summary.calculations?.fallSum || 0
                  )}{' '}
                  m
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Method:</span>
                <span className="font-medium">
                  {isHeightOfCollimation
                    ? 'Height of Collimation'
                    : 'Rise and Fall'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status:</span>
                <span
                  className={`font-medium ${
                    summary.arithmeticCheck?.isValid
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}
                >
                  {summary.arithmeticCheck?.isValid
                    ? 'Valid'
                    : 'Requires Review'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Survey Summary */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Survey Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-sm text-gray-700 pb-2 border-b mb-3">
                Arithmetic Check
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">BS - FS:</span>
                    <span className="font-medium">
                      {formatValue(summary.arithmeticCheck?.bsMinusFs)} m
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Last - First RL:</span>
                    <span className="font-medium">
                      {formatValue(summary.arithmeticCheck?.lastMinusFirstRL)} m
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Is Valid:</span>
                    <span
                      className={`font-medium ${
                        summary.arithmeticCheck?.isValid
                          ? 'text-green-600'
                          : 'text-red-600'
                      }`}
                    >
                      {summary.arithmeticCheck?.isValid ? 'Yes' : 'No'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-sm text-gray-700 pb-2 border-b mb-3">
                Detailed Calculations
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">BS Sum:</span>
                    <span className="font-medium">
                      {formatValue(summary.calculations?.backSightSum)} m
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">FS Sum:</span>
                    <span className="font-medium">
                      {formatValue(summary.calculations?.foreSightSum)} m
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">IS Sum:</span>
                    <span className="font-medium">
                      {formatValue(summary.calculations?.intermediateSightSum)}{' '}
                      m
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Rise Sum:</span>
                    <span className="font-medium text-green-600">
                      {formatValue(summary.calculations?.riseSum)} m
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Fall Sum:</span>
                    <span className="font-medium text-red-600">
                      {formatValue(summary.calculations?.fallSum)} m
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Difference:</span>
                    <span className="font-medium">
                      {formatValue(
                        summary.calculations?.riseFallDifference ||
                          summary.calculations?.sumDifference
                      )}{' '}
                      m
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Survey Points Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Survey Points</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Point</TableHead>
                  <TableHead>Station</TableHead>
                  <TableHead>BS (m)</TableHead>
                  <TableHead>IS (m)</TableHead>
                  <TableHead>FS (m)</TableHead>
                  <TableHead>RL (m)</TableHead>
                  {!isHeightOfCollimation && (
                    <>
                      <TableHead>Rise (m)</TableHead>
                      <TableHead>Fall (m)</TableHead>
                    </>
                  )}
                  {isHeightOfCollimation && (
                    <TableHead>Height of Collimation (m)</TableHead>
                  )}
                  <TableHead>Distance (m)</TableHead>
                  <TableHead>Movement</TableHead>
                  <TableHead>Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {surveyData.points &&
                  surveyData.points.map((point, index) => {
                    const movementType = getMovementType(
                      point,
                      index,
                      isHeightOfCollimation
                    );

                    return (
                      <TableRow key={point.pointId || index}>
                        <TableCell>
                          {point.pointId || `P${index + 1}`}
                        </TableCell>
                        <TableCell>{point.stationName || '-'}</TableCell>
                        <TableCell>{formatValue(point.backSight)}</TableCell>
                        <TableCell>
                          {formatValue(point.intermediateSight)}
                        </TableCell>
                        <TableCell>{formatValue(point.foreSight)}</TableCell>
                        <TableCell className="font-medium">
                          {formatValue(point.reducedLevel)}
                        </TableCell>
                        {!isHeightOfCollimation && (
                          <>
                            <TableCell
                              className={point.rise ? 'text-green-600' : ''}
                            >
                              {point.rise !== null &&
                              point.rise !== undefined &&
                              point.rise !== 0
                                ? formatValue(point.rise)
                                : '-'}
                            </TableCell>
                            <TableCell
                              className={point.fall ? 'text-red-600' : ''}
                            >
                              {point.fall !== null &&
                              point.fall !== undefined &&
                              point.fall !== 0
                                ? formatValue(point.fall)
                                : '-'}
                            </TableCell>
                          </>
                        )}
                        {isHeightOfCollimation && (
                          <TableCell className="font-medium">
                            {formatValue(point.heightOfCollimation)}
                          </TableCell>
                        )}
                        <TableCell>{point.interval || '0'}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`
                            ${
                              movementType === 'benchmark'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : movementType === 'rise'
                                ? 'bg-green-50 text-green-700 border-green-200'
                                : movementType === 'fall'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-gray-50 text-gray-700 border-gray-200'
                            }
                          `}
                            title={
                              isHeightOfCollimation &&
                              point.heightDifference !== undefined
                                ? `Height difference: ${formatValue(
                                    point.heightDifference
                                  )} m`
                                : !isHeightOfCollimation &&
                                  (point.rise || point.fall)
                                ? `${
                                    point.rise ? 'Rise' : 'Fall'
                                  }: ${formatValue(point.rise || point.fall)} m`
                                : ''
                            }
                          >
                            {movementType === 'benchmark'
                              ? 'Benchmark'
                              : movementType === 'rise'
                              ? 'Rise'
                              : movementType === 'fall'
                              ? 'Fall'
                              : 'Level'}
                          </Badge>
                        </TableCell>
                        <TableCell>{point.remarks || '-'}</TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const ViewSurvey = () => {
  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-6">
        <ViewSurveyContent />
      </div>
    </DashboardLayout>
  );
};

export default ViewSurvey;
