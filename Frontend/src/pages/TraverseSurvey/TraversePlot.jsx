import React, { useMemo, useState } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from 'recharts';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import proj4 from 'proj4';

// Define common UTM Zones used in the selector
proj4.defs('EPSG:32736', '+proj=utm +zone=36 +south +datum=WGS84 +units=m +no_defs');
proj4.defs('EPSG:32737', '+proj=utm +zone=37 +south +datum=WGS84 +units=m +no_defs');
proj4.defs('EPSG:32636', '+proj=utm +zone=36 +datum=WGS84 +units=m +no_defs');
proj4.defs('EPSG:32637', '+proj=utm +zone=37 +datum=WGS84 +units=m +no_defs');

const BASEMAPS = {
  osm: {
    label: 'Map',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP',
  },
  topo: {
    label: 'Topo',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
  },
};

const createCustomIcon = (color) =>
  L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      width: 16px; height: 16px;
      background: ${color};
      border: 2px solid white;
      border-radius: 50%;
      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    popupAnchor: [0, -8],
  });

const ControlIcon = createCustomIcon('#22c55e');
const TraverseIcon = createCustomIcon('#3b82f6');

const FitBoundsHelper = ({ positions }) => {
  const map = useMap();
  React.useEffect(() => {
    if (positions && positions.length > 0) {
      const bounds = L.latLngBounds(positions.map(p => p.latLng));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 18 });
    }
  }, [positions, map]);
  return null;
};

/**
 * Custom Tooltip for Recharts plot
 */
const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-3 border rounded shadow-lg text-sm">
        <p className="font-bold text-gray-900 mb-1">{data.station}</p>
        <p className="text-gray-600">Easting: <span className="font-mono">{data.x.toFixed(3)}</span></p>
        <p className="text-gray-600">Northing: <span className="font-mono">{data.y.toFixed(3)}</span></p>
        {data.elevation != null && (
          <p className="text-gray-600">Elevation: <span className="font-mono">{data.elevation.toFixed(3)}</span></p>
        )}
        <div className="mt-2 text-xs">
          <span className={`px-2 py-0.5 rounded-full ${data.isKnown ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
            {data.type || (data.isKnown ? 'Control' : 'Calculated')}
          </span>
        </div>
      </div>
    );
  }
  return null;
};

/**
 * TraversePlot
 * Visualizes a traverse using Recharts ScatterChart (local CRS) or
 * a real Leaflet map with switchable basemap (OSM / Satellite / Topo).
 */
const TraversePlot = ({ stations = [], calculatedCoords = [], coordinateSystem = 'local' }) => {
  const [basemap, setBasemap] = useState('osm');

  const plotData = useMemo(() => {
    const sourceData = calculatedCoords.length > 0 ? calculatedCoords : stations;

    return sourceData
      .filter((s) => s.easting != null && s.northing != null && s.easting !== '' && s.northing !== '')
      .map((s, index) => {
        const originalStation = stations.find((os) => os.stationName === s.stationName) || s;
        
        let latLng = null;
        if (coordinateSystem !== 'local' && proj4.defs(coordinateSystem)) {
          try {
            const [lng, lat] = proj4(coordinateSystem, 'EPSG:4326', [Number(s.easting), Number(s.northing)]);
            latLng = [lat, lng];
          } catch (err) {
            // silent
          }
        }

        return {
          id: index,
          station: s.stationName || `P${index + 1}`,
          x: Number(s.easting),
          y: Number(s.northing),
          latLng,
          elevation: originalStation.elevation !== '' ? Number(originalStation.elevation) : null,
          isKnown: originalStation.isKnownPoint,
          type: originalStation.stationType,
        };
      });
  }, [stations, calculatedCoords, coordinateSystem]);

  // Domain for Recharts
  const { xDomain, yDomain } = useMemo(() => {
    if (plotData.length === 0) return { xDomain: ['auto', 'auto'], yDomain: ['auto', 'auto'] };
    const padding = 0.1;
    let minX = Math.min(...plotData.map(d => d.x));
    let maxX = Math.max(...plotData.map(d => d.x));
    let minY = Math.min(...plotData.map(d => d.y));
    let maxY = Math.max(...plotData.map(d => d.y));
    if (minX === maxX) { minX -= 100; maxX += 100; }
    if (minY === maxY) { minY -= 100; maxY += 100; }
    const maxRange = Math.max(maxX - minX, maxY - minY);
    const xCenter = (minX + maxX) / 2;
    const yCenter = (minY + maxY) / 2;
    return {
      xDomain: [Math.floor(xCenter - (maxRange / 2) * (1 + padding)), Math.ceil(xCenter + (maxRange / 2) * (1 + padding))],
      yDomain: [Math.floor(yCenter - (maxRange / 2) * (1 + padding)), Math.ceil(yCenter + (maxRange / 2) * (1 + padding))],
    };
  }, [plotData]);

  if (plotData.length === 0) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] w-full bg-gray-50 rounded-lg border border-dashed border-gray-300">
        <p className="text-gray-400 text-sm">Not enough coordinate data to plot</p>
      </div>
    );
  }

  // Leaflet map for real-world CRS
  if (coordinateSystem !== 'local' && plotData.some(d => d.latLng)) {
    const validPositions = plotData.filter(d => d.latLng);
    const polylinePositions = validPositions.map(d => d.latLng);
    const current = BASEMAPS[basemap];

    return (
      <div style={{ width: '100%', height: 500, position: 'relative', zIndex: 0 }} className="rounded-lg overflow-hidden border">
        {/* Basemap Toggle */}
        <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 1000 }}
          className="flex rounded-lg overflow-hidden shadow-md border border-gray-200">
          {Object.entries(BASEMAPS).map(([key, bm]) => (
            <button
              key={key}
              type="button"
              onClick={() => setBasemap(key)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                basemap === key
                  ? 'bg-yellow-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {bm.label}
            </button>
          ))}
        </div>

        <MapContainer
          center={validPositions[0]?.latLng || [0, 0]}
          zoom={15}
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer key={basemap} attribution={current.attribution} url={current.url} />

          <Polyline positions={polylinePositions} color="#eab308" weight={3} opacity={0.85} />

          {validPositions.map((point) => (
            <Marker
              key={point.id}
              position={point.latLng}
              icon={point.isKnown ? ControlIcon : TraverseIcon}
            >
              <Popup>
                <div className="text-sm">
                  <p className="font-bold text-gray-900 mb-1">{point.station}</p>
                  <p className="text-gray-600">E: <span className="font-mono">{point.x.toFixed(3)}</span></p>
                  <p className="text-gray-600">N: <span className="font-mono">{point.y.toFixed(3)}</span></p>
                  {point.elevation != null && (
                    <p className="text-gray-600">H: <span className="font-mono">{point.elevation.toFixed(3)}</span></p>
                  )}
                  <span className={`mt-1 inline-block px-2 py-0.5 rounded-full text-xs ${point.isKnown ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
                    {point.type || (point.isKnown ? 'Control' : 'Calculated')}
                  </span>
                </div>
              </Popup>
            </Marker>
          ))}
          <FitBoundsHelper positions={validPositions} />
        </MapContainer>

        {/* Legend */}
        <div style={{ position: 'absolute', bottom: 30, left: 10, zIndex: 1000 }}
          className="bg-white bg-opacity-90 rounded-lg px-3 py-2 shadow-md border border-gray-200 text-xs flex gap-3">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500 inline-block" /> Control</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-500 inline-block" /> Traverse</span>
          <span className="flex items-center gap-1"><span className="inline-block w-5 h-0.5 bg-yellow-400" /> Path</span>
        </div>
      </div>
    );
  }

  // Recharts fallback for local grid
  return (
    <div style={{ width: '100%', height: 450, position: 'relative' }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            type="number" dataKey="x" name="Easting" domain={xDomain}
            tickFormatter={(val) => val.toFixed(0)}
            label={{ value: 'Easting (E)', position: 'insideBottom', offset: -10 }}
          />
          <YAxis
            type="number" dataKey="y" name="Northing" domain={yDomain}
            tickFormatter={(val) => val.toFixed(0)}
            label={{ value: 'Northing (N)', angle: -90, position: 'insideLeft', offset: 0 }}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
          <ReferenceLine y={0} stroke="#cbd5e1" />
          <ReferenceLine x={0} stroke="#cbd5e1" />
          <Scatter
            name="Traverse Route"
            data={plotData}
            line={{ stroke: '#eab308', strokeWidth: 2 }}
            lineJointType="linear"
            shape="circle"
          >
            {plotData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.isKnown ? '#22c55e' : '#3b82f6'}
                r={entry.isKnown ? 6 : 5}
              />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TraversePlot;
