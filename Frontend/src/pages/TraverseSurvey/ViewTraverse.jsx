import React, { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { getTraverseSurvey } from '@/services/traverseService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import {
  Route,
  ArrowLeft,
  Calendar,
  MapPin,
  User,
  Target,
  Compass,
  Loader2,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  Map,
  Download,
  FileJson,
  FileText,
  SquareAsterisk,
} from 'lucide-react';
import TraversePlot from './TraversePlot';
import proj4 from 'proj4';

// Proj4 defs
proj4.defs('EPSG:32736', '+proj=utm +zone=36 +south +datum=WGS84 +units=m +no_defs');
proj4.defs('EPSG:32737', '+proj=utm +zone=37 +south +datum=WGS84 +units=m +no_defs');
proj4.defs('EPSG:32636', '+proj=utm +zone=36 +datum=WGS84 +units=m +no_defs');
proj4.defs('EPSG:32637', '+proj=utm +zone=37 +datum=WGS84 +units=m +no_defs');

const TYPE_LABELS = { open: 'Open Traverse', closed: 'Closed Traverse', loop: 'Loop Traverse' };
const ADJ_LABELS = { none: 'None', compass: 'Compass (Bowditch)', transit: 'Transit', leastSquares: 'Least Squares', crandall: 'Crandall' };
const UNIT_LABELS = { degree: '°', gon: 'gon', radian: 'rad' };

// ── Utility: compute bearing from two stations ──────────────────────────
function computeBearing(e1, n1, e2, n2) {
  const dE = e2 - e1;
  const dN = n2 - n1;
  let bearing = Math.atan2(dE, dN) * (180 / Math.PI);
  if (bearing < 0) bearing += 360;
  return bearing;
}

function toBearingStr(deg) {
  if (deg == null || isNaN(deg)) return '—';
  const d = Math.floor(deg);
  const mf = (deg - d) * 60;
  const m = Math.floor(mf);
  const s = Math.round((mf - m) * 60);
  return `${String(d).padStart(3, '0')}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}"`;
}

// ── Utility: Shoelace area (signed, returns m²) ─────────────────────────
function shoelaceArea(stations) {
  const pts = stations.filter(s => s.easting != null && s.northing != null);
  if (pts.length < 3) return null;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    sum += pts[i].easting * pts[j].northing;
    sum -= pts[j].easting * pts[i].northing;
  }
  return Math.abs(sum) / 2;
}

// ── Export: CSV ─────────────────────────────────────────────────────────
function exportCSV(survey) {
  const stations = survey.stations || [];
  const rows = [
    ['Station', 'Type', 'Easting', 'Northing', 'Elevation', 'Known', 'Bearing_to_next'],
    ...stations.map((s, i) => {
      const next = stations[i + 1];
      const bearing = (next && s.easting != null && next.easting != null)
        ? computeBearing(s.easting, s.northing, next.easting, next.northing).toFixed(4)
        : '';
      return [
        s.stationName, s.stationType,
        s.easting != null ? s.easting.toFixed(3) : '',
        s.northing != null ? s.northing.toFixed(3) : '',
        s.elevation != null ? s.elevation.toFixed(3) : '',
        s.isKnownPoint ? 'Yes' : 'No',
        bearing,
      ];
    }),
  ];
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${survey.name.replace(/\s+/g, '_')}_stations.csv`;
  a.click();
}

// ── Export: GeoJSON ─────────────────────────────────────────────────────
function exportGeoJSON(survey) {
  const stations = survey.stations || [];
  const crs = survey.coordinateSystem || 'local';

  const toLatLng = (e, n) => {
    if (crs !== 'local' && proj4.defs(crs)) {
      try {
        const [lng, lat] = proj4(crs, 'EPSG:4326', [e, n]);
        return [lng, lat];
      } catch {/* fallback */}
    }
    return [e, n]; // raw if local
  };

  const features = stations
    .filter(s => s.easting != null && s.northing != null)
    .map(s => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLatLng(s.easting, s.northing) },
      properties: {
        name: s.stationName, type: s.stationType, elevation: s.elevation,
        easting: s.easting, northing: s.northing, isKnown: s.isKnownPoint,
      },
    }));

  const lineCoords = stations
    .filter(s => s.easting != null && s.northing != null)
    .map(s => toLatLng(s.easting, s.northing));

  if (lineCoords.length > 1) {
    features.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: lineCoords },
      properties: { name: `${survey.name} — Traverse Path`, crs },
    });
  }

  const geojson = { type: 'FeatureCollection', name: survey.name, features };
  const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${survey.name.replace(/\s+/g, '_')}.geojson`;
  a.click();
}

// ── Export: PDF ─────────────────────────────────────────────────────────
async function exportPDF(survey, area, angularMisclosure) {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const closure = survey.closure || {};
  const dateStr = survey.date ? format(new Date(survey.date), 'dd MMM yyyy') : '—';

  // Header
  doc.setFillColor(234, 179, 8);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('TRAVERSE SURVEY REPORT', 14, 14);

  // Metadata
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  let y = 30;
  const meta = [
    ['Survey Name:', survey.name],
    ['Location:', survey.location || '—'],
    ['Surveyor:', survey.surveyor || '—'],
    ['Date:', dateStr],
    ['Type:', TYPE_LABELS[survey.traverseType] || survey.traverseType],
    ['CRS:', survey.coordinateSystem || 'Local Grid'],
    ['Adjustment:', ADJ_LABELS[survey.adjustmentMethod] || 'None'],
  ];
  meta.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, 14, y);
    doc.setFont('helvetica', 'normal');
    doc.text(String(value), 60, y);
    y += 6;
  });

  // Closure KPIs
  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Closure Summary', 14, y);
  y += 2;
  autoTable(doc, {
    startY: y,
    head: [['Metric', 'Value']],
    body: [
      ['Linear Error', closure.linearError != null ? closure.linearError.toFixed(4) + ' m' : '—'],
      ['Precision Ratio', closure.precisionRatio || '—'],
      ['Total Distance', closure.totalDistance != null ? closure.totalDistance.toFixed(3) + ' m' : '—'],
      ['Angular Misclosure', angularMisclosure != null ? angularMisclosure.toFixed(4) + '°' : '—'],
      ['Enclosed Area', area != null ? `${area.toFixed(2)} m² (${(area / 10000).toFixed(4)} ha)` : 'N/A'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [234, 179, 8], textColor: 255 },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  // Stations table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Stations', 14, doc.lastAutoTable.finalY + 10);
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 13,
    head: [['Station', 'Type', 'Easting', 'Northing', 'Elevation', 'Known']],
    body: (survey.stations || []).map(s => [
      s.stationName, s.stationType,
      s.easting != null ? s.easting.toFixed(3) : '—',
      s.northing != null ? s.northing.toFixed(3) : '—',
      s.elevation != null ? s.elevation.toFixed(3) : '—',
      s.isKnownPoint ? 'Yes' : 'No',
    ]),
    theme: 'striped',
    headStyles: { fillColor: [234, 179, 8], textColor: 255 },
    styles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  // Observations table
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Observations', 14, 20);
  autoTable(doc, {
    startY: 24,
    head: [['From', 'To', 'H. Angle', 'Azimuth', 'H. Distance', 'Zenith']],
    body: (survey.observations || []).map(o => [
      o.fromStation, o.toStation,
      o.horizontalAngle != null ? o.horizontalAngle.toFixed(4) : '—',
      o.azimuth != null ? o.azimuth.toFixed(4) : '—',
      o.horizontalDistance != null ? o.horizontalDistance.toFixed(3) : '—',
      o.zenithAngle != null ? o.zenithAngle.toFixed(4) : '—',
    ]),
    theme: 'striped',
    headStyles: { fillColor: [234, 179, 8], textColor: 255 },
    styles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  // Footer
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Page ${i} of ${pageCount} — Generated by Surveyor App`, 14, 290);
  }

  doc.save(`${survey.name.replace(/\s+/g, '_')}_report.pdf`);
}

const ViewTraverse = () => {
  const { traverseId } = useParams();
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ['traverse-survey', traverseId],
    queryFn: () => getTraverseSurvey(traverseId),
    enabled: !!traverseId,
  });

  const survey = data?.data;

  // ── Derived calculations ─────────────────────────────────────────────
  const area = useMemo(() => {
    if (!survey) return null;
    if (survey.traverseType === 'closed' || survey.traverseType === 'loop') {
      return shoelaceArea(survey.stations || []);
    }
    return null;
  }, [survey]);

  const bearings = useMemo(() => {
    if (!survey?.stations) return {};
    const map = {};
    const sta = survey.stations;
    for (let i = 0; i < sta.length - 1; i++) {
      const s = sta[i]; const n = sta[i + 1];
      if (s.easting != null && n.easting != null) {
        map[s.stationName] = computeBearing(s.easting, s.northing, n.easting, n.northing);
      }
    }
    return map;
  }, [survey]);

  const angularMisclosure = useMemo(() => {
    if (!survey) return null;
    const closure = survey.closure || {};
    return closure.angularError ?? null;
  }, [survey]);

  // QC linear accuracy: PASS if 1:5000 or better
  const qcAccuracy = useMemo(() => {
    if (!survey) return null;
    const closure = survey.closure || {};
    if (closure.relativeAccuracy == null) return null;
    return closure.relativeAccuracy;
  }, [survey]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-[60vh]">
          <Loader2 className="h-10 w-10 animate-spin text-yellow-500" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !survey) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <AlertTriangle className="h-12 w-12 text-red-500 mb-3" />
          <p className="font-medium text-gray-800">
            {error ? 'Failed to load traverse' : 'Traverse not found'}
          </p>
          <Button onClick={() => navigate('/traverse')} variant="outline" className="mt-4">
            <ArrowLeft size={16} className="mr-2" /> Back to List
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const closure = survey.closure || {};
  const isGoodPrecision = closure.relativeAccuracy && closure.relativeAccuracy < 0.001;

  return (
    <DashboardLayout>
      <div className="p-4 space-y-6 pb-10 max-w-6xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Route className="text-yellow-500" size={24} />
                {survey.name}
              </h1>
              <Badge className="bg-blue-100 text-blue-800">
                {TYPE_LABELS[survey.traverseType] || survey.traverseType}
              </Badge>
              {survey.isAdjusted && <Badge className="bg-green-100 text-green-800">Adjusted</Badge>}
              {qcAccuracy != null && (
                <Badge className={qcAccuracy < 0.0002 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                  QC: {qcAccuracy === 0 || (1/qcAccuracy) > 1000000 ? 'PASS (Perfect)' : qcAccuracy < 0.0002 ? `PASS 1:${Math.round(1/qcAccuracy).toLocaleString()}` : `FAIL 1:${Math.round(1/qcAccuracy).toLocaleString()}`}
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-gray-500">
              {survey.location && <span className="flex items-center gap-1"><MapPin size={14} /> {survey.location}</span>}
              {survey.surveyor && <span className="flex items-center gap-1"><User size={14} /> {survey.surveyor}</span>}
              <span className="flex items-center gap-1">
                <Calendar size={14} />
                {format(new Date(survey.date || survey.createdAt), 'dd MMM yyyy')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => exportCSV(survey)}>
              <Download size={14} className="mr-1" /> CSV
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportGeoJSON(survey)}>
              <FileJson size={14} className="mr-1" /> GeoJSON
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportPDF(survey, area, angularMisclosure)}>
              <FileText size={14} className="mr-1" /> PDF Report
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/traverse')}>
              <ArrowLeft size={16} className="mr-1" /> Back
            </Button>
          </div>
        </div>

        {/* Closure KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-yellow-500">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-gray-500 uppercase">Linear Error</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {closure.linearError != null ? closure.linearError.toFixed(4) : '—'}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{survey.distanceUnit || 'meter'}s</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-gray-500 uppercase">Precision Ratio</p>
              <p className="text-2xl font-bold text-gray-900 mt-1 flex items-center gap-1">
                {closure.precisionRatio || '—'}
                {isGoodPrecision && <CheckCircle size={16} className="text-green-500" />}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{isGoodPrecision ? 'Good precision' : 'Check data'}</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-gray-500 uppercase">Total Distance</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {closure.totalDistance != null ? closure.totalDistance.toFixed(3) : '—'}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{survey.distanceUnit || 'meter'}s</p>
            </CardContent>
          </Card>

          {area != null ? (
            <Card className="border-l-4 border-l-orange-500">
              <CardContent className="pt-4 pb-4">
                <p className="text-xs font-medium text-gray-500 uppercase">Enclosed Area</p>
                <p className="text-xl font-bold text-gray-900 mt-1">{(area / 10000).toFixed(4)} ha</p>
                <p className="text-xs text-gray-400 mt-0.5">{area.toFixed(2)} m²</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-l-4 border-l-purple-500">
              <CardContent className="pt-4 pb-4">
                <p className="text-xs font-medium text-gray-500 uppercase">Adjustment</p>
                <p className="text-lg font-bold text-gray-900 mt-1">{ADJ_LABELS[survey.adjustmentMethod] || 'None'}</p>
                <p className="text-xs text-gray-400 mt-0.5">CRS: {survey.coordinateSystem || 'local'}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Map Preview */}
        {survey.stations && survey.stations.some(s => s.easting != null && s.northing != null) && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Map size={16} className="text-yellow-500" />
                Traverse Map Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TraversePlot stations={survey.stations} coordinateSystem={survey.coordinateSystem} />
            </CardContent>
          </Card>
        )}

        {/* Closure Details */}
        {(closure.closureEasting != null || closure.closureNorthing != null) && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Info size={16} className="text-yellow-500" /> Closure Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-500 text-xs">Closure Easting (ΔE)</p>
                  <p className="font-medium font-mono">{closure.closureEasting?.toFixed(4) ?? '—'}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">Closure Northing (ΔN)</p>
                  <p className="font-medium font-mono">{closure.closureNorthing?.toFixed(4) ?? '—'}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">Angular Misclosure</p>
                  <p className={`font-medium font-mono ${Math.abs(angularMisclosure) < 0.01 ? 'text-green-600' : Math.abs(angularMisclosure) < 0.1 ? 'text-amber-600' : 'text-red-600'}`}>
                    {angularMisclosure != null ? `${angularMisclosure.toFixed(4)}${UNIT_LABELS[survey.angleUnit] || '°'}` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">Relative Accuracy</p>
                  <p className="font-medium font-mono">{closure.relativeAccuracy != null ? closure.relativeAccuracy.toFixed(6) : '—'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stations Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Target size={16} className="text-yellow-500" />
                Stations ({survey.stations?.length || 0})
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="text-left text-xs text-gray-500 border-b bg-gray-50">
                    <th className="py-2 px-3 sticky left-0 bg-gray-50">Station</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Easting</th>
                    <th className="py-2 px-3">Northing</th>
                    <th className="py-2 px-3">Elevation</th>
                    <th className="py-2 px-3">Bearing →Next</th>
                    <th className="py-2 px-3">Known</th>
                  </tr>
                </thead>
                <tbody>
                  {(survey.stations || []).map((station, i) => (
                    <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="py-2 px-3 font-medium sticky left-0 bg-white">{station.stationName}</td>
                      <td className="py-2 px-3">
                        <Badge variant="outline" className="text-xs capitalize">{station.stationType}</Badge>
                      </td>
                      <td className="py-2 px-3 font-mono">{station.easting != null ? station.easting.toFixed(3) : '—'}</td>
                      <td className="py-2 px-3 font-mono">{station.northing != null ? station.northing.toFixed(3) : '—'}</td>
                      <td className="py-2 px-3 font-mono">{station.elevation != null ? station.elevation.toFixed(3) : '—'}</td>
                      <td className="py-2 px-3 font-mono text-xs text-gray-600">
                        {bearings[station.stationName] != null ? toBearingStr(bearings[station.stationName]) : '—'}
                      </td>
                      <td className="py-2 px-3">
                        {station.isKnownPoint
                          ? <CheckCircle size={16} className="text-green-500" />
                          : <XCircle size={16} className="text-gray-300" />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Observations Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Compass size={16} className="text-yellow-500" />
              Observations ({survey.observations?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[700px]">
                <thead>
                  <tr className="text-left text-xs text-gray-500 border-b bg-gray-50">
                    <th className="py-2 px-3 sticky left-0 bg-gray-50">From</th>
                    <th className="py-2 px-3">To</th>
                    <th className="py-2 px-3">H. Angle</th>
                    <th className="py-2 px-3">Azimuth</th>
                    <th className="py-2 px-3">H. Distance</th>
                    <th className="py-2 px-3">S. Distance</th>
                    <th className="py-2 px-3">Zenith</th>
                  </tr>
                </thead>
                <tbody>
                  {(survey.observations || []).map((obs, i) => (
                    <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="py-2 px-3 font-medium sticky left-0 bg-white">{obs.fromStation}</td>
                      <td className="py-2 px-3 font-medium">{obs.toStation}</td>
                      <td className="py-2 px-3 font-mono">{obs.horizontalAngle != null ? obs.horizontalAngle.toFixed(4) : '—'}</td>
                      <td className="py-2 px-3 font-mono">{obs.azimuth != null ? obs.azimuth.toFixed(4) : '—'}</td>
                      <td className="py-2 px-3 font-mono">{obs.horizontalDistance != null ? obs.horizontalDistance.toFixed(3) : '—'}</td>
                      <td className="py-2 px-3 font-mono">{obs.slopeDistance != null ? obs.slopeDistance.toFixed(3) : '—'}</td>
                      <td className="py-2 px-3 font-mono">{obs.zenithAngle != null ? obs.zenithAngle.toFixed(4) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ViewTraverse;
