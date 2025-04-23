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

    // Fix: Properly calculate cumulative distance
    let cumulativeDistance = 0;
    const formattedData = points.map((point, index) => {
      // First point is at distance 0
      if (index === 0) {
        cumulativeDistance = 0;
      }
      // For subsequent points, add the interval to get cumulative distance
      else if (point.interval) {
        cumulativeDistance += point.interval;
      }

      return {
        pointId: point.pointId,
        stationName: point.stationName,
        distance: cumulativeDistance,
        elevation: point.reducedLevel,
        remarks: point.remarks || '',
        isBenchmark: point.movementType === 'benchmark',
        isChangePoint: point.isChangePoint,
      };
    });

    // Separate benchmark data from profile data
    const bmData = formattedData.filter((point) => point.isBenchmark);
    const profData = formattedData.filter((point) => !point.isBenchmark);

    // Find elevations for calculations
    const elevations = formattedData.map((point) => point.elevation);
    const minElev = Math.min(...elevations);
    const maxElev = Math.max(...elevations);
    const range = maxElev - minElev;

    // Calculate datum by rounding down to nearest 5 or 10
    const roundTo = range > 10 ? 10 : 5;
    const datum = Math.floor(minElev / roundTo) * roundTo;

    // Calculate important survey metrics
    const totalDist = formattedData[formattedData.length - 1].distance;
    const firstElevation = formattedData[0].elevation;
    const lastElevation = formattedData[formattedData.length - 1].elevation;
    const elevDiff = lastElevation - firstElevation;
    const grade = (elevDiff / totalDist) * 100; // in percent

    // Set state for all calculated values
    setDatumElevation(datum);
    setMinElevation(datum);
    setMaxElevation(Math.ceil(maxElev + 2));
    setChartData(formattedData);
    setBenchmarkData(bmData);
    setProfileData(profData);
    setTotalDistance(totalDist);
    setElevationDifference(elevDiff);
    setAverageGrade(grade);
  };

  // ... existing code ...
};
