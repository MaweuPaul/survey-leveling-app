import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { getTraverseSurvey } from '@/services/traverseService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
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
  Ruler,
  Map,
} from 'lucide-react';
import TraversePlot from './TraversePlot';

const TYPE_LABELS = { open: 'Open Traverse', closed: 'Closed Traverse', loop: 'Loop Traverse' };
const ADJ_LABELS = { none: 'None', compass: 'Compass (Bowditch)', transit: 'Transit', leastSquares: 'Least Squares', crandall: 'Crandall' };
const UNIT_LABELS = { degree: '°', gon: 'gon', radian: 'rad' };

const ViewTraverse = () => {
  const { traverseId } = useParams();
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ['traverse-survey', traverseId],
    queryFn: () => getTraverseSurvey(traverseId),
    enabled: !!traverseId,
  });

  const survey = data?.data;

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
          <Button
            onClick={() => navigate('/traverse')}
            variant="outline"
            className="mt-4"
          >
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Route className="text-yellow-500" size={24} />
                {survey.name}
              </h1>
              <Badge className="bg-blue-100 text-blue-800">
                {TYPE_LABELS[survey.traverseType] || survey.traverseType}
              </Badge>
              {survey.isAdjusted && (
                <Badge className="bg-green-100 text-green-800">Adjusted</Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-gray-500">
              {survey.location && (
                <span className="flex items-center gap-1">
                  <MapPin size={14} /> {survey.location}
                </span>
              )}
              {survey.surveyor && (
                <span className="flex items-center gap-1">
                  <User size={14} /> {survey.surveyor}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar size={14} />
                {format(new Date(survey.date || survey.createdAt), 'dd MMM yyyy')}
              </span>
            </div>
          </div>
          <Button variant="outline" onClick={() => navigate('/traverse')}>
            <ArrowLeft size={16} className="mr-2" /> Back
          </Button>
        </div>

        {/* Closure Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-yellow-500">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-gray-500 uppercase">Linear Error</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {closure.linearError != null ? closure.linearError.toFixed(4) : '—'}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {survey.distanceUnit || 'meter'}s
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-gray-500 uppercase">Precision Ratio</p>
              <p className="text-2xl font-bold text-gray-900 mt-1 flex items-center gap-1">
                {closure.precisionRatio || '—'}
                {isGoodPrecision && <CheckCircle size={16} className="text-green-500" />}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {isGoodPrecision ? 'Good precision' : 'Check data'}
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-gray-500 uppercase">Total Distance</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {closure.totalDistance != null ? closure.totalDistance.toFixed(3) : '—'}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {survey.distanceUnit || 'meter'}s
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs font-medium text-gray-500 uppercase">Adjustment</p>
              <p className="text-lg font-bold text-gray-900 mt-1">
                {ADJ_LABELS[survey.adjustmentMethod] || 'None'}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                Angles: {survey.angleUnit || 'degree'} &bull; CRS: {survey.coordinateSystem || 'local'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Traverse Plot Preview */}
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
                <Info size={16} className="text-yellow-500" />
                Closure Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-500 text-xs">Closure Easting (ΔE error)</p>
                  <p className="font-medium">{closure.closureEasting?.toFixed(4) ?? '—'}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">Closure Northing (ΔN error)</p>
                  <p className="font-medium">{closure.closureNorthing?.toFixed(4) ?? '—'}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">Angular Error</p>
                  <p className="font-medium">
                    {closure.angularError != null
                      ? `${closure.angularError.toFixed(4)}${UNIT_LABELS[survey.angleUnit] || '°'}`
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">Relative Accuracy</p>
                  <p className="font-medium">
                    {closure.relativeAccuracy != null
                      ? closure.relativeAccuracy.toFixed(6)
                      : '—'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stations Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Target size={16} className="text-yellow-500" />
              Stations ({survey.stations?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 border-b bg-gray-50">
                    <th className="py-2 px-3">Station</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Easting</th>
                    <th className="py-2 px-3">Northing</th>
                    <th className="py-2 px-3">Elevation</th>
                    <th className="py-2 px-3">Known</th>
                  </tr>
                </thead>
                <tbody>
                  {(survey.stations || []).map((station, i) => (
                    <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="py-2 px-3 font-medium">{station.stationName}</td>
                      <td className="py-2 px-3">
                        <Badge variant="outline" className="text-xs capitalize">
                          {station.stationType}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 font-mono">
                        {station.easting != null ? station.easting.toFixed(3) : '—'}
                      </td>
                      <td className="py-2 px-3 font-mono">
                        {station.northing != null ? station.northing.toFixed(3) : '—'}
                      </td>
                      <td className="py-2 px-3 font-mono">
                        {station.elevation != null ? station.elevation.toFixed(3) : '—'}
                      </td>
                      <td className="py-2 px-3">
                        {station.isKnownPoint ? (
                          <CheckCircle size={16} className="text-green-500" />
                        ) : (
                          <XCircle size={16} className="text-gray-300" />
                        )}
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
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 border-b bg-gray-50">
                    <th className="py-2 px-3">From</th>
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
                      <td className="py-2 px-3 font-medium">{obs.fromStation}</td>
                      <td className="py-2 px-3 font-medium">{obs.toStation}</td>
                      <td className="py-2 px-3 font-mono">
                        {obs.horizontalAngle != null ? obs.horizontalAngle.toFixed(4) : '—'}
                      </td>
                      <td className="py-2 px-3 font-mono">
                        {obs.azimuth != null ? obs.azimuth.toFixed(4) : '—'}
                      </td>
                      <td className="py-2 px-3 font-mono">
                        {obs.horizontalDistance != null ? obs.horizontalDistance.toFixed(3) : '—'}
                      </td>
                      <td className="py-2 px-3 font-mono">
                        {obs.slopeDistance != null ? obs.slopeDistance.toFixed(3) : '—'}
                      </td>
                      <td className="py-2 px-3 font-mono">
                        {obs.zenithAngle != null ? obs.zenithAngle.toFixed(4) : '—'}
                      </td>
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
