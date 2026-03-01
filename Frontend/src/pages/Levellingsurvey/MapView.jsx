import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
  LayersControl,
  ZoomControl,
} from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { getSurveys } from '@/services/surveyService';
import { getTraverseSurveys } from '@/services/traverseService';
import {
  Loader2,
  Search,
  MapPin,
  Layers,
  BarChart2,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  FileText,
  X,
  Route,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ---------- Leaflet icon setup ----------
const createCustomIcon = (color) =>
  L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      width: 28px; height: 28px;
      background: ${color};
      border: 3px solid white;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      box-shadow: 0 2px 6px rgba(0,0,0,0.35);
    "><div style="
      width: 10px; height: 10px;
      background: white;
      border-radius: 50%;
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%,-50%);
    "></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });

const STATUS_COLORS = {
  completed: '#22c55e',
  in_progress: '#3b82f6',
  draft: '#eab308',
  archived: '#6b7280',
  cancelled: '#ef4444',
};

const STATUS_ICONS = {
  completed: createCustomIcon('#22c55e'),
  in_progress: createCustomIcon('#3b82f6'),
  draft: createCustomIcon('#eab308'),
  archived: createCustomIcon('#6b7280'),
  cancelled: createCustomIcon('#ef4444'),
};

const DEFAULT_ICON = createCustomIcon('#eab308');

// ---------- Map utility components ----------
const FitBoundsHelper = ({ markers }) => {
  const map = useMap();
  useEffect(() => {
    if (markers.length === 0) return;
    const bounds = L.latLngBounds(markers.map((m) => m.position));
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
  }, [markers, map]);
  return null;
};

const MapUpdater = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

// ---------- Geocoding with caching ----------
const GEOCODE_CACHE_KEY = 'survey_geocode_cache';

const loadGeoCache = () => {
  try {
    const cached = localStorage.getItem(GEOCODE_CACHE_KEY);
    return cached ? JSON.parse(cached) : {};
  } catch {
    return {};
  }
};

const saveGeoCache = (cache) => {
  try {
    localStorage.setItem(GEOCODE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* quota exceeded — silently ignore */
  }
};

const geocodeLocation = async (location, cache) => {
  if (cache[location]) return cache[location];

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`,
      {
        headers: {
          'User-Agent': 'SurveyLevelingApp/1.0',
        },
      }
    );

    if (!res.ok) return null;

    const data = await res.json();
    if (data && data.length > 0) {
      const coords = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
      cache[location] = coords;
      return coords;
    }
  } catch {
    /* network error — skip */
  }
  return null;
};

// ---------- Main component ----------
const MapView = () => {
  const [surveys, setSurveys] = useState([]);
  const [markers, setMarkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [geocodingProgress, setGeocodingProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedSurvey, setSelectedSurvey] = useState(null);
  const navigate = useNavigate();

  const fetchAndGeocode = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [levelingResult, traverseResult] = await Promise.all([
        getSurveys({}).catch(() => ({ surveys: [] })),
        getTraverseSurveys({}).catch(() => ({ data: [] })),
      ]);

      const levelSurveys = levelingResult?.surveys || [];
      const travSurveys = traverseResult?.data || [];

      // Normalize survey types for the map component
      const normalizedLeveling = levelSurveys.map(s => ({ ...s, surveyCategory: 'levelling' }));
      const normalizedTraverse = travSurveys.map(s => ({
        ...s,
        surveyCategory: 'traverse',
        projectName: s.name,            // Map traverse name to projectName
        projectLocation: s.location,    // Map traverse location to projectLocation
      }));

      const fetchedSurveys = [...normalizedLeveling, ...normalizedTraverse];

      if (fetchedSurveys.length === 0) {
        setSurveys([]);
        setMarkers([]);
        setLoading(false);
        return;
      }

      setSurveys(fetchedSurveys);

      // Geocode unique locations with local caching
      const cache = loadGeoCache();
      const uniqueLocations = [
        ...new Set(fetchedSurveys.map((s) => s.projectLocation).filter(Boolean)),
      ];

      setGeocodingProgress({ done: 0, total: uniqueLocations.length });

      for (let i = 0; i < uniqueLocations.length; i++) {
        const loc = uniqueLocations[i];
        if (!cache[loc]) {
          // Rate limit: 1 request per second for Nominatim
          if (i > 0) await new Promise((r) => setTimeout(r, 1100));
          await geocodeLocation(loc, cache);
        }
        setGeocodingProgress({ done: i + 1, total: uniqueLocations.length });
      }

      saveGeoCache(cache);

      const newMarkers = fetchedSurveys
        .map((survey) => {
          const coords = cache[survey.projectLocation];
          if (coords) {
            return { ...survey, position: coords };
          }
          return null;
        })
        .filter(Boolean);

      setMarkers(newMarkers);
    } catch (err) {
      setError(err.message || 'Failed to load surveys');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAndGeocode();
  }, [fetchAndGeocode]);

  // Filter markers
  const filteredMarkers = useMemo(() => {
    let result = markers;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (m) =>
          m.projectName?.toLowerCase().includes(q) ||
          m.projectLocation?.toLowerCase().includes(q) ||
          m.surveyor?.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'all') {
      result = result.filter((m) => m.status === statusFilter);
    }

    return result;
  }, [markers, searchQuery, statusFilter]);

  // Stats
  const stats = useMemo(() => {
    const total = surveys.length;
    const mapped = markers.length;
    const completed = surveys.filter((s) => s.status === 'completed').length;
    const draft = surveys.filter((s) => s.status === 'draft').length;
    return { total, mapped, completed, draft };
  }, [surveys, markers]);

  const getStatusLabel = (status) => {
    const labels = {
      completed: 'Completed',
      in_progress: 'In Progress',
      draft: 'Draft',
      archived: 'Archived',
      cancelled: 'Cancelled',
    };
    return labels[status] || status;
  };

  const getStatusBadgeClass = (status) => {
    const classes = {
      completed: 'bg-green-100 text-green-800',
      in_progress: 'bg-blue-100 text-blue-800',
      draft: 'bg-yellow-100 text-yellow-800',
      archived: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return classes[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-60px)] w-full flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="text-yellow-500" size={24} />
                Survey Map View
              </h1>
              <p className="text-gray-500 text-sm mt-1">
                Visualize all survey locations on an interactive map
              </p>
            </div>

            {/* Stat badges */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1.5 py-1.5 px-3">
                <FileText size={14} />
                {stats.total} Total
              </Badge>
              <Badge variant="outline" className="gap-1.5 py-1.5 px-3 border-green-300 text-green-700">
                <MapPin size={14} />
                {stats.mapped} Mapped
              </Badge>
              <Badge variant="outline" className="gap-1.5 py-1.5 px-3 border-green-300 text-green-700">
                <CheckCircle size={14} />
                {stats.completed} Completed
              </Badge>
              <Badge variant="outline" className="gap-1.5 py-1.5 px-3 border-yellow-300 text-yellow-700">
                <FileText size={14} />
                {stats.draft} Draft
              </Badge>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name, location, or surveyor..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchAndGeocode}
              disabled={loading}
              title="Refresh map data"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </Button>
          </div>

          {/* Filter result count */}
          {(searchQuery || statusFilter !== 'all') && (
            <p className="text-xs text-gray-500 mt-2">
              Showing {filteredMarkers.length} of {markers.length} mapped surveys
            </p>
          )}
        </div>

        {/* Map area */}
        <div className="flex-1 relative">
          {/* Loading overlay */}
          {loading && (
            <div className="absolute inset-0 bg-white/90 z-[1000] flex flex-col items-center justify-center">
              <Loader2 className="w-10 h-10 animate-spin text-yellow-500 mb-3" />
              <p className="text-gray-700 font-medium text-lg">Loading Survey Locations</p>
              {geocodingProgress.total > 0 && (
                <div className="mt-3 w-64">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Geocoding locations...</span>
                    <span>
                      {geocodingProgress.done}/{geocodingProgress.total}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-yellow-500 rounded-full transition-all duration-300"
                      style={{
                        width: `${(geocodingProgress.done / geocodingProgress.total) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Error state */}
          {error && !loading && (
            <div className="absolute inset-0 bg-white z-[1000] flex flex-col items-center justify-center">
              <AlertTriangle className="w-12 h-12 text-red-500 mb-3" />
              <p className="text-gray-800 font-medium text-lg">Failed to Load Map Data</p>
              <p className="text-gray-500 text-sm mt-1">{error}</p>
              <Button onClick={fetchAndGeocode} className="mt-4 bg-yellow-500 hover:bg-yellow-600 text-white">
                <RefreshCw size={16} className="mr-2" /> Try Again
              </Button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && markers.length === 0 && (
            <div className="absolute inset-0 bg-white z-[1000] flex flex-col items-center justify-center">
              <MapPin className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-gray-800 font-medium text-lg">No Survey Locations Found</p>
              <p className="text-gray-500 text-sm mt-1">
                Create surveys with valid location names to see them on the map.
              </p>
              <Button
                onClick={() => navigate('/level/new')}
                className="mt-4 bg-yellow-500 hover:bg-yellow-600 text-white"
              >
                Create New Survey
              </Button>
            </div>
          )}

          <MapContainer
            center={[-1.2921, 36.8219]}
            zoom={6}
            zoomControl={false}
            style={{ height: '100%', width: '100%' }}
            className="z-0"
          >
            <ZoomControl position="bottomright" />

            <LayersControl position="topright">
              <LayersControl.BaseLayer checked name="Street Map">
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
              </LayersControl.BaseLayer>
              <LayersControl.BaseLayer name="Satellite">
                <TileLayer
                  attribution='&copy; Esri'
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                />
              </LayersControl.BaseLayer>
              <LayersControl.BaseLayer name="Topographic">
                <TileLayer
                  attribution='&copy; OpenTopoMap'
                  url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
                />
              </LayersControl.BaseLayer>
            </LayersControl>

            {filteredMarkers.length > 0 && <FitBoundsHelper markers={filteredMarkers} />}

            {filteredMarkers.map((marker) => (
              <Marker
                key={marker._id}
                position={marker.position}
                icon={STATUS_ICONS[marker.status] || DEFAULT_ICON}
                eventHandlers={{
                  click: () => setSelectedSurvey(marker._id),
                }}
              >
                <Popup maxWidth={280} minWidth={220}>
                  <div className="p-1">
                    <div className="flex items-start gap-2 mb-2">
                      {marker.surveyCategory === 'traverse' ? (
                        <Route size={16} className="text-yellow-500 mt-0.5 flex-shrink-0" />
                      ) : (
                        <BarChart2 size={16} className="text-yellow-500 mt-0.5 flex-shrink-0" />
                      )}
                      <h3 className="font-bold text-gray-900 text-base break-words leading-tight">
                        {marker.projectName}
                      </h3>
                    </div>

                    <div className="space-y-1.5 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin size={13} className="text-gray-400 flex-shrink-0" />
                        <span className="truncate">{marker.projectLocation}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <FileText size={13} className="text-gray-400 flex-shrink-0" />
                        <span>{marker.surveyor}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        {marker.surveyCategory === 'traverse' ? (
                          <>
                            <Route size={13} className="text-gray-400 flex-shrink-0" />
                            <span>{marker.stations?.length || 0} stations</span>
                          </>
                        ) : (
                          <>
                            <BarChart2 size={13} className="text-gray-400 flex-shrink-0" />
                            <span>{marker.points?.length || 0} points</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
                      <Badge className={getStatusBadgeClass(marker.status)}>
                        {getStatusLabel(marker.status)}
                      </Badge>
                      <Button
                        size="sm"
                        onClick={() => navigate(`/${marker.surveyCategory === 'traverse' ? 'traverse' : 'level'}/${marker._id}`)}
                        className="bg-yellow-500 hover:bg-yellow-600 text-white h-7 text-xs px-3"
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          {/* Legend */}
          <div className="absolute bottom-4 left-4 z-[500] bg-white/95 backdrop-blur-sm rounded-lg shadow-lg border border-gray-200 p-3">
            <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
              <Layers size={12} /> Legend
            </p>
            <div className="space-y-1.5">
              {Object.entries(STATUS_COLORS).map(([status, color]) => (
                <div key={status} className="flex items-center gap-2 text-xs text-gray-600">
                  <div
                    className="w-3 h-3 rounded-full border border-white shadow-sm flex-shrink-0"
                    style={{ background: color }}
                  />
                  <span className="capitalize">{status.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MapView;
