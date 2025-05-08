import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Download, RefreshCw, LineChart } from 'lucide-react';
import { useToast } from '../../Hooks/use-toast';
import { getSurveyById } from '@/services/surveyService';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const CrossSectionChart = () => {
  const { surveyId } = useParams();
  const { toast } = useToast();

  const [surveyData, setSurveyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState('');
  const [crossSectionData, setCrossSectionData] = useState([]);
  const [activeTab, setActiveTab] = useState('table');

  useEffect(() => {
    fetchSurveyData();
  }, [surveyId]);

  const fetchSurveyData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getSurveyById(surveyId);
      const data = response.data?.data || response.data;

      if (!data) {
        throw new Error('No survey data found');
      }

      setSurveyData(data);

      // Extract unique stations from survey points
      const uniqueStations = [
        ...new Set(data.surveyPoints.map((point) => point.stationName)),
      ];
      setStations(uniqueStations);

      // Select the first station by default
      if (uniqueStations.length > 0) {
        setSelectedStation(uniqueStations[0]);
      }
    } catch (err) {
      console.error('Error fetching survey data:', err);
      setError(err.message || 'Failed to load survey data');
      toast({
        title: 'Error',
        description: err.message || 'Failed to load survey data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Process cross-section data when station selection changes
  useEffect(() => {
    if (!surveyData || !selectedStation) return;

    // Filter points for the selected station
    const stationPoints = surveyData.surveyPoints.filter(
      (point) => point.stationName === selectedStation
    );

    // Group points by type (center, left, right)
    const centerPoints = stationPoints.filter(
      (point) =>
        point.crossSectionType === 'center' ||
        !point.crossSectionType ||
        point.crossSectionType === ''
    );
    const leftPoints = stationPoints
      .filter((point) => point.crossSectionType === 'left')
      .sort((a, b) => (b.offset || 0) - (a.offset || 0)); // Sort by offset descending

    const rightPoints = stationPoints
      .filter((point) => point.crossSectionType === 'right')
      .sort((a, b) => (a.offset || 0) - (b.offset || 0)); // Sort by offset ascending

    // Get the centerline elevation for reference
    const centerElevation =
      centerPoints.length > 0 && centerPoints[0].reducedLevel
        ? centerPoints[0].reducedLevel
        : null;

    // Create data points for the chart with proper offset positions
    const chartData = [];

    // Add left points with negative X positions (distance from centerline)
    leftPoints.forEach((point) => {
      chartData.push({
        id: point.pointId,
        distance: -1 * (point.offset || 0), // Negative for left side
        elevation: point.reducedLevel || 0,
        pointType: 'left',
        offset: point.offset || 0,
        intermediateSight: point.intermediateSight || null,
        remarks: point.remarks || '',
      });
    });

    // Add center point at 0
    if (centerPoints.length > 0) {
      const centerPoint = centerPoints[0];
      chartData.push({
        id: centerPoint.pointId,
        distance: 0,
        elevation: centerPoint.reducedLevel || 0,
        pointType: 'center',
        offset: 0,
        intermediateSight: centerPoint.intermediateSight || null,
        remarks: centerPoint.remarks || 'Centerline',
      });
    }

    // Add right points with positive X positions
    rightPoints.forEach((point) => {
      chartData.push({
        id: point.pointId,
        distance: point.offset || 0, // Positive for right side
        elevation: point.reducedLevel || 0,
        pointType: 'right',
        offset: point.offset || 0,
        intermediateSight: point.intermediateSight || null,
        remarks: point.remarks || '',
      });
    });

    // Sort by distance from center (negative to positive)
    chartData.sort((a, b) => a.distance - b.distance);

    setCrossSectionData(chartData);
  }, [selectedStation, surveyData]);

  // Export table data to CSV
  const exportToCsv = () => {
    if (!crossSectionData.length) return;

    // Create CSV header
    const headers = [
      'Point ID',
      'Position',
      'Offset (m)',
      'Elevation (m)',
      'IS Reading',
      'Remarks',
    ];

    // Create CSV rows
    const rows = crossSectionData.map((point) => [
      point.id,
      point.distance === 0 ? 'Center' : point.distance < 0 ? `Left` : `Right`,
      Math.abs(point.distance),
      point.elevation.toFixed(3),
      point.intermediateSight !== null
        ? point.intermediateSight.toFixed(3)
        : '',
      point.remarks,
    ]);

    // Combine header and rows
    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.join(',')),
    ].join('\n');

    // Create and trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `cross-section-station-${selectedStation}.csv`
    );
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-red-600">
              <p className="text-lg">{error}</p>
              <Button
                onClick={fetchSurveyData}
                className="mt-4"
                variant="outline"
              >
                <RefreshCw className="mr-2 h-4 w-4" /> Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Card className="border border-gray-300 shadow-sm">
        <CardHeader className="bg-gray-50 border-b border-gray-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-xl font-semibold text-gray-800">
                Cross-Section Data
              </CardTitle>
              <CardDescription className="text-gray-600">
                {surveyData?.projectName} - Station Cross-Sections
              </CardDescription>
            </div>

            <div className="flex items-center space-x-2 mt-4 md:mt-0">
              <Select
                value={selectedStation}
                onValueChange={setSelectedStation}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Select Station" />
                </SelectTrigger>
                <SelectContent>
                  {stations.map((station) => (
                    <SelectItem key={station} value={station}>
                      Station {station}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                onClick={exportToCsv}
                disabled={!crossSectionData.length}
              >
                <Download className="h-4 w-4 mr-2" /> Export CSV
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          <Tabs
            defaultValue="table"
            value={activeTab}
            onValueChange={setActiveTab}
          >
            <TabsList className="mb-4">
              <TabsTrigger value="table">Table View</TabsTrigger>
              <TabsTrigger value="chart" disabled>
                Chart View (Coming Soon)
              </TabsTrigger>
            </TabsList>

            <TabsContent value="table">
              {crossSectionData.length > 0 ? (
                <div className="overflow-x-auto border rounded-md">
                  <Table>
                    <TableHeader className="bg-gray-100">
                      <TableRow>
                        <TableHead className="w-[10%] font-semibold text-sm text-gray-700 p-2">
                          Point ID
                        </TableHead>
                        <TableHead className="w-[15%] font-semibold text-sm text-gray-700 p-2">
                          Position
                        </TableHead>
                        <TableHead className="w-[15%] font-semibold text-sm text-gray-700 p-2">
                          Offset (m)
                        </TableHead>
                        <TableHead className="w-[15%] font-semibold text-sm text-gray-700 p-2">
                          IS Reading (m)
                        </TableHead>
                        <TableHead className="w-[15%] font-semibold text-sm text-gray-700 p-2">
                          Elevation (m)
                        </TableHead>
                        <TableHead className="w-[30%] font-semibold text-sm text-gray-700 p-2">
                          Remarks
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {crossSectionData.map((point) => (
                        <TableRow
                          key={point.id}
                          className={
                            point.pointType === 'center'
                              ? 'bg-white'
                              : point.pointType === 'left'
                              ? 'bg-blue-50'
                              : 'bg-green-50'
                          }
                        >
                          <TableCell className="p-2 border-t border-gray-200 text-sm">
                            {point.id}
                          </TableCell>
                          <TableCell className="p-2 border-t border-gray-200 text-sm">
                            <Badge
                              className={
                                point.pointType === 'center'
                                  ? 'bg-gray-200 text-gray-700'
                                  : point.pointType === 'left'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-green-100 text-green-700'
                              }
                            >
                              {point.distance === 0
                                ? 'Center'
                                : point.distance < 0
                                ? 'Left'
                                : 'Right'}
                            </Badge>
                          </TableCell>
                          <TableCell className="p-2 border-t border-gray-200 text-sm">
                            {Math.abs(point.distance).toFixed(1)}
                          </TableCell>
                          <TableCell className="p-2 border-t border-gray-200 text-sm">
                            {point.intermediateSight !== null
                              ? point.intermediateSight.toFixed(3)
                              : '-'}
                          </TableCell>
                          <TableCell className="p-2 border-t border-gray-200 text-sm font-medium">
                            {point.elevation.toFixed(3)}
                          </TableCell>
                          <TableCell className="p-2 border-t border-gray-200 text-sm">
                            {point.remarks}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500 border rounded-md">
                  {selectedStation
                    ? 'No cross-section data available for this station'
                    : 'Please select a station to view cross-section data'}
                </div>
              )}

              {/* Summary information */}
              {crossSectionData.length > 0 && (
                <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <h3 className="text-sm font-medium mb-2">
                        Cross-Section Summary
                      </h3>
                      <div className="space-y-1 text-sm">
                        <p>
                          <span className="text-gray-500">Station:</span>{' '}
                          <span className="font-medium">{selectedStation}</span>
                        </p>
                        <p>
                          <span className="text-gray-500">Points:</span>{' '}
                          <span className="font-medium">
                            {crossSectionData.length}
                          </span>
                        </p>
                        <p>
                          <span className="text-gray-500">Width:</span>{' '}
                          <span className="font-medium">
                            {Math.abs(
                              Math.min(
                                ...crossSectionData.map((p) => p.distance)
                              )
                            ) +
                              Math.max(
                                ...crossSectionData.map((p) => p.distance)
                              )}
                            m
                          </span>
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <h3 className="text-sm font-medium mb-2">
                        Elevation Data
                      </h3>
                      <div className="space-y-1 text-sm">
                        <p>
                          <span className="text-gray-500">Highest Point:</span>{' '}
                          <span className="font-medium">
                            {Math.max(
                              ...crossSectionData.map((p) => p.elevation)
                            ).toFixed(3)}
                            m
                          </span>
                        </p>
                        <p>
                          <span className="text-gray-500">Lowest Point:</span>{' '}
                          <span className="font-medium">
                            {Math.min(
                              ...crossSectionData.map((p) => p.elevation)
                            ).toFixed(3)}
                            m
                          </span>
                        </p>
                        <p>
                          <span className="text-gray-500">Range:</span>{' '}
                          <span className="font-medium">
                            {(
                              Math.max(
                                ...crossSectionData.map((p) => p.elevation)
                              ) -
                              Math.min(
                                ...crossSectionData.map((p) => p.elevation)
                              )
                            ).toFixed(3)}
                            m
                          </span>
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <h3 className="text-sm font-medium mb-2">
                        Point Distribution
                      </h3>
                      <div className="space-y-1 text-sm">
                        <p>
                          <span className="text-gray-500">Center:</span>{' '}
                          <span className="font-medium">
                            {
                              crossSectionData.filter(
                                (p) => p.pointType === 'center'
                              ).length
                            }
                          </span>
                        </p>
                        <p>
                          <span className="text-gray-500">Left Side:</span>{' '}
                          <span className="font-medium">
                            {
                              crossSectionData.filter(
                                (p) => p.pointType === 'left'
                              ).length
                            }
                          </span>
                        </p>
                        <p>
                          <span className="text-gray-500">Right Side:</span>{' '}
                          <span className="font-medium">
                            {
                              crossSectionData.filter(
                                (p) => p.pointType === 'right'
                              ).length
                            }
                          </span>
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            <TabsContent value="chart">
              <div className="p-8 text-center text-gray-500 border rounded-md">
                <LineChart className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                <p>Cross-section visualization is coming soon</p>
                <p className="text-sm mt-2">
                  The chart view will display a graphical representation of the
                  cross-section profile
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default CrossSectionChart;
