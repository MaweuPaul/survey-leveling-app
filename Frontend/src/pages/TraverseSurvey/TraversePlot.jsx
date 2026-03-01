import React, { useMemo } from 'react';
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
 * Custom Tooltip for Traverse Plot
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
 * Visualizes a traverse using Recharts ScatterChart with connecting lines
 * OR a real map using Leaflet if coordinateSystem is provided.
 */
const TraversePlot = ({ stations = [], calculatedCoords = [], coordinateSystem = 'local' }) => {
  // Combine original station data with calculated coordinates
  const plotData = useMemo(() => {
    // If we have calculated coords (from preview), use those, else use raw stations
    const sourceData = calculatedCoords.length > 0 ? calculatedCoords : stations;

    return sourceData
      .filter((s) => s.easting != null && s.northing != null && s.easting !== '' && s.northing !== '')
      .map((s, index) => {
        // Find original station to get type/elevation info
        const originalStation = stations.find((os) => os.stationName === s.stationName) || s;
        
        let latLng = null;
        if (coordinateSystem !== 'local' && proj4.defs(coordinateSystem)) {
          try {
            // proj4 expects [Easting, Northing]
            const [lng, lat] = proj4(coordinateSystem, 'EPSG:4326', [Number(s.easting), Number(s.northing)]);
            latLng = [lat, lng];
          } catch (err) {
            console.error('Projection error:', err);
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

  // Calculate domain boundaries with padding
  const { xDomain, yDomain } = useMemo(() => {
    if (plotData.length === 0) return { xDomain: ['auto', 'auto'], yDomain: ['auto', 'auto'] };

    const padding = 0.1; // 10% padding
    
    let minX = Math.min(...plotData.map(d => d.x));
    let maxX = Math.max(...plotData.map(d => d.x));
    let minY = Math.min(...plotData.map(d => d.y));
    let maxY = Math.max(...plotData.map(d => d.y));

    // Handle single point case
    if (minX === maxX) { minX -= 100; maxX += 100; }
    if (minY === maxY) { minY -= 100; maxY += 100; }

    const xRange = maxX - minX;
    const yRange = maxY - minY;

    // Make aspect ratio roughly 1:1 if possible by expanding the smaller range
    const maxRange = Math.max(xRange, yRange);
    const xCenter = (minX + maxX) / 2;
    const yCenter = (minY + maxY) / 2;

    return {
      xDomain: [
        Math.floor(xCenter - (maxRange / 2) * (1 + padding)), 
        Math.ceil(xCenter + (maxRange / 2) * (1 + padding))
      ],
      yDomain: [
        Math.floor(yCenter - (maxRange / 2) * (1 + padding)), 
        Math.ceil(yCenter + (maxRange / 2) * (1 + padding))
      ]
    };
  }, [plotData]);

  if (plotData.length === 0) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] w-full bg-gray-50 rounded-lg border border-dashed border-gray-300">
        <p className="text-gray-400 text-sm">Not enough coordinate data to plot</p>
      </div>
    );
  }

  // If valid CRS and coordinates were projected, render Leaflet Map
  if (coordinateSystem !== 'local' && plotData.some(d => d.latLng)) {
    const validPositions = plotData.filter(d => d.latLng);
    const polylinePositions = validPositions.map(d => d.latLng);

    return (
      <div style={{ width: '100%', height: 450, position: 'relative', zIndex: 0 }} className="rounded-lg overflow-hidden border">
        <MapContainer 
          center={validPositions[0]?.latLng || [0, 0]} 
          zoom={15} 
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {/* Alternatively, uncomment for Satellite Map */}
          {/* <TileLayer
            attribution='&copy; Esri'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          /> */}
          
          <Polyline positions={polylinePositions} color="#eab308" weight={3} opacity={0.8} />

          {validPositions.map((point) => (
            <Marker 
              key={point.id} 
              position={point.latLng} 
              icon={point.isKnown ? ControlIcon : TraverseIcon}
            >
              <Popup>
                <div className="text-sm">
                  <p className="font-bold text-gray-900 mb-1">{point.station}</p>
                  <p className="text-gray-600">Easting: <span className="font-mono">{point.x.toFixed(3)}</span></p>
                  <p className="text-gray-600">Northing: <span className="font-mono">{point.y.toFixed(3)}</span></p>
                  {point.elevation != null && (
                    <p className="text-gray-600">Elev: <span className="font-mono">{point.elevation.toFixed(3)}</span></p>
                  )}
                  <div className="mt-1">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${point.isKnown ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
                      {point.type || (point.isKnown ? 'Control' : 'Calculated')}
                    </span>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
          <FitBoundsHelper positions={validPositions} />
        </MapContainer>
      </div>
    );
  }

  // Fallback to Recharts ResponsiveContainer requires a parent with explicit height to work correctly in flex/grid.
  return (
    <div style={{ width: '100%', height: 450, position: 'relative' }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          
          <XAxis 
            type="number" 
            dataKey="x" 
            name="Easting" 
            domain={xDomain}
            tickFormatter={(val) => val.toFixed(0)}
            label={{ value: 'Easting (E)', position: 'insideBottom', offset: -10 }}
          />
          
          <YAxis 
            type="number" 
            dataKey="y" 
            name="Northing" 
            domain={yDomain}
            tickFormatter={(val) => val.toFixed(0)}
            label={{ value: 'Northing (N)', angle: -90, position: 'insideLeft', offset: 0 }}
          />

          <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />

          {/* Guidelines */}
          <ReferenceLine y={0} stroke="#cbd5e1" />
          <ReferenceLine x={0} stroke="#cbd5e1" />

          {/* Plot data points and lines */}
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
