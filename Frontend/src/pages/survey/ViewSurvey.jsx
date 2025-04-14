import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useToast } from '@/Hooks/use-toast';
import { format } from 'date-fns';
import { getSurveyById } from '@/services/surveyService';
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
} from 'lucide-react';

const ViewSurveyContent = () => {
  const { surveyId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Use React Query for data fetching
  const {
    data: survey,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['survey', surveyId],
    queryFn: async () => {
      try {
        // Try to get the actual survey
        const response = await getSurveyById(surveyId);
        return response.data?.data || response.data;
      } catch (e) {
        console.log('Using test service as fallback');
        // Use the test service as fallback for development
        const response = await getSurveyByIdTest(surveyId);
        return response.data || response;
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    onError: (error) => {
      console.error('Error fetching survey:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to load survey',
        variant: 'destructive',
      });
    },
  });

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
  const summary = {
    totalDistance: surveyData.totalDistance || 0,
    totalPoints: surveyData.surveyPoints?.length || 0,
    totalRise: surveyData.calculations?.rise || 0,
    totalFall: surveyData.calculations?.fall || 0,
    closingError: surveyData.closingError || 0,
    allowableError: surveyData.calculations?.allowableError || 0,
    isWithinTolerance: surveyData.calculations?.isWithinTolerance || false,
    isLoop: false, // Default value if not available
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/level')}
            className="border-gray-300"
          >
            <ArrowLeft size={16} className="mr-2" /> Back
          </Button>
          <h1 className="text-lg sm:text-2xl font-semibold text-gray-800 truncate">
            {surveyData.projectName}
          </h1>
        </div>
        <div className="flex gap-2 w-full sm:w-auto justify-end">
          <Button variant="outline" className="border-gray-300 hidden sm:flex">
            <Printer size={16} className="mr-2" /> Print
          </Button>
          <Button variant="outline" className="border-gray-300 hidden sm:flex">
            <Download size={16} className="mr-2" /> Export
          </Button>
          <Button
            className="bg-yellow-500 hover:bg-yellow-600 text-white border border-yellow-600 w-full sm:w-auto"
            onClick={() => navigate(`/level/edit/${surveyData._id}`)}
          >
            <Edit size={16} className="mr-2" /> Edit
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div className="flex items-center gap-2">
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
            <Badge
              className={`px-3 py-1 ${
                summary.isWithinTolerance
                  ? 'bg-green-100 text-green-800 border-green-300'
                  : 'bg-red-100 text-red-800 border-red-300'
              }`}
            >
              {summary.isWithinTolerance
                ? 'Within Tolerance'
                : 'Outside Tolerance'}
            </Badge>
          </div>
          <CardDescription className="text-gray-600 mt-1">
            ID: {surveyData.surveyId} •{' '}
            {surveyData.surveyDate &&
            !isNaN(new Date(surveyData.surveyDate).getTime())
              ? format(new Date(surveyData.surveyDate), 'PPP')
              : 'No date available'}
          </CardDescription>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-8">
          {/* Survey metadata */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-4">
              <h3 className="text-base font-medium text-gray-800 mb-2 bg-gray-50 p-2 border-l-4 border-yellow-400 rounded-md">
                Project Information
              </h3>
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
            </div>

            <div className="space-y-4">
              <h3 className="text-base font-medium text-gray-800 mb-2 bg-gray-50 p-2 border-l-4 border-yellow-400 rounded-md">
                Survey Setup
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Benchmark Elevation:</span>
                  <span className="font-medium">
                    {surveyData.startBenchMark.toFixed(3)} m
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Distance:</span>
                  <span className="font-medium">{summary.totalDistance} m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Points:</span>
                  <span className="font-medium">{summary.totalPoints}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Survey Type:</span>
                  <span className="font-medium">
                    {summary.isLoop ? 'Loop' : 'Traverse'}
                  </span>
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
                    {summary.totalRise.toFixed(3)} m
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Fall:</span>
                  <span className="font-medium text-red-600">
                    <ChevronDown size={16} className="inline mr-1" />
                    {summary.totalFall.toFixed(3)} m
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Closing Error:</span>
                  <span
                    className={`font-medium ${
                      summary.isWithinTolerance
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}
                  >
                    {summary.closingError.toFixed(3)} m
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Allowable Error:</span>
                  <span className="font-medium">
                    {summary.allowableError.toFixed(3)} m
                  </span>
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
              {/* Desktop table */}
              <div className="hidden md:block">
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
                        FS (m)
                      </TableHead>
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
                      <TableHead className="font-medium text-gray-700">
                        Remarks
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {surveyData.surveyPoints.map((point, index) => (
                      <TableRow
                        key={point._id}
                        className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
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
                          {point.foreSight !== null
                            ? point.foreSight.toFixed(3)
                            : '-'}
                        </TableCell>
                        <TableCell className="border-r border-gray-300 font-medium">
                          {point.reducedLevel.toFixed(3)}
                        </TableCell>
                        <TableCell className="border-r border-gray-300 text-green-600">
                          {point.rise !== null ? point.rise.toFixed(3) : '-'}
                        </TableCell>
                        <TableCell className="border-r border-gray-300 text-red-600">
                          {point.fall !== null ? point.fall.toFixed(3) : '-'}
                        </TableCell>
                        <TableCell className="border-r border-gray-300">
                          {point.interval}
                        </TableCell>
                        <TableCell>{point.remarks}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile card view for survey points */}
              <div className="md:hidden space-y-4 p-4">
                {surveyData.surveyPoints.map((point, index) => (
                  <div
                    key={point._id}
                    className={`p-4 rounded-lg border border-gray-200 ${
                      index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-medium">
                          {point.pointId}
                        </span>
                        <span className="font-medium">{point.stationName}</span>
                      </div>
                      <span className="text-xs text-gray-500">
                        {point.remarks}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-3">
                      <div>
                        <div className="text-xs text-gray-500">BS (m)</div>
                        <div className="font-medium">
                          {point.backSight !== null
                            ? point.backSight.toFixed(3)
                            : '-'}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">FS (m)</div>
                        <div className="font-medium">
                          {point.foreSight !== null
                            ? point.foreSight.toFixed(3)
                            : '-'}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">RL (m)</div>
                        <div className="font-medium">
                          {point.reducedLevel.toFixed(3)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">
                          Distance (m)
                        </div>
                        <div className="font-medium">{point.interval}</div>
                      </div>
                    </div>

                    <div className="flex justify-between mt-3">
                      {point.rise !== null && (
                        <div className="text-green-600 flex items-center">
                          <ChevronUp size={14} className="mr-1" />
                          Rise: {point.rise.toFixed(3)} m
                        </div>
                      )}
                      {point.fall !== null && (
                        <div className="text-red-600 flex items-center">
                          <ChevronDown size={14} className="mr-1" />
                          Fall: {point.fall.toFixed(3)} m
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {!summary.isWithinTolerance && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 flex items-start gap-3">
              <AlertTriangle
                size={20}
                className="text-red-600 flex-shrink-0 mt-0.5"
              />
              <div>
                <h4 className="text-red-700 font-medium">
                  Survey Outside Tolerance
                </h4>
                <p className="text-red-600 text-sm mt-1">
                  This survey's closing error ({summary.closingError.toFixed(3)}
                  m) exceeds the allowable tolerance (
                  {summary.allowableError.toFixed(3)}m). Consider rechecking
                  your measurements or adjusting the survey data.
                </p>
              </div>
            </div>
          )}

          {summary.isWithinTolerance && (
            <div className="bg-green-50 border border-green-200 rounded-md p-4 flex items-start gap-3">
              <CheckCircle
                size={20}
                className="text-green-600 flex-shrink-0 mt-0.5"
              />
              <div>
                <h4 className="text-green-700 font-medium">
                  Survey Within Tolerance
                </h4>
                <p className="text-green-600 text-sm mt-1">
                  This survey's closing error ({summary.closingError.toFixed(3)}
                  m) is within the allowable tolerance (
                  {summary.allowableError.toFixed(3)}m).
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const ViewSurvey = () => {
  return (
    <DashboardLayout>
      <ViewSurveyContent />
    </DashboardLayout>
  );
};

export default ViewSurvey;
