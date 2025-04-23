import { imports } from '@/utils/imports';

const {
  React,
  useState,
  useEffect,
  useNavigate,
  useParams,
  useToast,
  getSurveyById,
  DashboardLayout,
  LoadingSpinner,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  Label,
  Text,
  Scatter,
} = imports;

const LongitudinalProfileDetail = () => {
  const [surveyData, setSurveyData] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [benchmarkData, setBenchmarkData] = useState([]);
  const [profileData, setProfileData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [minElevation, setMinElevation] = useState(0);
  const [maxElevation, setMaxElevation] = useState(0);
  const [datumElevation, setDatumElevation] = useState(0);
  const [totalDistance, setTotalDistance] = useState(0);
  const [elevationDifference, setElevationDifference] = useState(0);
  const [averageGrade, setAverageGrade] = useState(0);

  const { surveyId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!surveyId) navigate('/level/longitudinal');
  }, [navigate, surveyId]);

  const processChartData = (points) => {
    if (!Array.isArray(points)) return;

    // First calculate cumulative distances (still needed for some calculations)
    let cumulativeDistance = 0;
    const pointsWithDistance = points.map((point, index) => {
      // First point is at distance 0
      if (index === 0) {
        cumulativeDistance = 0;
      }
      // For points with positive intervals, add to cumulative distance
      else if (point.interval && point.interval > 0) {
        cumulativeDistance += point.interval;
      }

      return {
        ...point,
        rawDistance: cumulativeDistance,
        // For x-axis positioning, use a position index (0, 1, 2, etc.)
        // rather than actual distances
        xPosition: index,
      };
    });

    // Convert to final format for display
    const formattedData = pointsWithDistance.map((point, index) => {
      // Make sure change points are properly identified
      const isCP =
        point.isChangePoint ||
        (point.stationName &&
          (point.stationName.startsWith('CP') ||
            point.stationName.startsWith('cp')));

      return {
        pointId: point.pointId,
        stationName: point.stationName,
        interval: point.interval || 0,
        distance: point.interval || 0,
        rawDistance: point.rawDistance, // Keep for reference
        xPosition: index, // Uniform spacing for each point
        elevation: point.reducedLevel,
        remarks: point.remarks || '',
        isBenchmark: point.movementType === 'benchmark',
        isChangePoint: isCP,
      };
    });

    // Separate benchmark data from profile data - exclude change points from profileData
    const bmData = formattedData.filter((point) => point.isBenchmark);
    // Only include regular points (not change points) in the profile line
    const profData = formattedData.filter(
      (point) => !point.isBenchmark && !point.isChangePoint
    );

    // The full chart data still includes all points for reference lines, labels, etc.
    // but only non-change points will be connected with the profile line
    setChartData(formattedData);
    setBenchmarkData(bmData);
    setProfileData(profData);

    // Debug logging
    console.log('All points:', formattedData);
    console.log('Profile points (excludes change points):', profData);
    console.log(
      'Change points:',
      formattedData.filter((p) => p.isChangePoint)
    );
    console.log('Benchmark points:', bmData);

    // Find elevations for calculations
    const elevations = formattedData.map((point) => point.elevation);
    const minElev = Math.min(...elevations);
    const maxElev = Math.max(...elevations);
    const range = maxElev - minElev;

    // Calculate datum by rounding down to nearest 5 or 10
    const roundTo = range > 10 ? 10 : 5;
    const datum = Math.floor(minElev / roundTo) * roundTo;

    // Calculate important survey metrics using rawDistance for correct total distance
    const lastPoint = formattedData[formattedData.length - 1];
    const totalDist = lastPoint.rawDistance;
    const firstElevation = formattedData[0].elevation;
    const lastElevation = lastPoint.elevation;
    const elevDiff = lastElevation - firstElevation;
    const grade = (elevDiff / totalDist) * 100; // in percent

    // Set state for all calculated values
    setDatumElevation(datum);
    setMinElevation(datum);
    setMaxElevation(Math.ceil(maxElev + 2));
    setTotalDistance(totalDist);
    setElevationDifference(elevDiff);
    setAverageGrade(grade);
  };

  const fetchSurveyID = async () => {
    setIsLoading(true);
    try {
      const response = await getSurveyById(surveyId, {});
      console.log('API Response:', response);
      if (response && response.success) {
        setSurveyData(response.data);

        if (
          response.data &&
          response.data.points &&
          response.data.points.length > 0
        ) {
          processChartData(response.data.points);
        }
      }
    } catch (error) {
      toast({
        title: 'Failed to fetch data',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (surveyId) {
      fetchSurveyID();
    }
  }, [surveyId]);

  // Format numbers for display
  const formatElevation = (value) => value.toFixed(3);
  const formatDistance = (value) => value.toFixed(3);
  const formatGrade = (value) => value.toFixed(2);

  // Generate tick values for x-axis based on point indices
  const generateXAxisTicks = () => {
    if (chartData.length === 0) return [];

    // For charts with many points, only show a subset of ticks
    if (chartData.length > 10) {
      return chartData
        .filter(
          (point, index) =>
            index === 0 ||
            index === chartData.length - 1 ||
            point.isBenchmark ||
            point.isChangePoint ||
            index % Math.ceil(chartData.length / 8) === 0
        )
        .map((point) => point.xPosition);
    }

    // For smaller datasets, show all points
    return chartData.map((_, index) => index);
  };

  // Format the station labels for the X-axis
  const formatStationLabel = (value) => {
    // Find the corresponding data point
    const point = chartData.find((p) => p.xPosition === value);
    return point ? point.stationName : '';
  };

  return (
    <DashboardLayout>
      <div className="p-4 space-y-6">
        {isLoading ? (
          <LoadingSpinner />
        ) : (
          <>
            {/* Survey Metadata Card */}
            {surveyData && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-2xl text-center">
                    Longitudinal Profile (Station-Based)
                  </CardTitle>
                  <CardDescription className="text-center">
                    {surveyData.projectName}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-4">
                    <div className="bg-gray-50 p-3 rounded-md border">
                      <div className="font-medium mb-1">Datum Information</div>
                      <div className="grid grid-cols-2 gap-1">
                        <div className="text-gray-600">Datum Elevation:</div>
                        <div className="font-mono">
                          {formatElevation(datumElevation)} m
                        </div>
                        <div className="text-gray-600">Minimum Elevation:</div>
                        <div className="font-mono">
                          {chartData.length > 0
                            ? formatElevation(
                                Math.min(...chartData.map((p) => p.elevation))
                              )
                            : '0.000'}{' '}
                          m
                        </div>
                        <div className="text-gray-600">Maximum Elevation:</div>
                        <div className="font-mono">
                          {chartData.length > 0
                            ? formatElevation(
                                Math.max(...chartData.map((p) => p.elevation))
                              )
                            : '0.000'}{' '}
                          m
                        </div>
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-md border">
                      <div className="font-medium mb-1">
                        Distance Information
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        <div className="text-gray-600">Total Distance:</div>
                        <div className="font-mono">
                          {formatDistance(totalDistance)} m
                        </div>
                        <div className="text-gray-600">Number of Points:</div>
                        <div className="font-mono">{chartData.length}</div>
                        <div className="text-gray-600">Benchmarks:</div>
                        <div className="font-mono">{benchmarkData.length}</div>
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-md border">
                      <div className="font-medium mb-1">Elevation Analysis</div>
                      <div className="grid grid-cols-2 gap-1">
                        <div className="text-gray-600">
                          Elevation Difference:
                        </div>
                        <div className="font-mono">
                          {formatElevation(elevationDifference)} m
                        </div>
                        <div className="text-gray-600">Average Grade:</div>
                        <div className="font-mono">
                          {formatGrade(averageGrade)}%
                        </div>
                        <div className="text-gray-600">Survey Date:</div>
                        <div className="font-mono">
                          {surveyData.surveyDate
                            ? new Date(
                                surveyData.surveyDate
                              ).toLocaleDateString()
                            : 'Unknown'}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Profile Chart */}
            <Card>
              <CardContent className="pt-6">
                {chartData.length > 0 ? (
                  <div className="w-full h-[650px]  rounded-md bg-white ">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={chartData}
                        margin={{
                          top: 50,
                          right: 50,
                          left: 60,
                          bottom: 100,
                        }}
                      >
                        {/* Light gray background grid - horizontal only */}
                        <CartesianGrid
                          vertical={false}
                          horizontal={true}
                          stroke="#e5e5e5"
                          strokeWidth={0.4}
                        />

                        {/* No custom vertical lines here - we'll handle them differently */}

                        {/* X Axis with custom ticks to avoid overlapping */}
                        <XAxis
                          dataKey="xPosition"
                          axisLine={{ stroke: '#333', strokeWidth: 1 }}
                          tick={{
                            fontSize: 13,
                            fontWeight: 500,
                            textAnchor: 'middle',
                            fill: '#000',
                            dy: 5,
                          }}
                          tickLine={{ stroke: '#333' }}
                          domain={[0, chartData.length - 1]}
                          type="number"
                          ticks={generateXAxisTicks()}
                          tickFormatter={formatStationLabel}
                          allowDecimals={false}
                          height={60}
                          label={{
                            value: 'STATIONS',
                            position: 'insideBottom',
                            offset: 0,
                            dy: 40,
                            fontSize: 14,
                            fontWeight: 'bold',
                          }}
                        />

                        {/* Y Axis */}
                        <YAxis
                          domain={[minElevation, maxElevation]}
                          axisLine={{ stroke: '#333', strokeWidth: 1 }}
                          tick={{
                            fontSize: 12,
                            fontWeight: 500,
                            fill: '#000',
                          }}
                          tickLine={{ stroke: '#333' }}
                          label={{
                            value: 'ELEVATIONS (m)',
                            angle: -90,
                            position: 'insideLeft',
                            offset: -45,
                            fontStyle: 'italic',
                            style: {
                              textAnchor: 'middle',
                              fontSize: 14,
                              fontWeight: 'bold',
                            },
                          }}
                        />

                        {/* Numbered points at top - filter to avoid clutter */}
                        {chartData
                          .filter((point, index, arr) => {
                            // For small datasets, show all numbers
                            if (arr.length <= 8) return true;

                            // For large datasets, be more selective
                            // Always show first and last point
                            if (index === 0) return true;
                            if (index === arr.length - 1) return true;

                            // Show benchmarks and change points
                            if (point.isBenchmark || point.isChangePoint)
                              return true;

                            // Show some regular points but not all
                            if (index % Math.ceil(arr.length / 7) === 0)
                              return true;

                            return false;
                          })
                          .map((point, index, filteredArr) => (
                            <ReferenceLine
                              key={`pt-${point.pointId}`}
                              x={point.xPosition}
                              label={{
                                value:
                                  chartData.findIndex(
                                    (p) => p.pointId === point.pointId
                                  ) + 1,
                                position: 'top',
                                fill: '#333',
                                fontSize: 12,
                                fontWeight: 'bold',
                                dy: -25,
                              }}
                              stroke="transparent"
                            />
                          ))}

                        {/* Station IDs at very top for benchmarks */}
                        {benchmarkData.map((point, index) => (
                          <ReferenceLine
                            key={`bm-label-${point.pointId}`}
                            x={point.xPosition}
                            label={{
                              value: `BM ${index + 1}`,
                              position: 'top',
                              fill: '#00529B',
                              fontSize: 10,
                              dy: -10,
                            }}
                            stroke="transparent"
                          />
                        ))}

                        {/* Elevation values below chart - filter to avoid overlaps */}
                        {chartData
                          .filter((point, index, arr) => {
                            // Similar filtering as with distance labels
                            if (arr.length <= 5) return true;
                            if (index === 0) return true;
                            if (index === arr.length - 1) return true;
                            // Use different modulo to stagger the labels
                            if (index % Math.ceil(arr.length / 6) === 0)
                              return true;
                            return false;
                          })
                          .map((point) => (
                            <ReferenceLine
                              key={`elev-${point.pointId}`}
                              x={point.xPosition}
                              label={{
                                value: point.elevation.toFixed(3),
                                position: 'bottom',
                                fill: '#555',
                                fontSize: 10,
                                dy: 25,
                              }}
                              stroke="transparent"
                            />
                          ))}

                        {/* Distance values at bottom - with better formatting */}
                        {chartData.map((point) => {
                          // Only show non-zero intervals
                          if (point.interval <= 0) return null;

                          return (
                            <ReferenceLine
                              key={`dist-${point.pointId}`}
                              x={point.xPosition}
                              label={{
                                value: `${point.interval}m`,
                                position: 'bottom',
                                fill: '#000',
                                fontSize: 12,
                                fontWeight: 500,
                                dy: 40,
                              }}
                              stroke="transparent"
                            />
                          );
                        })}

                        {/* Add labels for cumulative distances below */}
                        {chartData
                          .filter((point, index, arr) => {
                            // Only show for first, last and a few key points
                            if (index === 0) return true;
                            if (index === arr.length - 1) return true;
                            if (
                              arr.length > 6 &&
                              index % Math.ceil(arr.length / 5) === 0
                            )
                              return true;
                            return false;
                          })
                          .map((point) => (
                            <ReferenceLine
                              key={`cum-${point.pointId}`}
                              x={point.xPosition}
                              label={{
                                value: `Total: ${point.rawDistance}m`,
                                position: 'bottom',
                                fill: '#333',
                                fontSize: 11,
                                fontWeight: 400,
                                dy: 60,
                              }}
                              stroke="transparent"
                            />
                          ))}

                        {/* Ground profile line with STRAIGHT segments */}
                        <Line
                          type="linear"
                          dataKey="elevation"
                          data={profileData}
                          stroke="#333"
                          strokeWidth={2}
                          dot={{
                            r: 4,
                            fill: '#333',
                            strokeWidth: 1,
                          }}
                          activeDot={{
                            r: 6,
                            stroke: '#333',
                            strokeWidth: 1,
                            fill: '#fff',
                          }}
                          name="Ground Profile"
                          connectNulls={false}
                          isAnimationActive={false}
                          label={{
                            position: 'top',
                            value: (data) => data.elevation.toFixed(3),
                            fontSize: 10,
                            fill: '#444',
                            offset: 10,
                          }}
                        />

                        {/* Add dashed vertical lines from minimum elevation to each point as custom shape */}
                        {profileData.map((point) => (
                          <Line
                            key={`vline-${point.pointId}`}
                            data={[
                              {
                                xPosition: point.xPosition,
                                elevation: minElevation,
                              },
                              {
                                xPosition: point.xPosition,
                                elevation: point.elevation,
                              },
                            ]}
                            dataKey="elevation"
                            xAxisId={0}
                            yAxisId={0}
                            dot={false}
                            activeDot={false}
                            label={false}
                            type="linear"
                            stroke="#d0d0d0"
                            strokeDasharray="3 3"
                            strokeWidth={0.7}
                            isAnimationActive={false}
                            connectNulls={true}
                          />
                        ))}

                        {/* Benchmark points shown as dots */}
                        {benchmarkData.length > 0 && (
                          <Scatter
                            data={benchmarkData}
                            fill="#00529B"
                            dataKey="elevation"
                            shape="circle"
                            name="Benchmark"
                          />
                        )}

                        {/* Change points shown as orange dots */}
                        {chartData.filter((point) => point.isChangePoint)
                          .length > 0 && (
                          <Scatter
                            data={chartData.filter(
                              (point) => point.isChangePoint
                            )}
                            fill="#FF6B00"
                            dataKey="elevation"
                            shape="diamond"
                            name="Change Point"
                          />
                        )}

                        {/* Tooltip content */}
                        <Tooltip
                          formatter={(value, name) => {
                            if (name === 'elevation') {
                              return [`${value.toFixed(3)} m`, 'Elevation'];
                            }
                            return [value, name];
                          }}
                          labelFormatter={(xPosition) => {
                            // Find the corresponding data point
                            const point = chartData.find(
                              (p) => p.xPosition === xPosition
                            );
                            if (!point) return '';

                            return `Station: ${
                              point.stationName
                            }\nInterval: ${point.interval.toFixed(
                              3
                            )} m\nCumulative: ${point.rawDistance.toFixed(
                              3
                            )} m`;
                          }}
                          contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #ccc',
                            fontSize: '12px',
                            padding: '8px',
                            whiteSpace: 'pre-line',
                          }}
                        />
                      </LineChart>
                    </ResponsiveContainer>

                    {/* Traditional style caption below */}
                    <div className="text-center text-sm -mt-11">
                      <span className="italic font-medium">
                        Station-Based Longitudinal Profile -{' '}
                        {surveyData?.projectName}
                      </span>
                      <div className="text-xs text-gray-600 mt-1">
                        DATUM: {formatElevation(datumElevation)} m
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-8 text-gray-500">
                    No points data available for profile generation
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Survey Points Table */}
            {chartData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Survey Points Data</CardTitle>
                  <CardDescription>
                    Detailed information for each survey point
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-gray-50">
                          <th className="py-2 px-4 text-left">Point</th>
                          <th className="py-2 px-4 text-left">Station</th>
                          <th className="py-2 px-4 text-right">Interval (m)</th>
                          <th className="py-2 px-4 text-right">
                            Cumulative (m)
                          </th>
                          <th className="py-2 px-4 text-right">
                            Elevation (m)
                          </th>
                          <th className="py-2 px-4 text-right">
                            Height Above Datum (m)
                          </th>
                          <th className="py-2 px-4 text-left">Type</th>
                          <th className="py-2 px-4 text-left">Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {chartData.map((point, index) => (
                          <tr
                            key={point.pointId}
                            className="border-b hover:bg-gray-50"
                          >
                            <td className="py-2 px-4">{index + 1}</td>
                            <td className="py-2 px-4">{point.stationName}</td>
                            <td className="py-2 px-4 text-right font-mono">
                              {formatDistance(point.interval)}
                            </td>
                            <td className="py-2 px-4 text-right font-mono">
                              {formatDistance(point.rawDistance)}
                            </td>
                            <td className="py-2 px-4 text-right font-mono">
                              {formatElevation(point.elevation)}
                            </td>
                            <td className="py-2 px-4 text-right font-mono">
                              {formatElevation(
                                point.elevation - datumElevation
                              )}
                            </td>
                            <td className="py-2 px-4">
                              {point.isBenchmark ? (
                                <span className="text-blue-700 font-medium">
                                  Benchmark
                                </span>
                              ) : point.isChangePoint ? (
                                <span className="text-orange-700 font-medium">
                                  Change Point
                                </span>
                              ) : (
                                'Regular Point'
                              )}
                            </td>
                            <td className="py-2 px-4">{point.remarks}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default LongitudinalProfileDetail;
