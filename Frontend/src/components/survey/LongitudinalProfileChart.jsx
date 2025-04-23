import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Label,
} from 'recharts';

const LongitudinalProfileChart = ({
  surveyPoints,
  benchmarkElevation,
  title = 'Longitudinal Profile',
  showGrid = true,
  lineColor = '#0284c7',
  gridColor = '#e2e8f0',
  minElevationMargin = 1, // Margin below min elevation in meters
  maxElevationMargin = 1, // Margin above max elevation in meters
}) => {
  // Format points data for the chart - calculate cumulative distance
  const chartData = useMemo(() => {
    if (!surveyPoints || surveyPoints.length === 0) return [];

    let cumulativeDistance = 0;
    const formattedData = surveyPoints.map((point, index) => {
      // Add the interval (distance) to the cumulative total
      if (index > 0 && point.interval) {
        cumulativeDistance += point.interval;
      }

      return {
        pointId: point.pointId,
        stationName: point.stationName,
        distance: cumulativeDistance,
        elevation: point.reducedLevel || benchmarkElevation,
        remarks: point.remarks || '',
        isBenchmark: index === 0 || point.movementType === 'benchmark',
      };
    });

    return formattedData;
  }, [surveyPoints, benchmarkElevation]);

  // Calculate min and max elevations for Y-axis
  const { minElevation, maxElevation } = useMemo(() => {
    if (!chartData || chartData.length === 0) {
      return { minElevation: 0, maxElevation: 10 };
    }

    const elevations = chartData.map((point) => point.elevation);
    return {
      minElevation: Math.floor(Math.min(...elevations) - minElevationMargin),
      maxElevation: Math.ceil(Math.max(...elevations) + maxElevationMargin),
    };
  }, [chartData, minElevationMargin, maxElevationMargin]);

  // Format tooltip content
  const renderTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-2 border border-gray-200 shadow-md rounded-md text-xs">
          <p className="font-bold">{data.stationName}</p>
          <p className="text-gray-700">
            <span className="font-semibold">Distance:</span> {data.distance}m
          </p>
          <p className="text-gray-700">
            <span className="font-semibold">Elevation:</span>{' '}
            {data.elevation.toFixed(3)}m
          </p>
          {data.remarks && (
            <p className="text-gray-700">
              <span className="font-semibold">Remarks:</span> {data.remarks}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  if (!chartData || chartData.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <p className="text-gray-400">No data available for profile</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full">
      <h3 className="text-sm font-medium mb-2">{title}</h3>
      <ResponsiveContainer width="100%" height="90%">
        <LineChart
          data={chartData}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          {showGrid && (
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          )}
          <XAxis
            dataKey="distance"
            label={{
              value: 'Distance (m)',
              position: 'insideBottomRight',
              offset: -5,
            }}
            tickFormatter={(value) => `${value}m`}
          />
          <YAxis
            domain={[minElevation, maxElevation]}
            label={{
              value: 'Elevation (m)',
              angle: -90,
              position: 'insideLeft',
            }}
            tickFormatter={(value) => `${value}m`}
          />
          <Tooltip content={renderTooltip} />
          <Line
            type="monotone"
            dataKey="elevation"
            stroke={lineColor}
            strokeWidth={2}
            activeDot={{ r: 6, stroke: 'white', strokeWidth: 2 }}
            dot={(props) => {
              const { cx, cy, payload } = props;
              return payload.isBenchmark ? (
                <svg
                  x={cx - 6}
                  y={cy - 6}
                  width={12}
                  height={12}
                  fill={lineColor}
                >
                  <circle cx="6" cy="6" r="6" />
                </svg>
              ) : (
                <svg
                  x={cx - 4}
                  y={cy - 4}
                  width={8}
                  height={8}
                  fill={lineColor}
                >
                  <circle cx="4" cy="4" r="4" />
                </svg>
              );
            }}
          />

          {/* Reference lines for benchmarks */}
          {chartData
            .filter((point) => point.isBenchmark)
            .map((point) => (
              <ReferenceLine
                key={point.pointId}
                x={point.distance}
                stroke="#475569"
                strokeDasharray="3 3"
              >
                <Label
                  value={`BM ${point.pointId}`}
                  position="insideTopRight"
                  className="text-xs"
                />
              </ReferenceLine>
            ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default LongitudinalProfileChart;
