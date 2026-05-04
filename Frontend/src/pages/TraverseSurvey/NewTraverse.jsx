import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { createTraverseSurvey, calculateTraverse } from '@/services/traverseService';
import { getProjects } from '@/services/projectService';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/Hooks/use-toast';
import {
  Route,
  Plus,
  Trash2,
  Save,
  Loader2,
  ArrowLeft,
  Target,
  Compass,
  Info,
  Database,
  Map,
  Upload,
  Navigation,
  MapPin,
} from 'lucide-react';
import TraversePlot from './TraversePlot';
import ImportCSV from '@/components/ImportCSV';

const EMPTY_STATION = {
  stationName: '',
  stationType: 'traverse',
  northing: '',
  easting: '',
  elevation: '',
  instrumentHeight: '',
  isKnownPoint: false,
  remarks: '',
};

const EMPTY_OBSERVATION = {
  fromStation: '',
  toStation: '',
  horizontalAngle: '',
  azimuth: '',
  horizontalDistance: '',
  slopeDistance: '',
  zenithAngle: '',
  targetHeight: '',
  remarks: '',
};

const NewTraverse = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const getPreferences = () => {
    try {
      const stored = localStorage.getItem('survey_preferences');
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  };
  const prefs = getPreferences();

  const [form, setForm] = useState({
    name: '',
    date: new Date().toISOString().split('T')[0],
    location: '',
    surveyor: '',
    traverseType: prefs.defaultTraverseType || 'closed',
    angleUnit: 'degree',
    distanceUnit: prefs.defaultUnits === 'feet' ? 'foot' : prefs.defaultUnits === 'yards' ? 'yard' : 'meter',
    coordinateSystem: 'local',
    adjustmentMethod: prefs.defaultAdjustmentMethod || 'compass',
    projectId: '',
  });

  const { data: projectsData } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  });
  const projects = projectsData?.data || [];

  const [stations, setStations] = useState([
    { ...EMPTY_STATION, stationName: 'A', isKnownPoint: true, stationType: 'control' },
    { ...EMPTY_STATION, stationName: 'B' },
    { ...EMPTY_STATION, stationName: 'C' },
  ]);

  const [observations, setObservations] = useState([
    { ...EMPTY_OBSERVATION, fromStation: 'A', toStation: 'B' },
    { ...EMPTY_OBSERVATION, fromStation: 'B', toStation: 'C' },
  ]);

  const [previewCoords, setPreviewCoords] = useState([]);
  const [calculatingPreview, setCalculatingPreview] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  const handleGpsLocation = () => {
    if (!navigator.geolocation) {
      toast({ title: 'Geolocation not supported', variant: 'destructive' }); return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
            { headers: { 'User-Agent': 'SurveyorApp/1.0' } }
          );
          const data = await res.json();
          const place = data?.address?.city || data?.address?.town ||
            data?.address?.village || data?.address?.county ||
            data?.display_name?.split(',')[0] ||
            `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
          updateForm('location', place);
          toast({ title: 'Location detected', description: place });
        } catch {
          updateForm('location', `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        }
        setGpsLoading(false);
      },
      () => {
        toast({ title: 'Could not get location', description: 'Allow location access in your browser', variant: 'destructive' });
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };



  // ---------- Sample Data Presets ----------
  const SAMPLE_DATA = {
    closed: {
      label: 'Nairobi CBD — Circular Closed Traverse (20 stations)',
      form: {
        name: 'City Hall Ring Road Survey',
        date: new Date().toISOString().split('T')[0],
        location: 'Nairobi CBD',
        surveyor: 'Grace Wanjiku',
        traverseType: 'closed',
        angleUnit: 'degree',
        distanceUnit: 'meter',
        coordinateSystem: 'EPSG:32737',
        adjustmentMethod: 'compass',
      },
      stations: [
        { stationName: 'S1',  stationType: 'control',  easting: '258400.000', northing: '9857000.000', elevation: 1620, instrumentHeight: 1.55, isKnownPoint: true,  remarks: 'Start BM — concrete pillar' },
        { stationName: 'S2',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1621, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'S3',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1622, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'S4',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1623, instrumentHeight: 1.48, isKnownPoint: false, remarks: '' },
        { stationName: 'S5',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1624, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'S6',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1625, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'S7',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1626, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'S8',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1627, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'S9',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1628, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'S10', stationType: 'traverse', easting: '',           northing: '',            elevation: 1629, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'S11', stationType: 'traverse', easting: '',           northing: '',            elevation: 1630, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'S12', stationType: 'traverse', easting: '',           northing: '',            elevation: 1629, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'S13', stationType: 'traverse', easting: '',           northing: '',            elevation: 1628, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'S14', stationType: 'traverse', easting: '',           northing: '',            elevation: 1627, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'S15', stationType: 'traverse', easting: '',           northing: '',            elevation: 1626, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'S16', stationType: 'traverse', easting: '',           northing: '',            elevation: 1625, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'S17', stationType: 'traverse', easting: '',           northing: '',            elevation: 1624, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'S18', stationType: 'traverse', easting: '',           northing: '',            elevation: 1623, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'S19', stationType: 'traverse', easting: '',           northing: '',            elevation: 1622, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'S20', stationType: 'control',  easting: '258360.845', northing: '9856752.786', elevation: 1620, instrumentHeight: 1.55, isKnownPoint: true,  remarks: 'End BM — culvert nail' },
      ],
      observations: [
        { fromStation: 'S1',  toStation: 'S2',  horizontalAngle: 0,       azimuth: 351,    horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S2',  toStation: 'S3',  horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S3',  toStation: 'S4',  horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S4',  toStation: 'S5',  horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S5',  toStation: 'S6',  horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S6',  toStation: 'S7',  horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S7',  toStation: 'S8',  horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S8',  toStation: 'S9',  horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S9',  toStation: 'S10', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S10', toStation: 'S11', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S11', toStation: 'S12', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S12', toStation: 'S13', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S13', toStation: 'S14', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S14', toStation: 'S15', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S15', toStation: 'S16', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S16', toStation: 'S17', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S17', toStation: 'S18', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S18', toStation: 'S19', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'S19', toStation: 'S20', horizontalAngle: 162,     azimuth: '',     horizontalDistance: 250.295, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
      ],
    },
    loop: {
      label: 'Mombasa Port — Rectangle Loop Traverse (20 stations)',
      form: {
        name: 'Kilindini Warehouse Boundary Survey',
        date: new Date().toISOString().split('T')[0],
        location: 'Kilindini, Mombasa',
        surveyor: 'John Mwangi',
        traverseType: 'loop',
        angleUnit: 'degree',
        distanceUnit: 'meter',
        coordinateSystem: 'EPSG:32737',
        adjustmentMethod: 'compass',
      },
      stations: [
        { stationName: 'M1',  stationType: 'control',  easting: '574170.000', northing: '9553030.000', elevation: 15, instrumentHeight: 1.55, isKnownPoint: true,  remarks: 'SW Corner — iron pin' },
        { stationName: 'M2',  stationType: 'traverse', easting: '',           northing: '',            elevation: 14, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'M3',  stationType: 'traverse', easting: '',           northing: '',            elevation: 14, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'M4',  stationType: 'traverse', easting: '',           northing: '',            elevation: 13, instrumentHeight: 1.48, isKnownPoint: false, remarks: '' },
        { stationName: 'M5',  stationType: 'traverse', easting: '',           northing: '',            elevation: 13, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'M6',  stationType: 'traverse', easting: '',           northing: '',            elevation: 14, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'M7',  stationType: 'traverse', easting: '',           northing: '',            elevation: 14, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'M8',  stationType: 'traverse', easting: '',           northing: '',            elevation: 15, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'M9',  stationType: 'traverse', easting: '',           northing: '',            elevation: 15, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'M10', stationType: 'traverse', easting: '',           northing: '',            elevation: 16, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'M11', stationType: 'traverse', easting: '',           northing: '',            elevation: 16, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'M12', stationType: 'traverse', easting: '',           northing: '',            elevation: 15, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'M13', stationType: 'traverse', easting: '',           northing: '',            elevation: 15, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'M14', stationType: 'traverse', easting: '',           northing: '',            elevation: 14, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'M15', stationType: 'traverse', easting: '',           northing: '',            elevation: 14, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'M16', stationType: 'traverse', easting: '',           northing: '',            elevation: 13, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'M17', stationType: 'traverse', easting: '',           northing: '',            elevation: 13, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'M18', stationType: 'traverse', easting: '',           northing: '',            elevation: 14, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'M19', stationType: 'traverse', easting: '',           northing: '',            elevation: 14, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'M20', stationType: 'traverse', easting: '',           northing: '',            elevation: 15, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
      ],
      observations: [
        { fromStation: 'M1',  toStation: 'M2',  horizontalAngle: 90,  azimuth: 90,  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M2',  toStation: 'M3',  horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M3',  toStation: 'M4',  horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M4',  toStation: 'M5',  horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M5',  toStation: 'M6',  horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M6',  toStation: 'M7',  horizontalAngle: 90,  azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M7',  toStation: 'M8',  horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M8',  toStation: 'M9',  horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M9',  toStation: 'M10', horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M10', toStation: 'M11', horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M11', toStation: 'M12', horizontalAngle: 90,  azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M12', toStation: 'M13', horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M13', toStation: 'M14', horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M14', toStation: 'M15', horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M15', toStation: 'M16', horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M16', toStation: 'M17', horizontalAngle: 90,  azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M17', toStation: 'M18', horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M18', toStation: 'M19', horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M19', toStation: 'M20', horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'M20', toStation: 'M1',  horizontalAngle: 180, azimuth: '',  horizontalDistance: 400, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
      ],
    },
    open: {
      label: 'Kisumu — Sinusoidal Open Traverse (20 stations)',
      form: {
        name: 'Victoria Basin Sewer Line Survey',
        date: new Date().toISOString().split('T')[0],
        location: 'Victoria Basin, Kisumu',
        surveyor: 'David Ochieng',
        traverseType: 'open',
        angleUnit: 'degree',
        distanceUnit: 'meter',
        coordinateSystem: 'EPSG:32736',
        adjustmentMethod: 'none',
      },
      stations: [
        { stationName: 'K1',  stationType: 'control',  easting: '696000.000', northing: '9988000.000', elevation: 1130, instrumentHeight: 1.55, isKnownPoint: true,  remarks: 'Primary BM' },
        { stationName: 'K2',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1131, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'K3',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1132, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'K4',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1133, instrumentHeight: 1.48, isKnownPoint: false, remarks: '' },
        { stationName: 'K5',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1132, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'K6',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1131, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'K7',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1130, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'K8',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1129, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'K9',  stationType: 'traverse', easting: '',           northing: '',            elevation: 1128, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'K10', stationType: 'traverse', easting: '',           northing: '',            elevation: 1129, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'K11', stationType: 'traverse', easting: '',           northing: '',            elevation: 1130, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'K12', stationType: 'traverse', easting: '',           northing: '',            elevation: 1131, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'K13', stationType: 'traverse', easting: '',           northing: '',            elevation: 1132, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'K14', stationType: 'traverse', easting: '',           northing: '',            elevation: 1133, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'K15', stationType: 'traverse', easting: '',           northing: '',            elevation: 1132, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'K16', stationType: 'traverse', easting: '',           northing: '',            elevation: 1131, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'K17', stationType: 'traverse', easting: '',           northing: '',            elevation: 1130, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
        { stationName: 'K18', stationType: 'traverse', easting: '',           northing: '',            elevation: 1129, instrumentHeight: 1.52, isKnownPoint: false, remarks: '' },
        { stationName: 'K19', stationType: 'traverse', easting: '',           northing: '',            elevation: 1128, instrumentHeight: 1.50, isKnownPoint: false, remarks: '' },
        { stationName: 'K20', stationType: 'traverse', easting: '',           northing: '',            elevation: 1129, instrumentHeight: 1.55, isKnownPoint: false, remarks: '' },
      ],
      observations: [
        { fromStation: 'K1',  toStation: 'K2',  horizontalAngle: '',        azimuth: 39.8393, horizontalDistance: 312.189, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K2',  toStation: 'K3',  horizontalAngle: 188.012,   azimuth: '',      horizontalDistance: 269.758, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K3',  toStation: 'K4',  horizontalAngle: 200.8399,  azimuth: '',      horizontalDistance: 214.676, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K4',  toStation: 'K5',  horizontalAngle: 213.7432,  azimuth: '',      horizontalDistance: 204.804, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K5',  toStation: 'K6',  horizontalAngle: 205.4151,  azimuth: '',      horizontalDistance: 253.285, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K6',  toStation: 'K7',  horizontalAngle: 190.9776,  azimuth: '',      horizontalDistance: 303.797, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K7',  toStation: 'K8',  horizontalAngle: 182.056,   azimuth: '',      horizontalDistance: 317.005, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K8',  toStation: 'K9',  horizontalAngle: 174.5448,  azimuth: '',      horizontalDistance: 284.979, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K9',  toStation: 'K10', horizontalAngle: 163.4629,  azimuth: '',      horizontalDistance: 228.43,  slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K10', toStation: 'K11', horizontalAngle: 148.4461,  azimuth: '',      horizontalDistance: 200.216, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K11', toStation: 'K12', horizontalAngle: 150.3106,  azimuth: '',      horizontalDistance: 236.751, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K12', toStation: 'K13', horizontalAngle: 165.5413,  azimuth: '',      horizontalDistance: 292.225, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K13', toStation: 'K14', horizontalAngle: 175.7786,  azimuth: '',      horizontalDistance: 318.027, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K14', toStation: 'K15', horizontalAngle: 183.1857,  azimuth: '',      horizontalDistance: 298.013, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K15', toStation: 'K16', horizontalAngle: 192.7577,  azimuth: '',      horizontalDistance: 244.422, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K16', toStation: 'K17', horizontalAngle: 207.7728,  azimuth: '',      horizontalDistance: 201.642, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K17', toStation: 'K18', horizontalAngle: 212.8259,  azimuth: '',      horizontalDistance: 221.603, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K18', toStation: 'K19', horizontalAngle: 198.4975,  azimuth: '',      horizontalDistance: 278.065, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
        { fromStation: 'K19', toStation: 'K20', horizontalAngle: 186.6105,  azimuth: '',      horizontalDistance: 315.211, slopeDistance: '', zenithAngle: '', targetHeight: 1.50, remarks: '' },
      ],
    },
  };

  const loadSampleData = (key) => {
    const sample = SAMPLE_DATA[key];
    if (!sample) return;
    setForm(sample.form);
    setStations(sample.stations);
    setObservations(sample.observations);
    toast({ title: 'Sample Loaded', description: `Loaded: ${sample.label}` });
  };

  const handleCSVImport = ({ stations: importedStations, observations: importedObs }) => {
    setStations(importedStations);
    setObservations(importedObs);
    setShowImport(false);
    toast({ title: 'CSV Imported', description: `${importedStations.length} stations loaded from file` });
  };

  const updateForm = (field, value) => setForm((p) => ({ ...p, [field]: value }));

  const updateStation = (index, field, value) => {
    setStations((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addStation = () => {
    const nextLetter = String.fromCharCode(65 + stations.length);
    setStations((p) => [...p, { ...EMPTY_STATION, stationName: nextLetter }]);
    // Auto-add observation for new station
    if (stations.length > 0) {
      const lastStation = stations[stations.length - 1].stationName;
      const nextName = String.fromCharCode(65 + stations.length);
      setObservations((p) => [
        ...p,
        { ...EMPTY_OBSERVATION, fromStation: lastStation, toStation: nextName },
      ]);
    }
  };

  const removeStation = (index) => {
    if (stations.length <= 2) return;
    const removed = stations[index].stationName;
    setStations((p) => p.filter((_, i) => i !== index));
    setObservations((p) =>
      p.filter((o) => o.fromStation !== removed && o.toStation !== removed)
    );
  };

  const updateObservation = (index, field, value) => {
    setObservations((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addObservation = () => {
    setObservations((p) => [...p, { ...EMPTY_OBSERVATION }]);
  };

  const removeObservation = (index) => {
    if (observations.length <= 1) return;
    setObservations((p) => p.filter((_, i) => i !== index));
  };

  // Live preview effect
  React.useEffect(() => {
    const runPreview = async () => {
      const validStations = stations.filter((s) => s.stationName.trim() && s.easting !== '' && s.northing !== '');
      const validObs = observations.filter((o) => o.fromStation.trim() && o.toStation.trim() && (o.horizontalDistance !== '' || o.slopeDistance !== ''));
      
      if (validStations.length >= 1 && validObs.length >= 1) {
        setCalculatingPreview(true);
        try {
          const cleanedStations = stations.map((s) => ({
            ...s,
            northing: s.northing !== '' ? Number(s.northing) : undefined,
            easting: s.easting !== '' ? Number(s.easting) : undefined,
            elevation: s.elevation !== '' ? Number(s.elevation) : undefined,
          }));

          const cleanedObs = observations.map((o) => ({
            ...o,
            horizontalAngle: o.horizontalAngle !== '' ? Number(o.horizontalAngle) : undefined,
            azimuth: o.azimuth !== '' ? Number(o.azimuth) : undefined,
            horizontalDistance: o.horizontalDistance !== '' ? Number(o.horizontalDistance) : undefined,
            slopeDistance: o.slopeDistance !== '' ? Number(o.slopeDistance) : undefined,
          }));

          const res = await calculateTraverse({
            stations: cleanedStations,
            observations: cleanedObs,
            traverseType: form.traverseType,
            angleUnit: form.angleUnit,
            distanceUnit: form.distanceUnit,
            adjustmentMethod: form.adjustmentMethod,
            coordinateSystem: form.coordinateSystem,
          });

          if (res.success && res.data.calculatedCoordinates) {
            setPreviewCoords(res.data.calculatedCoordinates);
          } else {
            setPreviewCoords([]);
          }
        } catch (e) {
          // ignore preview errors quietly
          setPreviewCoords([]);
        } finally {
          setCalculatingPreview(false);
        }
      } else {
        setPreviewCoords([]);
      }
    };

    // Debounce preview calculation to avoid spamming the backend while typing
    const timeoutId = setTimeout(() => {
      runPreview();
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [stations, observations, form.traverseType, form.angleUnit, form.adjustmentMethod]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast({ title: 'Error', description: 'Please enter a traverse name.', variant: 'destructive' });
      return;
    }

    if (!form.projectId) {
      toast({ title: 'Project required', description: 'Please select a project before saving the traverse.', variant: 'destructive' });
      return;
    }

    const validStations = stations.filter((s) => s.stationName.trim());
    const validObs = observations.filter((o) => o.fromStation.trim() && o.toStation.trim());

    if (validStations.length < 2) {
      toast({ title: 'Error', description: 'At least 2 stations are required.', variant: 'destructive' });
      return;
    }

    if (validObs.length < 1) {
      toast({ title: 'Error', description: 'At least 1 observation is required.', variant: 'destructive' });
      return;
    }

    // Clean numeric fields
    const cleanedStations = validStations.map((s) => ({
      ...s,
      northing: s.northing !== '' ? Number(s.northing) : undefined,
      easting: s.easting !== '' ? Number(s.easting) : undefined,
      elevation: s.elevation !== '' ? Number(s.elevation) : undefined,
      instrumentHeight: s.instrumentHeight !== '' ? Number(s.instrumentHeight) : 0,
    }));

    const cleanedObs = validObs.map((o) => ({
      ...o,
      horizontalAngle: o.horizontalAngle !== '' ? Number(o.horizontalAngle) : undefined,
      azimuth: o.azimuth !== '' ? Number(o.azimuth) : undefined,
      horizontalDistance: o.horizontalDistance !== '' ? Number(o.horizontalDistance) : undefined,
      slopeDistance: o.slopeDistance !== '' ? Number(o.slopeDistance) : undefined,
      zenithAngle: o.zenithAngle !== '' ? Number(o.zenithAngle) : undefined,
      targetHeight: o.targetHeight !== '' ? Number(o.targetHeight) : 0,
    }));

    try {
      setSaving(true);
      await createTraverseSurvey({
        ...form,
        stations: cleanedStations,
        observations: cleanedObs,
      });
      toast({ title: 'Success', description: 'Traverse survey created and calculated!' });
      navigate('/traverse');
    } catch (err) {
      toast({
        title: 'Error',
        description: err.message || 'Failed to create traverse',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 space-y-6 pb-10 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Route className="text-yellow-500" size={24} />
              New Traverse Survey
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Enter stations, observations, and the survey will be calculated automatically
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" className="gap-2" onClick={() => setShowImport(v => !v)}>
              <Upload size={16} /> Import CSV
            </Button>
            <div className="relative group">
              <Button type="button" variant="outline" className="gap-2">
                <Database size={16} /> Load Sample Data
              </Button>
              <div className="absolute right-0 top-full mt-1 w-56 bg-white border rounded-lg shadow-lg z-50 hidden group-hover:block">
                {Object.entries(SAMPLE_DATA).map(([key, sample]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => loadSampleData(key)}
                    className="block w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
            <Button variant="outline" onClick={() => navigate('/traverse')}>
              <ArrowLeft size={16} className="mr-2" /> Back
            </Button>
          </div>
        </div>

        {/* CSV Import Panel */}
        {showImport && (
          <Card className="border-yellow-200 bg-yellow-50/40">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Upload size={14} className="text-yellow-500" />
                Import from Total Station CSV
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ImportCSV onImport={handleCSVImport} />
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Metadata */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Info size={16} className="text-yellow-500" />
                Survey Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Survey Name *</label>
                  <Input
                    value={form.name}
                    onChange={(e) => updateForm('name', e.target.value)}
                    placeholder="e.g. Main Road Traverse"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Date</label>
                  <Input
                    type="date"
                    value={form.date}
                    onChange={(e) => updateForm('date', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Location</label>
                  <div className="flex gap-1.5">
                    <Input
                      value={form.location}
                      onChange={(e) => updateForm('location', e.target.value)}
                      placeholder="e.g. Nairobi CBD"
                    />
                    <Button
                      type="button" variant="outline" size="icon"
                      onClick={handleGpsLocation} disabled={gpsLoading}
                      title="Auto-detect my location"
                      className="flex-shrink-0"
                    >
                      {gpsLoading ? <Loader2 size={14} className="animate-spin" /> : <Navigation size={14} />}
                    </Button>
                  </div>

                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Surveyor</label>
                  <Input
                    value={form.surveyor}
                    onChange={(e) => updateForm('surveyor', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Traverse Type</label>
                  <Select value={form.traverseType} onValueChange={(v) => updateForm('traverseType', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open Traverse</SelectItem>
                      <SelectItem value="closed">Closed Traverse</SelectItem>
                      <SelectItem value="loop">Loop Traverse</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Adjustment Method</label>
                  <Select value={form.adjustmentMethod} onValueChange={(v) => updateForm('adjustmentMethod', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="compass">Compass (Bowditch)</SelectItem>
                      <SelectItem value="transit">Transit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Angle Unit</label>
                  <Select value={form.angleUnit} onValueChange={(v) => updateForm('angleUnit', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="degree">Degrees</SelectItem>
                      <SelectItem value="gon">Gons (Grads)</SelectItem>
                      <SelectItem value="radian">Radians</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Distance Unit</label>
                  <Select value={form.distanceUnit} onValueChange={(v) => updateForm('distanceUnit', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="meter">Meters</SelectItem>
                      <SelectItem value="feet">Feet</SelectItem>
                      <SelectItem value="yard">Yards</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Coordinate System</label>
                  <Select value={form.coordinateSystem} onValueChange={(v) => updateForm('coordinateSystem', v)}>
                    <SelectTrigger><SelectValue placeholder="Select system..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="local">Local Grid (No Map)</SelectItem>
                      <SelectItem value="EPSG:32736">UTM Zone 36S</SelectItem>
                      <SelectItem value="EPSG:32737">UTM Zone 37S</SelectItem>
                      <SelectItem value="EPSG:32636">UTM Zone 36N</SelectItem>
                      <SelectItem value="EPSG:32637">UTM Zone 37N</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Project <span className="text-red-500">*</span></label>
                  <Select value={form.projectId} onValueChange={(v) => updateForm('projectId', v)}>
                    <SelectTrigger className={!form.projectId ? 'border-amber-300' : ''}>
                      <SelectValue placeholder="Select a project..." />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.length === 0 ? (
                        <SelectItem value="__none__" disabled>No projects — create one first</SelectItem>
                      ) : (
                        projects.map((p) => (
                          <SelectItem key={p._id} value={p._id}>{p.name}</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {!form.projectId && <p className="text-xs text-amber-600">Required — surveys must belong to a project</p>}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Stations */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Target size={16} className="text-yellow-500" />
                  Stations ({stations.length})
                </CardTitle>
                <Button type="button" variant="outline" size="sm" onClick={addStation}>
                  <Plus size={14} className="mr-1" /> Add
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-500 border-b">
                      <th className="pb-2 pr-2">Name</th>
                      <th className="pb-2 pr-2">Type</th>
                      <th className="pb-2 pr-2">Easting</th>
                      <th className="pb-2 pr-2">Northing</th>
                      <th className="pb-2 pr-2">Elevation</th>
                      <th className="pb-2 pr-2">Known?</th>
                      <th className="pb-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {stations.map((station, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="py-2 pr-2">
                          <Input
                            value={station.stationName}
                            onChange={(e) => updateStation(i, 'stationName', e.target.value)}
                            className="w-20 h-8 text-xs"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <select
                            value={station.stationType}
                            onChange={(e) => updateStation(i, 'stationType', e.target.value)}
                            className="h-8 text-xs border rounded px-1"
                          >
                            <option value="control">Control</option>
                            <option value="traverse">Traverse</option>
                            <option value="sideshot">Sideshot</option>
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            step="any"
                            value={station.easting}
                            onChange={(e) => updateStation(i, 'easting', e.target.value)}
                            placeholder="E"
                            className="w-28 h-8 text-xs"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            step="any"
                            value={station.northing}
                            onChange={(e) => updateStation(i, 'northing', e.target.value)}
                            placeholder="N"
                            className="w-28 h-8 text-xs"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            step="any"
                            value={station.elevation}
                            onChange={(e) => updateStation(i, 'elevation', e.target.value)}
                            placeholder="H"
                            className="w-24 h-8 text-xs"
                          />
                        </td>
                        <td className="py-2 pr-2 text-center">
                          <input
                            type="checkbox"
                            checked={station.isKnownPoint}
                            onChange={(e) => updateStation(i, 'isKnownPoint', e.target.checked)}
                            className="accent-yellow-500"
                          />
                        </td>
                        <td className="py-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeStation(i)}
                            disabled={stations.length <= 2}
                            className="h-7 w-7"
                          >
                            <Trash2 size={14} className="text-red-400" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Observations */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Compass size={16} className="text-yellow-500" />
                  Observations ({observations.length})
                </CardTitle>
                <Button type="button" variant="outline" size="sm" onClick={addObservation}>
                  <Plus size={14} className="mr-1" /> Add
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-500 border-b">
                      <th className="pb-2 pr-2">From</th>
                      <th className="pb-2 pr-2">To</th>
                      <th className="pb-2 pr-2">Angle (°)</th>
                      <th className="pb-2 pr-2">Azimuth (°)</th>
                      <th className="pb-2 pr-2">H. Distance</th>
                      <th className="pb-2 pr-2">S. Distance</th>
                      <th className="pb-2 pr-2">Zenith</th>
                      <th className="pb-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {observations.map((obs, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="py-2 pr-2">
                          <select
                            value={obs.fromStation}
                            onChange={(e) => updateObservation(i, 'fromStation', e.target.value)}
                            className="h-8 text-xs border rounded px-1 w-20"
                          >
                            <option value="">--</option>
                            {stations.map((s) => (
                              <option key={s.stationName} value={s.stationName}>
                                {s.stationName}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <select
                            value={obs.toStation}
                            onChange={(e) => updateObservation(i, 'toStation', e.target.value)}
                            className="h-8 text-xs border rounded px-1 w-20"
                          >
                            <option value="">--</option>
                            {stations.map((s) => (
                              <option key={s.stationName} value={s.stationName}>
                                {s.stationName}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            step="any"
                            value={obs.horizontalAngle}
                            onChange={(e) => updateObservation(i, 'horizontalAngle', e.target.value)}
                            className="w-24 h-8 text-xs"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            step="any"
                            value={obs.azimuth}
                            onChange={(e) => updateObservation(i, 'azimuth', e.target.value)}
                            className="w-24 h-8 text-xs"
                            placeholder={i === 0 ? 'Start az.' : ''}
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            step="any"
                            value={obs.horizontalDistance}
                            onChange={(e) => updateObservation(i, 'horizontalDistance', e.target.value)}
                            className="w-24 h-8 text-xs"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            step="any"
                            value={obs.slopeDistance}
                            onChange={(e) => updateObservation(i, 'slopeDistance', e.target.value)}
                            className="w-24 h-8 text-xs"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="number"
                            step="any"
                            value={obs.zenithAngle}
                            onChange={(e) => updateObservation(i, 'zenithAngle', e.target.value)}
                            className="w-24 h-8 text-xs"
                          />
                        </td>
                        <td className="py-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeObservation(i)}
                            disabled={observations.length <= 1}
                            className="h-7 w-7"
                          >
                            <Trash2 size={14} className="text-red-400" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Map Preview */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Map size={16} className="text-yellow-500" />
                  Live Map Preview
                </CardTitle>
                {calculatingPreview && <Loader2 size={16} className="text-gray-400 animate-spin" />}
              </div>
            </CardHeader>
            <CardContent>
              {previewCoords.length > 0 ? (
                <TraversePlot stations={stations} calculatedCoords={previewCoords} coordinateSystem={form.coordinateSystem} />
              ) : (
                <div className="flex flex-col items-center justify-center p-12 bg-gray-50 rounded border border-dashed text-gray-400">
                  <Map size={32} className="mb-2 opacity-50" />
                  <p className="text-sm">Enter coordinates and distances to see preview</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Info callout */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="py-4 flex items-start gap-3">
              <Info size={20} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800 space-y-2">
                <p className="font-semibold text-base">How Live Preview Works</p>
                <p>
                  As you enter your <strong>Stations</strong> and <strong>Observations</strong>, the system quietly calculates the traverse path in the background. It waits 500ms after you stop typing to prevent lag.
                </p>
                <ul className="list-disc list-inside space-y-1 ml-1 text-blue-750">
                  <li>You must have at least <strong>1 known Control Station</strong> with coordinates (Easting/Northing).</li>
                  <li>You need at least <strong>1 Observation</strong> (Angle and Distance) connecting two valid stations.</li>
                  <li>The preview runs the exact same complex math (Bowditch/Transit) as a real survey, but <strong>does not save anything</strong> to the database until you hit 'Save & Calculate'.</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex items-center gap-3">
            <Button
              type="submit"
              disabled={saving}
              className="bg-yellow-500 hover:bg-yellow-600 text-white"
            >
              {saving ? (
                <Loader2 size={16} className="mr-2 animate-spin" />
              ) : (
                <Save size={16} className="mr-2" />
              )}
              Save & Calculate
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/traverse')}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default NewTraverse;
