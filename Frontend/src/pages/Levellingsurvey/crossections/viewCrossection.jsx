import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
import { Download, RefreshCw, LineChart, ChevronLeft } from 'lucide-react';
import { useToast } from '../../../Hooks/use-toast';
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
// Import Recharts components
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

const CrossSectionChart = () => {
  const { surveyId, stationName } = useParams();
  const navigate = useNavigate();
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

  // Set the selected station from URL param if present
  useEffect(() => {
    if (stationName) {
      setSelectedStation(stationName);
    }
  }, [stationName]);

  const fetchSurveyData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getSurveyById(surveyId);
      const data = response.data?.data || response.data;
      console.log('data', data.points);

      if (!data) {
        throw new Error('No survey data found');
      }

      setSurveyData(data);

      // Extract unique stations from survey points
      const uniqueStations = [
        ...new Set(data.points.map((point) => point.stationName)),
      ];
      setStations(uniqueStations);

      // Select the first station by default if none is specified in URL
      if (uniqueStations.length > 0 && !stationName) {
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
    const stationPoints = surveyData.points.filter(
      (point) => point.stationName === selectedStation
    );

    // Group points by type (center, left, right)
    const centerPoints = stationPoints.filter(
      (point) => point.crossSectionType === 'center' || !point.crossSectionType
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
        // Keep an unresolved elevation as null rather than coercing it to
        // 0 — a real RL of 0 and "we couldn't calculate this point" are
        // very different things, and 0 was rendering as a plausible-looking
        // real elevation everywhere (table, chart, CSV export).
        elevation: point.reducedLevel,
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
        elevation: centerPoint.reducedLevel,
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
        elevation: point.reducedLevel,
        pointType: 'right',
        offset: point.offset || 0,
        intermediateSight: point.intermediateSight || null,
        remarks: point.remarks || '',
      });
    });

    // Sort by distance from center (negative to positive)
    chartData.sort((a, b) => a.distance - b.distance);

    setCrossSectionData(chartData);

    // // Update URL if station changed
    // if (stationName !== selectedStation && navigate) {
    //   navigate(`/surveys/${surveyId}/cross-section/${selectedStation}`, {
    //     replace: true,
    //   });
    // }
  }, [selectedStation, surveyData, surveyId, navigate, stationName]);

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
      point.elevation !== null && point.elevation !== undefined
        ? point.elevation.toFixed(3)
        : '',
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

  // Handle station change and update URL
  const handleStationChange = (station) => {
    setSelectedStation(station);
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

  // Calculate min and max values for chart — excluding points whose
  // elevation couldn't be calculated (null), which would otherwise pull
  // both bounds down to 0 and collapse the whole chart's Y-axis.
  const resolvedElevations = crossSectionData
    .map((p) => p.elevation)
    .filter((e) => e !== null && e !== undefined);
  const minElevation = resolvedElevations.length
    ? Math.min(...resolvedElevations) * 0.9995
    : 0;
  const maxElevation = resolvedElevations.length
    ? Math.max(...resolvedElevations) * 1.0005
    : 0;
  const minDistance = crossSectionData.length
    ? Math.min(...crossSectionData.map((p) => p.distance)) * 1.1
    : 0;
  const maxDistance = crossSectionData.length
    ? Math.max(...crossSectionData.map((p) => p.distance)) * 1.1
    : 0;

  return (
    <DashboardLayout>
      <Card className="border border-gray-300 shadow-sm">
        <CardHeader className="bg-gray-50 border-b border-gray-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center mb-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="mr-2 p-0 h-8 w-8"
                  onClick={() => navigate(`/surveys/${surveyId}/cross-section`)}
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <CardTitle className="text-xl font-semibold text-gray-800">
                  Cross-Section Data
                </CardTitle>
              </div>
              <CardDescription className="text-gray-600">
                {surveyData?.projectName} - Station {selectedStation}{' '}
                Cross-Section
              </CardDescription>
            </div>

            <div className="flex items-center space-x-2 mt-4 md:mt-0">
              <Select
                value={selectedStation}
                onValueChange={handleStationChange}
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
              <TabsTrigger value="chart">Chart View</TabsTrigger>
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
                            {point.elevation !== null && point.elevation !== undefined
                              ? point.elevation.toFixed(3)
                              : '—'}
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
                            {resolvedElevations.length
                              ? `${Math.max(...resolvedElevations).toFixed(3)}m`
                              : '—'}
                          </span>
                        </p>
                        <p>
                          <span className="text-gray-500">Lowest Point:</span>{' '}
                          <span className="font-medium">
                            {resolvedElevations.length
                              ? `${Math.min(...resolvedElevations).toFixed(3)}m`
                              : '—'}
                          </span>
                        </p>
                        <p>
                          <span className="text-gray-500">Range:</span>{' '}
                          <span className="font-medium">
                            {resolvedElevations.length
                              ? `${(
                                  Math.max(...resolvedElevations) -
                                  Math.min(...resolvedElevations)
                                ).toFixed(3)}m`
                              : '—'}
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
              {crossSectionData.length > 0 ? (
                <div className="border rounded-md p-4">
                  <div className="mb-4">
                    <h3 className="text-lg font-medium text-gray-800">
                      Cross-Section Profile - Station {selectedStation}
                    </h3>
                    <p className="text-sm text-gray-500">
                      The chart shows elevation changes across the cross-section
                    </p>
                  </div>

                  <div className="w-full h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsLineChart
                        data={crossSectionData}
                        margin={{
                          top: 20,
                          right: 30,
                          left: 20,
                          bottom: 20,
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="distance"
                          label={{
                            value: 'Distance from Centerline (m)',
                            position: 'bottom',
                            offset: 0,
                          }}
                          domain={[minDistance, maxDistance]}
                          type="number"
                          allowDataOverflow
                        />
                        <YAxis
                          dataKey="elevation"
                          label={{
                            value: 'Elevation (m)',
                            angle: -90,
                            position: 'left',
                            offset: -10,
                          }}
                          domain={[minElevation, maxElevation]}
                          allowDataOverflow
                        />
                        <RechartsTooltip
                          formatter={(value, name, props) => {
                            if (name === 'elevation') {
                              return [
                                value !== null && value !== undefined
                                  ? `${value.toFixed(3)} m`
                                  : 'Not calculated',
                                'Elevation',
                              ];
                            }
                            return [value, name];
                          }}
                          labelFormatter={(value) => {
                            if (value === 0) return 'Centerline';
                            return value < 0
                              ? `Left Side: ${Math.abs(value).toFixed(1)}m`
                              : `Right Side: ${value.toFixed(1)}m`;
                          }}
                        />
                        <Legend />
                        <ReferenceLine x={0} stroke="#666" label="Center" />
                        <Line
                          type="monotone"
                          dataKey="elevation"
                          stroke="#ff7300"
                          strokeWidth={2}
                          dot={{
                            stroke: '#ff7300',
                            strokeWidth: 2,
                            r: 4,
                            fill: (entry) => {
                              if (entry.pointType === 'center') return '#fff';
                              if (entry.pointType === 'left') return '#bbdefb';
                              return '#c8e6c9';
                            },
                          }}
                          activeDot={{ r: 8 }}
                          isAnimationActive={true}
                          animationDuration={1000}
                        />
                      </RechartsLineChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex justify-center mt-4">
                    <div className="flex items-center space-x-6">
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-blue-200 rounded-full mr-1"></div>
                        <span className="text-sm">Left Points</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-white border border-gray-400 rounded-full mr-1"></div>
                        <span className="text-sm">Center Point</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-green-200 rounded-full mr-1"></div>
                        <span className="text-sm">Right Points</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500 border rounded-md">
                  <LineChart className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                  <p>No cross-section data available to visualize</p>
                  <p className="text-sm mt-2">
                    Select a station with cross-section data to view the chart
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default CrossSectionChart;
