import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Upload, CheckCircle, AlertTriangle, X } from 'lucide-react';

/**
 * ImportCSV
 * Parses total station CSV files (Leica, Trimble, or generic) and maps them
 * to the station/observation format used by the traverse form.
 *
 * Expected columns (any order, case-insensitive):
 * PointID / Name / Station, Easting / E, Northing / N, Elevation / Z / H,
 * Code / Type, HI / InstrHeight
 *
 * @param {Function} onImport - called with { stations, observations }
 */
const ImportCSV = ({ onImport }) => {
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const COLUMN_MAP = {
    stationName: ['pointid', 'name', 'station', 'id', 'pt'],
    easting: ['easting', 'e', 'x'],
    northing: ['northing', 'n', 'y'],
    elevation: ['elevation', 'z', 'h', 'elev', 'height'],
    stationType: ['code', 'type', 'desc'],
    instrumentHeight: ['hi', 'instrheight', 'instrumentheight', 'ih'],
  };

  const matchHeader = (header) => {
    const h = header.toLowerCase().replace(/[^a-z]/g, '');
    for (const [field, aliases] of Object.entries(COLUMN_MAP)) {
      if (aliases.includes(h)) return field;
    }
    return null;
  };

  const parseCSV = (text) => {
    const lines = text.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) throw new Error('CSV must have at least a header and one data row');

    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const fieldMap = headers.map(matchHeader);

    if (!fieldMap.includes('stationName')) {
      throw new Error('CSV must have a station name column (PointID, Name, or Station)');
    }

    const stations = [];
    const skipped = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const row = {};
      fieldMap.forEach((field, idx) => {
        if (field) row[field] = values[idx] || '';
      });

      if (!row.stationName) { skipped.push(i + 1); continue; }

      const e = parseFloat(row.easting);
      const n = parseFloat(row.northing);

      stations.push({
        stationName: row.stationName,
        stationType: row.stationType?.toLowerCase()?.includes('control') ? 'control' : 'traverse',
        easting: isNaN(e) ? '' : e,
        northing: isNaN(n) ? '' : n,
        elevation: parseFloat(row.elevation) || '',
        instrumentHeight: parseFloat(row.instrumentHeight) || 1.5,
        isKnownPoint: row.stationType?.toLowerCase()?.includes('control') ?? false,
        remarks: row.stationType || '',
      });
    }

    if (stations.length === 0) throw new Error('No valid stations found in CSV');

    // Build basic sequential observations
    const observations = [];
    for (let i = 0; i < stations.length - 1; i++) {
      observations.push({
        fromStation: stations[i].stationName,
        toStation: stations[i + 1].stationName,
        horizontalAngle: '',
        azimuth: '',
        horizontalDistance: '',
        slopeDistance: '',
        zenithAngle: '',
        targetHeight: 1.5,
        remarks: '',
      });
    }

    return { stations, observations, skipped };
  };

  const handleFile = (file) => {
    if (!file) return;
    if (!file.name.endsWith('.csv')) {
      setError('Please upload a .csv file'); return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const result = parseCSV(e.target.result);
        setPreview(result);
      } catch (err) {
        setError(err.message);
        setPreview(null);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault(); setIsDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const confirmImport = () => {
    if (preview) {
      onImport({ stations: preview.stations, observations: preview.observations });
      setPreview(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragging ? 'border-yellow-400 bg-yellow-50' : 'border-gray-300 hover:border-yellow-400 hover:bg-yellow-50/50'
        }`}
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
        <p className="text-sm font-medium text-gray-700">Drop a CSV file here or click to browse</p>
        <p className="text-xs text-gray-400 mt-1">Supports Leica, Trimble, and generic CSV formats</p>
        <p className="text-xs text-gray-400">Columns: PointID, Easting, Northing, Elevation, Code, HI</p>
        <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={e => handleFile(e.target.files[0])} />
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg text-sm">
          <AlertTriangle size={16} />{error}
        </div>
      )}

      {preview && (
        <div className="border rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle size={16} />
              <span className="font-medium text-sm">
                {preview.stations.length} stations parsed
                {preview.skipped.length > 0 && ` (${preview.skipped.length} rows skipped)`}
              </span>
            </div>
            <button onClick={() => setPreview(null)} className="text-gray-400 hover:text-gray-600">
              <X size={16} />
            </button>
          </div>

          {/* Preview table */}
          <div className="overflow-x-auto max-h-48 border rounded">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 sticky top-0">
                <tr className="text-gray-500">
                  <th className="py-1.5 px-2 text-left">Station</th>
                  <th className="py-1.5 px-2 text-left">Type</th>
                  <th className="py-1.5 px-2 text-left">Easting</th>
                  <th className="py-1.5 px-2 text-left">Northing</th>
                  <th className="py-1.5 px-2 text-left">Elevation</th>
                </tr>
              </thead>
              <tbody>
                {preview.stations.map((s, i) => (
                  <tr key={i} className="border-t hover:bg-gray-50">
                    <td className="py-1 px-2 font-medium">{s.stationName}</td>
                    <td className="py-1 px-2">
                      <Badge variant="outline" className="text-xs py-0 capitalize">{s.stationType}</Badge>
                    </td>
                    <td className="py-1 px-2 font-mono">{s.easting !== '' ? Number(s.easting).toFixed(3) : '—'}</td>
                    <td className="py-1 px-2 font-mono">{s.northing !== '' ? Number(s.northing).toFixed(3) : '—'}</td>
                    <td className="py-1 px-2 font-mono">{s.elevation !== '' ? Number(s.elevation).toFixed(3) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setPreview(null)}>Cancel</Button>
            <Button size="sm" className="bg-yellow-500 hover:bg-yellow-600 text-white" onClick={confirmImport}>
              Import {preview.stations.length} Stations
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImportCSV;
