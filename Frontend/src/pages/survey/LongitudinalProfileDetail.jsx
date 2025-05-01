import { imports } from '@/utils/imports';
import { useRef } from 'react';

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
  Button,
  Switch,
  Input,
  Slider,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  HexColorPicker,
  toast,
} = imports;

// Simple icon components
const Settings = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="3"></circle>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
  </svg>
);

const Save = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
    <polyline points="17 21 17 13 7 13 7 21"></polyline>
    <polyline points="7 3 7 8 15 8"></polyline>
  </svg>
);

const Download = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="7 10 12 15 17 10"></polyline>
    <line x1="12" y1="15" x2="12" y2="3"></line>
  </svg>
);

/**
 * LongitudinalProfileDetail Component
 *
 * Displays a detailed view of a longitudinal survey profile, including:
 * - A visual chart representation of the profile with elevation data
 * - Information about the survey (datum, distances, elevations)
 * - Interactive customization options for the chart
 * - A data table showing all survey points
 *
 * The component fetches survey data based on the surveyId route parameter,
 * processes the data to calculate metrics like distances and elevations,
 * and provides tools for visualization and data export.
 */
const LongitudinalProfileDetail = () => {
  // State for the survey data and derived calculations
  const [surveyData, setSurveyData] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [benchmarkData, setBenchmarkData] = useState([]);
  const [profileData, setProfileData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // State for elevation and distance calculations
  const [minElevation, setMinElevation] = useState(0);
  const [maxElevation, setMaxElevation] = useState(0);
  const [datumElevation, setDatumElevation] = useState(0);
  const [totalDistance, setTotalDistance] = useState(0);
  const [elevationDifference, setElevationDifference] = useState(0);
  const [averageGrade, setAverageGrade] = useState(0);

  // Chart customization state
  const [showCustomizationPanel, setShowCustomizationPanel] = useState(false);
  const [chartOptions, setChartOptions] = useState({
    colors: {
      profile: '#1e293b',
      benchmarks: '#000000',
      grid: '#e2e8f0',
      axis: '#475569',
      verticalLine: '#cbd5e1',
    },
    showElements: {
      benchmarks: true,
      grid: true,
      labels: true,
      legend: true,
      horizontalLines: true,
      changePoints: true,
      intervals: true,
      cumulative: true,
    },
    lineThickness: 2.8,
    pointSize: 7,
  });

  // State for chart presets
  const [savedPresets, setSavedPresets] = useState({});
  const [currentPreset, setCurrentPreset] = useState('default');
  const [newPresetName, setNewPresetName] = useState('');
  const [showPresetManager, setShowPresetManager] = useState(false);

  // Reference for accessing the chart DOM element (for export)
  const chartRef = useRef(null);

  // Hooks for navigation and route parameters
  const { surveyId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Redirect if no survey ID is provided
  useEffect(() => {
    if (!surveyId) navigate('/level/longitudinal');
  }, [navigate, surveyId]);

  // Load saved presets from localStorage on component mount
  useEffect(() => {
    // Fetch survey data
    fetchSurveyID();

    // Load saved presets from localStorage
    try {
      const savedPresetsString = localStorage.getItem('chartPresets');
      if (savedPresetsString) {
        const loadedPresets = JSON.parse(savedPresetsString);
        setSavedPresets(loadedPresets);

        // Set default preset as initial chart options
        if (loadedPresets.default) {
          setCurrentPreset('default');
          setChartOptions(loadedPresets.default);
        }
      } else {
        // If no presets exist, create a default preset
        const defaultPreset = {
          default: {
            colors: {
              profile: '#1e293b',
              benchmarks: '#000000', // Pure black for benchmarks
              grid: '#e2e8f0',
              axis: '#475569',
              verticalLine: '#cbd5e1', // Light gray vertical lines
            },
            showElements: {
              benchmarks: true,
              grid: true,
              labels: true,
              legend: true,
              horizontalLines: true,
              changePoints: true,
              intervals: true,
              cumulative: true,
            },
            lineThickness: 2.8,
            pointSize: 7,
          },
          'Professional Dark': {
            colors: {
              profile: '#334155',
              benchmarks: '#1e293b',
              grid: '#e2e8f0',
              axis: '#475569',
              verticalLine: '#cbd5e1',
            },
            showElements: {
              benchmarks: true,
              grid: true,
              labels: true,
              legend: true,
              horizontalLines: true,
              changePoints: true,
              intervals: true,
              cumulative: true,
            },
            lineThickness: 2.5,
            pointSize: 6,
          },
          'Earth Tones': {
            colors: {
              profile: '#65a30d',
              benchmarks: '#3f6212',
              grid: '#f5f5dc',
              axis: '#713f12',
              verticalLine: '#d9f99d',
            },
            showElements: {
              benchmarks: true,
              grid: true,
              labels: true,
              legend: true,
              horizontalLines: true,
              changePoints: true,
              intervals: true,
              cumulative: true,
            },
            lineThickness: 2.5,
            pointSize: 6,
          },
        };
        setSavedPresets(defaultPreset);
        setCurrentPreset('default');
        setChartOptions(defaultPreset.default);
        localStorage.setItem('chartPresets', JSON.stringify(defaultPreset));
      }
    } catch (error) {
      console.error('Error loading presets from localStorage:', error);
      // Create a default preset if there's an error
      const defaultPreset = {
        default: chartOptions,
      };
      setSavedPresets(defaultPreset);
      setCurrentPreset('default');
      localStorage.setItem('chartPresets', JSON.stringify(defaultPreset));
    }
  }, []);

  /**
   * Process survey point data to prepare it for display on the chart
   *
   * This function takes the raw survey points and:
   * 1. Calculates cumulative distances
   * 2. Formats data for chart display
   * 3. Identifies benchmark and change points
   * 4. Calculates key metrics (min/max elevation, grade, etc.)
   * 5. Separates points into different datasets (profile, benchmarks)
   *
   * @param {Array} points - Array of raw survey points from API
   */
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

  /**
   * Fetch survey data from the API using the surveyId parameter
   *
   * This function:
   * 1. Calls the API to get survey data by ID
   * 2. Updates state with the fetched data
   * 3. Processes the survey points for charting
   * 4. Handles loading states and errors
   */
  const fetchSurveyID = async () => {
    setIsLoading(true);
    try {
      const response = await getSurveyById(surveyId, {});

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

  // Fetch data when survey ID changes
  useEffect(() => {
    if (surveyId) {
      fetchSurveyID();
    }
  }, [surveyId]);

  // Formatting helper functions for consistent number display
  const formatElevation = (value) => {
    if (value === undefined || value === null) return 'N/A';
    return value.toFixed(3);
  };
  const formatDistance = (value) => {
    if (value === undefined || value === null) return 'N/A';
    return value.toFixed(3);
  };
  const formatGrade = (value) => {
    if (value === undefined || value === null) return 'N/A';
    return value.toFixed(2);
  };

  /**
   * Generate tick values for the x-axis based on point indices
   *
   * Calculates appropriate tick positions to avoid overcrowding:
   * - For small datasets: shows all points
   * - For large datasets: shows subset including start, end, benchmarks, and evenly-spaced points
   *
   * @returns {Array} Array of x-position values to use as ticks
   */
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

  /**
   * Format station labels for X-axis based on position
   *
   * @param {number} value - The x-position value to find a label for
   * @returns {string} The station name for the position, or empty string if not found
   */
  const formatStationLabel = (value) => {
    // Find the corresponding data point
    const point = chartData.find((p) => p.xPosition === value);
    return point ? point.stationName : '';
  };

  const ChartCustomizationPanel = ({
    options,
    setOptions,
    onClose,
    savedPresets,
    currentPreset,
    onSavePreset,
    onLoadPreset,
    onExportSVG,
    onExportPNG,
    onDeletePreset,
  }) => {
    // Local state to track changes before applying them to the chart
    const [localOptions, setLocalOptions] = useState({ ...options });
    const [newPresetName, setNewPresetName] = useState('');

    const handleChange = (key, value) => {
      // Handle nested properties
      if (key === 'lineColor') {
        setLocalOptions((prev) => ({
          ...prev,
          colors: { ...prev.colors, profile: value },
        }));
      } else if (key === 'lineWidth') {
        setLocalOptions((prev) => ({
          ...prev,
          lineThickness: value,
        }));
      } else if (key === 'pointRadius') {
        setLocalOptions((prev) => ({
          ...prev,
          pointSize: value,
        }));
      } else if (key === 'gridColor') {
        setLocalOptions((prev) => ({
          ...prev,
          colors: { ...prev.colors, grid: value },
        }));
      } else if (key === 'verticalLineColor') {
        setLocalOptions((prev) => ({
          ...prev,
          colors: { ...prev.colors, verticalLine: value },
        }));
      } else if (key.startsWith('show')) {
        const element = key.replace('show', '').toLowerCase();
        setLocalOptions((prev) => ({
          ...prev,
          showElements: {
            ...prev.showElements,
            [element]: value,
          },
        }));
      } else {
        // Handle direct properties
        setLocalOptions((prev) => ({ ...prev, [key]: value }));
      }
    };

    const applyChanges = () => {
      setOptions(localOptions);
    };

    return (
      <Card className="absolute top-0 right-0 z-10 shadow-lg bg-white w-72 sm:w-80 md:w-96 max-w-[90vw] max-h-[90vh] overflow-auto">
        <CardHeader className="pb-2 sticky top-0 bg-white z-10 border-b">
          <div className="flex justify-between items-center">
            <CardTitle className="text-md">Chart Customization</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              ✕
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-3 sm:p-4">
          <Tabs defaultValue="appearance">
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="appearance">Style</TabsTrigger>
              <TabsTrigger value="elements">Elements</TabsTrigger>
              <TabsTrigger value="export">Presets</TabsTrigger>
            </TabsList>

            <TabsContent value="appearance" className="space-y-3 pt-2">
              <div className="space-y-1">
                <label className="text-sm font-medium">Line Color</label>
                <div className="flex items-center gap-2">
                  <Popover>
                    <PopoverTrigger>
                      <div
                        className="w-8 h-8 rounded border cursor-pointer hover:shadow-md"
                        style={{
                          backgroundColor:
                            localOptions.colors?.profile || '#1e293b',
                        }}
                      />
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-3">
                      <HexColorPicker
                        color={localOptions.colors?.profile || '#1e293b'}
                        onChange={(color) => {
                          setLocalOptions((prev) => ({
                            ...prev,
                            colors: {
                              ...prev.colors,
                              profile: color,
                            },
                          }));
                        }}
                      />
                      <Input
                        type="text"
                        value={localOptions.colors?.profile || '#1e293b'}
                        onChange={(e) => {
                          setLocalOptions((prev) => ({
                            ...prev,
                            colors: {
                              ...prev.colors,
                              profile: e.target.value,
                            },
                          }));
                        }}
                        className="h-8 mt-2"
                      />
                    </PopoverContent>
                  </Popover>
                  <Input
                    type="text"
                    value={localOptions.colors?.profile || '#1e293b'}
                    onChange={(e) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        colors: {
                          ...prev.colors,
                          profile: e.target.value,
                        },
                      }));
                    }}
                    className="h-8"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Line Width</label>
                <div className="flex items-center gap-2">
                  <Slider
                    value={[localOptions.lineThickness || 2.5]}
                    min={1}
                    max={5}
                    step={0.5}
                    onValueChange={([value]) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        lineThickness: value,
                      }));
                    }}
                    className="flex-1"
                  />
                  <span className="text-sm min-w-[40px] text-right">
                    {localOptions.lineThickness || 2.5}px
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Point Size</label>
                <div className="flex items-center gap-2">
                  <Slider
                    value={[localOptions.pointSize || 6]}
                    min={1}
                    max={8}
                    step={1}
                    onValueChange={([value]) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        pointSize: value,
                      }));
                    }}
                    className="flex-1"
                  />
                  <span className="text-sm min-w-[40px] text-right">
                    {localOptions.pointSize || 6}px
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Grid Color</label>
                <div className="flex items-center gap-2">
                  <Popover>
                    <PopoverTrigger>
                      <div
                        className="w-8 h-8 rounded border cursor-pointer hover:shadow-md"
                        style={{
                          backgroundColor:
                            localOptions.colors?.grid || '#e2e8f0',
                        }}
                      />
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-3">
                      <HexColorPicker
                        color={localOptions.colors?.grid || '#e2e8f0'}
                        onChange={(color) => {
                          setLocalOptions((prev) => ({
                            ...prev,
                            colors: {
                              ...prev.colors,
                              grid: color,
                            },
                          }));
                        }}
                      />
                      <Input
                        type="text"
                        value={localOptions.colors?.grid || '#e2e8f0'}
                        onChange={(e) => {
                          setLocalOptions((prev) => ({
                            ...prev,
                            colors: {
                              ...prev.colors,
                              grid: e.target.value,
                            },
                          }));
                        }}
                        className="h-8 mt-2"
                      />
                    </PopoverContent>
                  </Popover>
                  <Input
                    type="text"
                    value={localOptions.colors?.grid || '#e2e8f0'}
                    onChange={(e) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        colors: {
                          ...prev.colors,
                          grid: e.target.value,
                        },
                      }));
                    }}
                    className="h-8"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">
                  Vertical Line Color
                </label>
                <div className="flex items-center gap-2">
                  <Popover>
                    <PopoverTrigger>
                      <div
                        className="w-8 h-8 rounded border cursor-pointer hover:shadow-md"
                        style={{
                          backgroundColor:
                            localOptions.colors?.verticalLine || '#cbd5e1',
                        }}
                      />
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-3">
                      <HexColorPicker
                        color={localOptions.colors?.verticalLine || '#cbd5e1'}
                        onChange={(color) => {
                          setLocalOptions((prev) => ({
                            ...prev,
                            colors: {
                              ...prev.colors,
                              verticalLine: color,
                            },
                          }));
                        }}
                      />
                      <Input
                        type="text"
                        value={localOptions.colors?.verticalLine || '#cbd5e1'}
                        onChange={(e) => {
                          setLocalOptions((prev) => ({
                            ...prev,
                            colors: {
                              ...prev.colors,
                              verticalLine: e.target.value,
                            },
                          }));
                        }}
                        className="h-8 mt-2"
                      />
                    </PopoverContent>
                  </Popover>
                  <Input
                    type="text"
                    value={localOptions.colors?.verticalLine || '#cbd5e1'}
                    onChange={(e) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        colors: {
                          ...prev.colors,
                          verticalLine: e.target.value,
                        },
                      }));
                    }}
                    className="h-8"
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="elements" className="space-y-3 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">
                    Elevation Labels
                  </label>
                  <Switch
                    checked={localOptions.showElements?.labels || false}
                    onCheckedChange={(value) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        showElements: {
                          ...prev.showElements,
                          labels: value,
                        },
                      }));
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Vertical Lines</label>
                  <Switch
                    checked={localOptions.showElements?.grid || false}
                    onCheckedChange={(value) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        showElements: {
                          ...prev.showElements,
                          grid: value,
                        },
                      }));
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">
                    Horizontal Lines
                  </label>
                  <Switch
                    checked={
                      localOptions.showElements?.horizontalLines || false
                    }
                    onCheckedChange={(value) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        showElements: {
                          ...prev.showElements,
                          horizontalLines: value,
                        },
                      }));
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Benchmarks</label>
                  <Switch
                    checked={localOptions.showElements?.benchmarks || false}
                    onCheckedChange={(value) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        showElements: {
                          ...prev.showElements,
                          benchmarks: value,
                        },
                      }));
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Change Points</label>
                  <Switch
                    checked={localOptions.showElements?.changePoints || false}
                    onCheckedChange={(value) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        showElements: {
                          ...prev.showElements,
                          changePoints: value,
                        },
                      }));
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Interval Labels</label>
                  <Switch
                    checked={localOptions.showElements?.intervals || false}
                    onCheckedChange={(value) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        showElements: {
                          ...prev.showElements,
                          intervals: value,
                        },
                      }));
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">
                    Cumulative Labels
                  </label>
                  <Switch
                    checked={localOptions.showElements?.cumulative || false}
                    onCheckedChange={(value) => {
                      setLocalOptions((prev) => ({
                        ...prev,
                        showElements: {
                          ...prev.showElements,
                          cumulative: value,
                        },
                      }));
                    }}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="export" className="space-y-4 pt-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Saved Presets</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.keys(savedPresets).map((presetName) => (
                    <div key={presetName} className="flex items-center">
                      <Button
                        variant={
                          presetName === currentPreset ? 'default' : 'outline'
                        }
                        size="sm"
                        onClick={() => onLoadPreset(presetName)}
                        className="h-8 text-xs flex-grow truncate"
                      >
                        {presetName}
                      </Button>
                      {presetName !== 'default' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            onDeletePreset && onDeletePreset(presetName)
                          }
                          className="h-8 w-8 p-0 ml-1 text-red-500 hover:text-red-700 hover:bg-red-100"
                          title={`Delete ${presetName} preset`}
                        >
                          ×
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Save Current Settings
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Preset name"
                    value={newPresetName}
                    onChange={(e) => setNewPresetName(e.target.value)}
                    className="h-8 text-sm"
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      if (newPresetName.trim()) {
                        onSavePreset(newPresetName.trim(), localOptions);
                        setNewPresetName('');
                      }
                    }}
                    disabled={!newPresetName.trim()}
                    className="whitespace-nowrap"
                  >
                    Save
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Export Chart</label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onExportSVG}
                    className="flex items-center justify-center"
                  >
                    <Download className="h-4 w-4 mr-1" />
                    SVG
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onExportPNG}
                    className="flex items-center justify-center"
                  >
                    <Download className="h-4 w-4 mr-1" />
                    PNG
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2 pt-2 border-t mt-4">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" onClick={applyChanges}>
              Apply Changes
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  // Function to save a new preset
  const savePreset = (presetName, presetOptions = null) => {
    // If no specific options provided, use current chart options
    const optionsToSave = presetOptions || chartOptions;

    const updatedPresets = {
      ...savedPresets,
      [presetName]: optionsToSave,
    };
    setSavedPresets(updatedPresets);
    setCurrentPreset(presetName);

    try {
      localStorage.setItem('chartPresets', JSON.stringify(updatedPresets));
      toast({
        title: 'Preset Saved',
        description: `Preset "${presetName}" has been saved successfully.`,
      });
    } catch (error) {
      toast({
        title: 'Error Saving Preset',
        description: 'There was an error saving your preset.',
        variant: 'destructive',
      });
    }
  };

  // Function to load a preset
  const loadPreset = (presetName) => {
    if (savedPresets[presetName]) {
      setChartOptions(savedPresets[presetName]);
      setCurrentPreset(presetName);
      toast({
        title: 'Preset Loaded',
        description: `Preset "${presetName}" has been loaded.`,
      });
    }
  };

  // Function to delete a preset
  const deletePreset = (presetName) => {
    if (presetName !== 'default') {
      const { [presetName]: _, ...remainingPresets } = savedPresets;
      setSavedPresets(remainingPresets);
      setCurrentPreset('default');
      setChartOptions(remainingPresets.default);
      localStorage.setItem('chartPresets', JSON.stringify(remainingPresets));
    }
  };

  // Function to export chart as SVG
  const exportChartAsSVG = () => {
    if (!chartRef.current) return;

    // Get the SVG element
    const svgElement = chartRef.current.querySelector('svg');
    if (!svgElement) return;

    // Clone the SVG to avoid modifying the displayed one
    const svgClone = svgElement.cloneNode(true);

    // Convert SVG to string
    const svgData = new XMLSerializer().serializeToString(svgClone);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(svgBlob);

    // Create download link
    const downloadLink = document.createElement('a');
    downloadLink.href = url;
    downloadLink.download = `profile-chart-${surveyId}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(url);
  };

  // Function to export chart as PNG
  const exportChartAsPNG = () => {
    if (!chartRef.current) return;

    // Get the SVG element
    const svgElement = chartRef.current.querySelector('svg');
    if (!svgElement) return;

    // Clone the SVG to avoid modifying the displayed one
    const svgClone = svgElement.cloneNode(true);

    // Set dimensions
    const bbox = svgElement.getBBox();
    const width = svgElement.width.baseVal.value || bbox.width;
    const height = svgElement.height.baseVal.value || bbox.height;

    // Convert SVG to string with dimensions
    const svgData = new XMLSerializer().serializeToString(svgClone);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Create image from SVG
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0);

      // Create download link
      const downloadLink = document.createElement('a');
      downloadLink.href = canvas.toDataURL('image/png');
      downloadLink.download = `profile-chart-${surveyId}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    };

    img.src =
      'data:image/svg+xml;base64,' +
      btoa(unescape(encodeURIComponent(svgData)));
  };

  // Handle export button clicks
  const handleExportSVG = () => {
    exportChartAsSVG();
  };

  const handleExportPNG = () => {
    exportChartAsPNG();
  };

  /**
   * Preset Management Panel Component
   *
   * Provides UI for managing chart customization presets:
   * - Listing all saved presets
   * - Applying presets to the chart
   * - Deleting saved presets
   *
   * @param {Object} props - Component props
   * @param {Object} props.savedPresets - Object containing all saved presets
   * @param {string} props.currentPreset - Currently active preset name
   * @param {Function} props.onLoadPreset - Function to load a preset
   * @param {Function} props.onClose - Function to close the panel
   */
  const PresetManagementPanel = ({
    savedPresets,
    currentPreset,
    onLoadPreset,
    onClose,
    onDeletePreset,
    onSavePreset,
    className,
  }) => {
    const [presets, setPresets] = useState(savedPresets || {});
    const [localPresetName, setLocalPresetName] = useState('');
    const [confirmDelete, setConfirmDelete] = useState(null);

    // Update UI when savedPresets changes externally
    useEffect(() => {
      setPresets(savedPresets || {});
    }, [savedPresets]);

    // Handle confirm delete
    const handleConfirmDelete = (presetName) => {
      if (presetName === 'default') {
        toast({
          title: 'Cannot Delete Default',
          description: 'The default preset cannot be deleted',
          variant: 'destructive',
        });
        return;
      }

      setConfirmDelete(presetName);

      // Auto-clear confirmation after 3 seconds
      setTimeout(() => {
        setConfirmDelete(null);
      }, 3000);
    };

    // Handle actual delete after confirmation
    const handleDelete = (presetName) => {
      if (presetName === confirmDelete) {
        onDeletePreset(presetName);
        setConfirmDelete(null);
        toast({
          title: 'Preset Deleted',
          description: `The preset "${presetName}" has been deleted`,
        });
      }
    };

    return (
      <Card className={`bg-white shadow-md mb-4 ${className || ''}`}>
        <CardHeader className="pb-2 border-b">
          <div className="flex justify-between items-center">
            <CardTitle className="text-lg font-medium">
              Preset Management
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0 text-gray-500 hover:text-gray-700"
            >
              ✕
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {/* Current Preset */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-700 mb-2">
              Current Preset
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={currentPreset}
                onChange={(e) => onLoadPreset(e.target.value)}
                className="h-9 rounded-md border border-gray-300 px-3 py-1 text-sm flex-grow bg-white"
              >
                {Object.keys(presets).map((presetName) => (
                  <option key={presetName} value={presetName}>
                    {presetName}
                  </option>
                ))}
              </select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onLoadPreset(currentPreset)}
                className="h-9"
              >
                Load
              </Button>

              {currentPreset !== 'default' && (
                <Button
                  variant={
                    confirmDelete === currentPreset ? 'destructive' : 'outline'
                  }
                  size="sm"
                  onClick={() =>
                    confirmDelete === currentPreset
                      ? handleDelete(currentPreset)
                      : handleConfirmDelete(currentPreset)
                  }
                  className="h-9"
                >
                  {confirmDelete === currentPreset
                    ? 'Confirm Delete'
                    : 'Delete'}
                </Button>
              )}
            </div>
          </div>

          {/* All Presets */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-700 mb-2">
              All Saved Presets
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {Object.keys(presets).map((presetName) => (
                <div
                  key={presetName}
                  className="flex items-center gap-1 border rounded-md p-1 pl-3"
                >
                  <span className="text-sm truncate flex-grow">
                    {presetName}
                  </span>
                  <div className="flex items-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onLoadPreset(presetName)}
                      className="h-7 w-7 p-0"
                      title="Load preset"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="17 8 12 3 7 8"></polyline>
                        <line x1="12" y1="3" x2="12" y2="15"></line>
                      </svg>
                    </Button>
                    {presetName !== 'default' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          confirmDelete === presetName
                            ? handleDelete(presetName)
                            : handleConfirmDelete(presetName)
                        }
                        className={`h-7 w-7 p-0 ${
                          confirmDelete === presetName
                            ? 'text-red-600'
                            : 'text-gray-500'
                        }`}
                        title={
                          confirmDelete === presetName
                            ? 'Confirm delete'
                            : 'Delete preset'
                        }
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18"></path>
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                        </svg>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Save New Preset */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">
              Save Current Settings as New Preset
            </h3>
            <div className="flex flex-wrap gap-2">
              <Input
                type="text"
                value={localPresetName}
                onChange={(e) => setLocalPresetName(e.target.value)}
                placeholder="Enter preset name"
                className="h-9 flex-grow"
              />
              <Button
                onClick={() => {
                  if (localPresetName.trim()) {
                    onSavePreset(localPresetName.trim());
                    setLocalPresetName('');
                    toast({
                      title: 'Preset Saved',
                      description: `Preset "${localPresetName.trim()}" has been saved.`,
                    });
                  }
                }}
                disabled={!localPresetName.trim()}
                className="h-9"
              >
                Save Current Settings
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  /**
   * Custom Tooltip Component for Chart
   *
   * Displays detailed information about a point when hovering over it:
   * - Station name/point number
   * - Elevation and height information
   * - Distance measurements (interval and cumulative)
   * - Special point indicators (benchmark, change point)
   * - Remarks if available
   *
   * @param {Object} props - Component props from Recharts
   * @param {boolean} props.active - Whether tooltip is currently active
   * @param {Array} props.payload - Data payload for the tooltip
   * @param {string} props.label - X-axis position label
   * @returns {React.ReactElement|null} Tooltip component or null if inactive
   */
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;

    // Find the corresponding data point using the label (xPosition)
    const dataPoint = chartData.find((point) => point.xPosition === label);
    if (!dataPoint) return null;

    return (
      <div className="custom-tooltip bg-white p-2 border border-gray-200 shadow-md rounded-md">
        <p className="font-semibold">
          {dataPoint.stationName || `Point ${dataPoint.pointNumber || ''}`}
        </p>
        <p>
          Elevation:{' '}
          {dataPoint.elevation !== undefined
            ? formatElevation(dataPoint.elevation)
            : 'N/A'}{' '}
          m
        </p>
        {dataPoint.heightAboveDatum !== undefined && (
          <p>
            Height Above Datum: {formatElevation(dataPoint.heightAboveDatum)} m
          </p>
        )}
        <p>
          Distance:{' '}
          {dataPoint.rawDistance !== undefined
            ? formatDistance(dataPoint.rawDistance)
            : 'N/A'}{' '}
          m
        </p>
        {dataPoint.interval !== undefined && dataPoint.interval > 0 && (
          <p>Interval: {formatDistance(dataPoint.interval)} m</p>
        )}
        {dataPoint.isBenchmark && (
          <p className="text-gray-800 font-medium">Benchmark Point</p>
        )}
        {dataPoint.isChangePoint && (
          <p className="text-orange-600 font-medium">Change Point</p>
        )}
        {dataPoint.remarks && (
          <p className="italic mt-1">Note: {dataPoint.remarks}</p>
        )}
      </div>
    );
  };

  /**
   * Renders the chart customization actions toolbar
   * Contains buttons for toggling customization panel, showing presets, and exporting
   *
   * @returns {React.ReactElement} Toolbar component with action buttons
   */
  const renderChartActions = () => (
    <div className="flex flex-wrap justify-between items-center mb-3 gap-2">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowCustomizationPanel(!showCustomizationPanel)}
          className="flex items-center"
        >
          <Settings className="h-4 w-4 mr-1" />
          {showCustomizationPanel ? 'Hide Options' : 'Customize Chart'}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowPresetManager(!showPresetManager)}
          className="flex items-center"
        >
          <Save className="h-4 w-4 mr-1" />
          Presets
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportSVG}
          disabled={isLoading}
          className="flex items-center"
        >
          <Download className="h-4 w-4 mr-1" />
          Export SVG
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportPNG}
          disabled={isLoading}
          className="flex items-center"
        >
          <Download className="h-4 w-4 mr-1" />
          Export PNG
        </Button>
      </div>
    </div>
  );

  return (
    <DashboardLayout>
      <div className="p-0 m-0 space-y-0 w-full">
        {isLoading ? (
          <LoadingSpinner />
        ) : (
          <>
            {/* Survey Metadata Card */}
            {surveyData && (
              <>
                <div className="text-center py-4">
                  <h1 className="text-2xl font-bold text-white">
                    Longitudinal Profile (Station-Based)
                  </h1>
                  <p className="text-white opacity-90">
                    {surveyData.projectName || 'Survey Project'}
                  </p>
                </div>
                <Card className="rounded-none border-x-0 w-full max-w-none bg-white mb-2">
                  <CardContent className="px-4 py-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-sm">
                      <div className="bg-gray-50 p-3 rounded-md border">
                        <div className="font-medium mb-1">
                          Datum Information
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          <div className="text-gray-600">Datum Elevation:</div>
                          <div className="font-mono">
                            {formatElevation(datumElevation)} m
                          </div>
                          <div className="col-span-2 text-xs text-gray-500 mb-2">
                            Floor of minimum elevation rounded to nearest 5 or
                            10 units
                          </div>

                          <div className="text-gray-600">
                            Minimum Elevation:
                          </div>
                          <div className="font-mono">
                            {chartData.length > 0
                              ? formatElevation(
                                  Math.min(...chartData.map((p) => p.elevation))
                                )
                              : '0.000'}{' '}
                            m
                          </div>

                          <div className="text-gray-600">
                            Maximum Elevation:
                          </div>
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
                          <div className="col-span-2 text-xs text-gray-500 mb-2">
                            Sum of all interval distances between survey points
                          </div>

                          <div className="text-gray-600">Number of Points:</div>
                          <div className="font-mono">{chartData.length}</div>

                          <div className="text-gray-600">Benchmarks:</div>
                          <div className="font-mono">
                            {benchmarkData.length}
                          </div>
                        </div>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-md border">
                        <div className="font-medium mb-1">
                          Elevation Analysis
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          <div className="text-gray-600">
                            Elevation Difference:
                          </div>
                          <div className="font-mono">
                            {formatElevation(elevationDifference)} m
                          </div>
                          <div className="col-span-2 text-xs text-gray-500 mb-2">
                            Last point elevation minus first point elevation
                          </div>

                          <div className="text-gray-600">Average Grade:</div>
                          <div className="font-mono">
                            {formatGrade(averageGrade)}%
                          </div>
                          <div className="col-span-2 text-xs text-gray-500 mb-2">
                            (Elevation difference ÷ Total distance) × 100
                          </div>

                          <div className="text-gray-600">Survey Date:</div>
                          <div className="font-mono">
                            {surveyData
                              ? new Date(
                                  surveyData.createdAt
                                ).toLocaleDateString()
                              : 'Unknown'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

            {/* Profile Chart */}
            <Card className="relative mt-0 rounded-none border-x-0 w-full max-w-none bg-white mb-2">
              <CardHeader className="pb-2">
                <div className="flex flex-col md:flex-row mb-9 gap-3 justify-between  items-center">
                  <CardTitle>Longitudinal Profile</CardTitle>
                  <div className="flex items-center mt-5 md:mt-0 lg:mt-0 space-x-2">
                    <div className="flex items-center ">
                      <span className="text-sm mr-2">Style:</span>
                      <select
                        value={currentPreset}
                        onChange={(e) => loadPreset(e.target.value)}
                        className="h-8 rounded-md border border-gray-300 px-2 py-1 text-sm bg-white"
                      >
                        {Object.keys(savedPresets).map((presetName) => (
                          <option key={presetName} value={presetName}>
                            {presetName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={() => setShowPresetManager(!showPresetManager)}
                      className="px-3 py-1 bg-indigo-500 text-white rounded hover:bg-indigo-600 text-sm"
                    >
                      Manage
                    </button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setShowCustomizationPanel(!showCustomizationPanel)
                      }
                    >
                      Customize
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div
                  className="relative h-[650px] overflow-x-auto"
                  ref={chartRef}
                >
                  {/* The chart */}
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                    minWidth={800}
                  >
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
                      {chartOptions.showElements.horizontalLines && (
                        <CartesianGrid
                          vertical={false}
                          horizontal={true}
                          stroke={chartOptions.colors.grid}
                          strokeWidth={0.4}
                        />
                      )}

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
                            fill: chartOptions.colors.benchmarks,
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
                      {chartOptions.showElements.intervals &&
                        chartData.map((point) => {
                          // Only show non-zero intervals
                          if (point.interval <= 0) return null;

                          return (
                            <ReferenceLine
                              key={`dist-${point.pointId}`}
                              x={point.xPosition}
                              label={{
                                value: `${formatDistance(point.interval)}m`,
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
                      {chartOptions.showElements.cumulative &&
                        chartData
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
                                value: `Total: ${formatDistance(
                                  point.rawDistance
                                )}m`,
                                position: 'bottom',
                                fill: '#333',
                                fontSize: 11,
                                fontWeight: 400,
                                dy: 60,
                              }}
                              stroke="transparent"
                            />
                          ))}

                      {/* Add dashed vertical lines from minimum elevation to each point as custom shape */}
                      {chartOptions.showElements.grid &&
                        profileData.map((point) => (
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
                            stroke={
                              chartOptions.colors.verticalLine ||
                              chartOptions.colors.grid
                            }
                            strokeDasharray="3 3"
                            strokeWidth={0.7}
                            isAnimationActive={false}
                            connectNulls={true}
                          />
                        ))}

                      {/* Ground profile line with STRAIGHT segments */}
                      <Line
                        type="linear"
                        dataKey="elevation"
                        data={profileData}
                        stroke={chartOptions.colors.profile}
                        strokeWidth={chartOptions.lineThickness}
                        dot={{
                          r: chartOptions.pointSize,
                          fill: chartOptions.colors.profile,
                          strokeWidth: 1,
                        }}
                        activeDot={{
                          r: chartOptions.pointSize + 2,
                          stroke: chartOptions.colors.profile,
                          strokeWidth: 1,
                          fill: '#fff',
                        }}
                        name="Ground Profile"
                        connectNulls={false}
                        isAnimationActive={false}
                        label={
                          chartOptions.showElements.labels
                            ? {
                                position: 'top',
                                value: (data) => data.elevation.toFixed(3),
                                fontSize: 10,
                                fill: '#444',
                                offset: 10,
                              }
                            : null
                        }
                      />

                      {/* Benchmark points shown as dots */}
                      {chartOptions.showElements.benchmarks &&
                        benchmarkData.length > 0 && (
                          <Scatter
                            data={benchmarkData}
                            fill={chartOptions.colors.profile}
                            stroke={chartOptions.colors.profile}
                            dataKey="elevation"
                            shape="circle"
                            name="Benchmark"
                          />
                        )}

                      {/* Change points shown as orange dots */}
                      {chartOptions.showElements.changePoints &&
                        chartData.filter((point) => point.isChangePoint)
                          .length > 0 && (
                          <Scatter
                            data={chartData.filter(
                              (point) => point.isChangePoint
                            )}
                            fill={chartOptions.colors.profile}
                            stroke={chartOptions.colors.profile}
                            dataKey="elevation"
                            shape="diamond"
                            name="Change Point"
                          />
                        )}

                      {/* Tooltip content */}
                      <Tooltip content={CustomTooltip} />
                    </LineChart>
                  </ResponsiveContainer>

                  {showCustomizationPanel && (
                    <ChartCustomizationPanel
                      options={chartOptions}
                      setOptions={setChartOptions}
                      onClose={() => setShowCustomizationPanel(false)}
                      savedPresets={savedPresets}
                      currentPreset={currentPreset}
                      onSavePreset={savePreset}
                      onLoadPreset={loadPreset}
                      onExportSVG={exportChartAsSVG}
                      onExportPNG={exportChartAsPNG}
                      onDeletePreset={deletePreset}
                    />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Survey Points Table */}
            {chartData.length > 0 && (
              <Card className="mt-0 rounded-none border-x-0 w-full max-w-none bg-white mb-2">
                <CardHeader>
                  <CardTitle>Survey Points Data</CardTitle>
                  <CardDescription>
                    Detailed information for each survey point
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto max-h-[500px] border rounded">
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
                                <span className="text-gray-800 font-medium">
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

            {/* Preset Management Panel */}
            {showPresetManager && (
              <PresetManagementPanel
                savedPresets={savedPresets}
                currentPreset={currentPreset}
                onLoadPreset={loadPreset}
                onClose={() => setShowPresetManager(false)}
                onDeletePreset={deletePreset}
                onSavePreset={savePreset}
                className="rounded-none border-x-0 w-full max-w-full mx-0"
              />
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default LongitudinalProfileDetail;
