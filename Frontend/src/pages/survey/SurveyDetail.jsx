import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useToast } from '@/Hooks/use-toast';
import { format } from 'date-fns';
import { getSurveyById, recalculateSurvey } from '@/services/surveyService';
import { getSurveyByIdTest } from '@/services/surveyTestService';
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
  TableCaption,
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
} from 'lucide-react';
import CalculationMethodSelector from '@/components/survey/CalculationMethodSelector';
import { printSurvey, exportToCsv, exportToPdf } from '@/utils/exportUtils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import LevelingProfileChart from '@/components/survey/LevelingProfileChart';

const SurveyDetailContent = () => {
  const { surveyId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [survey, setSurvey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Track both selected (in dropdown) and active (used for calculations) method separately
  const [selectedCalculationMethod, setSelectedCalculationMethod] =
    useState('riseAndFall');
  const [activeCalculationMethod, setActiveCalculationMethod] =
    useState('riseAndFall');
  const [isRecalculating, setIsRecalculating] = useState(false);

  useEffect(() => {
    fetchSurvey();
  }, [surveyId]);

  // Initial fetch should use the active calculation method
  const fetchSurvey = async () => {
    setLoading(true);
    try {
      let response;
      try {
        response = await getSurveyById(surveyId, {
          calculationType: activeCalculationMethod, // Use active method, not selected
        });
      } catch (e) {
        console.log('Using test service as fallback');
        response = await getSurveyByIdTest('mock-survey-1');
        response = {
          data: {
            survey: response.data,
            summary: {
              totalPoints: response.data.surveyPoints.length,
              totalRise: 7.091,
              totalFall: 3.729,
              closingError: 0.42,
              isLoop: false,
              totalDistance: 105,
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
      }

      setSurvey(response.data);

      // On initial load, sync the selected method with what's returned from API
      if (response.data?.survey?.calculations?.calculationType) {
        const apiMethod = response.data.survey.calculations.calculationType;
        setSelectedCalculationMethod(apiMethod);
        setActiveCalculationMethod(apiMethod);
      }
    } catch (error) {
      setError(error.message || 'Failed to load survey');
      toast({
        title: 'Error',
        description: error.message || 'Failed to load survey',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCalculationMethodChange = (method) => {
    // Only update the selected method in dropdown, not the active one
    if (method !== selectedCalculationMethod) {
      setSelectedCalculationMethod(method);
    }
  };

  const handleRecalculate = async (method) => {
    setIsRecalculating(true);
    try {
      const calculationMethod = method || selectedCalculationMethod;

      await recalculateSurvey(surveyId, calculationMethod);

      // Update the active method after successful recalculation
      setActiveCalculationMethod(calculationMethod);

      await fetchSurvey();

      toast({
        title: 'Calculation Complete',
        description: `Survey recalculated using ${
          calculationMethod === 'heightOfCollimation'
            ? 'Height of Collimation'
            : 'Rise and Fall'
        } method`,
      });
    } catch (error) {
      toast({
        title: 'Calculation Error',
        description: error.message || 'Failed to recalculate survey',
        variant: 'destructive',
      });
    } finally {
      setIsRecalculating(false);
    }
  };

  if (loading && !survey) {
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
            <p className="mt-2 text-red-700">{error}</p>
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

  if (!survey || !survey.survey) {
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

  const { survey: surveyData, summary } = survey;
  const isHeightOfCollimation =
    activeCalculationMethod === 'heightOfCollimation' || // Use active method, not surveyData.calculations
    activeCalculationMethod === 'hoc';

  const hasCalculationResults = !!survey?.summary;
  const hasReducedLevels = surveyData.surveyPoints.some(
    (point) => point.reducedLevel !== null
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/level')}
            className="border-gray-300"
          >
            <ArrowLeft size={16} className="mr-2" /> Back
          </Button>
          <h1 className="text-2xl font-semibold text-gray-800">
            {surveyData.projectName}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="border-gray-300"
            onClick={() => printSurvey(surveyData)}
          >
            <Printer size={16} className="mr-2" /> Print
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="border-gray-300">
                <Download size={16} className="mr-2" /> Export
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
            className="bg-yellow-500 hover:bg-yellow-600 text-white border border-yellow-600"
            onClick={() => navigate(`/level/edit/${surveyId}`)}
          >
            <Edit size={16} className="mr-2" /> Edit
          </Button>
        </div>
      </div>

      {/* Survey Info Card */}
      <Card className="bg-white overflow-hidden border border-gray-300 shadow-sm">
        <CardHeader className="bg-gray-50 border-b border-gray-200 pb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Badge
                variant="outline"
                className="px-3 py-1 bg-yellow-100 text-yellow-800 border-yellow-300 font-medium"
              >
                Leveling
              </Badge>
              <CardTitle className="text-xl font-semibold text-gray-800">
                Survey Details
              </CardTitle>
            </div>
          </div>
          <CardDescription className="text-gray-600 mt-1">
            ID: {surveyData.surveyId} •{' '}
            {format(new Date(surveyData.surveyDate), 'PPP')}
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6 space-y-8">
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
                      incomplete. Use the calculation method selector to fully
                      calculate all values.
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
                activeMethod={activeCalculationMethod}
              />

              {/* Survey metadata */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-4">
                  <h3 className="text-base font-medium text-gray-800 mb-2 bg-gray-50 p-2 border-l-4 border-yellow-400 rounded-md">
                    Project Information
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Project:</span>
                      <span className="font-medium">
                        {surveyData.projectName}
                      </span>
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
                </div>

                <div className="space-y-4">
                  <h3 className="text-base font-medium text-gray-800 mb-2 bg-gray-50 p-2 border-l-4 border-yellow-400 rounded-md">
                    Survey Setup
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-500">
                        Benchmark Elevation:
                      </span>
                      <span className="font-medium">
                        {surveyData.startBenchMark.toFixed(3)} m
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Total Distance:</span>
                      <span className="font-medium">
                        {summary.totalDistance} m
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Points:</span>
                      <span className="font-medium">{summary.totalPoints}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Survey Type:</span>
                      <span className="font-medium">Levelling</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-base font-medium text-gray-800 mb-2 bg-gray-50 p-2 border-l-4 border-yellow-400 rounded-md">
                    Calculations
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Total Rise:</span>
                      <span className="font-medium text-green-600">
                        <ChevronUp size={16} className="inline mr-1" />
                        {summary.riseSum !== undefined
                          ? summary.riseSum.toFixed(3)
                          : '0.000'}{' '}
                        m
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Total Fall:</span>
                      <span className="font-medium text-red-600">
                        <ChevronDown size={16} className="inline mr-1" />
                        {summary.fallSum !== undefined
                          ? summary.fallSum.toFixed(3)
                          : '0.000'}{' '}
                        m
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Calculation Method:</span>
                      <span className="font-medium">
                        {isHeightOfCollimation
                          ? 'Height of Collimation'
                          : 'Rise and Fall'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Detailed Survey Summary */}
              <div className="mb-6">
                <h3 className="text-base font-medium text-gray-800 mb-4 bg-gray-50 p-2 border-l-4 border-yellow-400 rounded-md">
                  Survey Summary
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div className="space-y-2 border p-4 rounded-md">
                    <h4 className="font-semibold text-sm text-gray-700 pb-2 border-b mb-3">
                      Arithmetic Check
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-500">BS - FS:</span>
                          <span className="font-medium">
                            {summary.arithmeticCheck?.bsMinusFs?.toFixed(3) ||
                              '0.000'}{' '}
                            m
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">
                            Last - First RL:
                          </span>
                          <span className="font-medium">
                            {summary.arithmeticCheck?.lastMinusFirstRL?.toFixed(
                              3
                            ) || '0.000'}{' '}
                            m
                          </span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {!isHeightOfCollimation && (
                          <div className="flex justify-between">
                            <span className="text-gray-500">Rise - Fall:</span>
                            <span className="font-medium">
                              {summary.arithmeticCheck?.riseMinusFall?.toFixed(
                                3
                              ) || '0.000'}{' '}
                              m
                            </span>
                          </div>
                        )}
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
                    </div>
                  </div>

                  <div className="space-y-2 border p-4 rounded-md">
                    <h4 className="font-semibold text-sm text-gray-700 pb-2 border-b mb-3">
                      Calculation Sums
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-500">BS Sum:</span>
                          <span className="font-medium">
                            {summary.calculations?.backSightSum?.toFixed(3) ||
                              '0.000'}{' '}
                            m
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">FS Sum:</span>
                          <span className="font-medium">
                            {summary.calculations?.foreSightSum?.toFixed(3) ||
                              '0.000'}{' '}
                            m
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">IS Sum:</span>
                          <span className="font-medium">
                            {summary.calculations?.intermediateSightSum?.toFixed(
                              3
                            ) || '0.000'}{' '}
                            m
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Rise Sum:</span>
                          <span className="font-medium text-green-600">
                            {summary.calculations?.riseSum?.toFixed(3) ||
                              '0.000'}{' '}
                            m
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Fall Sum:</span>
                          <span className="font-medium text-red-600">
                            {summary.calculations?.fallSum?.toFixed(3) ||
                              '0.000'}{' '}
                            m
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Difference:</span>
                          <span className="font-medium">
                            {summary.calculations?.riseFallDifference?.toFixed(
                              3
                            ) ||
                              summary.calculations?.sumDifference?.toFixed(3) ||
                              '0.000'}{' '}
                            m
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Survey Points Table */}
              <div>
                <h3 className="text-base font-medium text-gray-800 mb-4 bg-gray-50 p-2 border-l-4 border-yellow-400 rounded-md">
                  Survey Points
                </h3>
                <div className="rounded-lg border border-gray-300 shadow-sm overflow-hidden">
                  <Table>
                    <TableHeader className="bg-gray-100">
                      <TableRow className="border-b border-gray-300">
                        <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                          Point
                        </TableHead>
                        <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                          Station
                        </TableHead>
                        <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                          BS (m)
                        </TableHead>
                        <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                          IS (m)
                        </TableHead>
                        <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                          FS (m)
                        </TableHead>
                        {isHeightOfCollimation ? (
                          <>
                            <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                              HoC (m)
                            </TableHead>
                            <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                              Distance (m)
                            </TableHead>
                            <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                              RL (m)
                            </TableHead>
                            <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                              Movement
                            </TableHead>
                          </>
                        ) : (
                          <>
                            <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                              RL (m)
                            </TableHead>
                            <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                              Rise (m)
                            </TableHead>
                            <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                              Fall (m)
                            </TableHead>
                            <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                              Distance (m)
                            </TableHead>
                            <TableHead className="font-medium text-gray-700 border-r border-gray-300">
                              Movement
                            </TableHead>
                          </>
                        )}
                        <TableHead className="font-medium text-gray-700">
                          Remarks
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {surveyData.surveyPoints.map((point, index) => (
                        <TableRow
                          key={point._id || index}
                          className={
                            index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                          }
                        >
                          <TableCell className="border-r border-gray-300">
                            {point.pointId}
                          </TableCell>
                          <TableCell className="border-r border-gray-300">
                            {point.stationName}
                          </TableCell>
                          <TableCell className="border-r border-gray-300">
                            {point.backSight !== null
                              ? point.backSight.toFixed(3)
                              : '-'}
                          </TableCell>
                          <TableCell className="border-r border-gray-300">
                            {point.intermediateSight !== null
                              ? point.intermediateSight.toFixed(3)
                              : '-'}
                          </TableCell>
                          <TableCell className="border-r border-gray-300">
                            {point.foreSight !== null
                              ? point.foreSight.toFixed(3)
                              : '-'}
                          </TableCell>

                          {isHeightOfCollimation ? (
                            <>
                              <TableCell className="border-r border-gray-300">
                                {point.heightOfCollimation !== null
                                  ? point.heightOfCollimation.toFixed(3)
                                  : '-'}
                              </TableCell>
                              <TableCell className="border-r border-gray-300">
                                {point.interval}
                              </TableCell>
                              <TableCell className="border-r border-gray-300 font-medium">
                                {point.reducedLevel !== null
                                  ? point.reducedLevel.toFixed(3)
                                  : '-'}
                              </TableCell>
                              <TableCell className="border-r border-gray-300">
                                {point.movementType === 'benchmark' && (
                                  <Badge className="px-2 py-0.5 bg-blue-100 text-blue-800">
                                    Benchmark
                                  </Badge>
                                )}
                              </TableCell>
                            </>
                          ) : (
                            <>
                              <TableCell className="border-r border-gray-300 font-medium">
                                {point.reducedLevel !== null
                                  ? point.reducedLevel.toFixed(3)
                                  : '-'}
                              </TableCell>
                              <TableCell className="border-r border-gray-300 text-green-600">
                                {point.rise !== null
                                  ? point.rise.toFixed(3)
                                  : '-'}
                              </TableCell>
                              <TableCell className="border-r border-gray-300 text-red-600">
                                {point.fall !== null
                                  ? point.fall.toFixed(3)
                                  : '-'}
                              </TableCell>
                              <TableCell className="border-r border-gray-300">
                                {point.interval}
                              </TableCell>
                              <TableCell className="border-r border-gray-300">
                                {point.movementType && (
                                  <Badge
                                    className={`px-2 py-0.5 ${
                                      point.movementType === 'rise'
                                        ? 'bg-green-100 text-green-800'
                                        : point.movementType === 'fall'
                                        ? 'bg-red-100 text-red-800'
                                        : point.movementType === 'benchmark'
                                        ? 'bg-blue-100 text-blue-800'
                                        : 'bg-gray-100 text-gray-800'
                                    }`}
                                  >
                                    {point.movementType === 'benchmark'
                                      ? 'Benchmark'
                                      : point.movementType
                                          .charAt(0)
                                          .toUpperCase() +
                                        point.movementType.slice(1)}
                                  </Badge>
                                )}
                              </TableCell>
                            </>
                          )}

                          <TableCell>{point.remarks}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </div>

          {/* Map View Section */}
          {surveyData?.points && surveyData.points.length > 0 && (
            <Card className="md:col-span-3">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Profile View</CardTitle>
                <CardDescription>
                  Elevation profile of the survey points
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4">
                <div className="w-full h-64">
                  <LevelingProfileChart
                    surveyPoints={surveyData.points}
                    benchmarkElevation={surveyData.benchmarkElevation}
                    arithmeticCheck={summary.arithmeticCheck}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const SurveyDetail = () => {
  return (
    <DashboardLayout>
      <SurveyDetailContent />
    </DashboardLayout>
  );
};

export default SurveyDetail;
