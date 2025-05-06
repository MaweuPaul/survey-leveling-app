import React, { useState } from 'react';
import { Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import BorderedInput from './BorderedInput';

const SurveyPointsTable = ({
  fields,
  control,
  handleDeletePoint,
  append,
  showCalculations = false,
}) => {
  // Group points by station
  const stationGroups = {};
  fields.forEach((field) => {
    const station = field.stationName || 'Unknown';
    if (!stationGroups[station]) {
      stationGroups[station] = [];
    }
    stationGroups[station].push(field);
  });

  // State to track expanded stations
  const [expandedStations, setExpandedStations] = useState({});

  const toggleStation = (station) => {
    setExpandedStations((prev) => ({
      ...prev,
      [station]: !prev[station],
    }));
  };

  // Adds a cross-section point for a station
  const addCrossSectionPoint = (station, side, offset = 10) => {
    // Find the next available point ID
    const pointId = `P${fields.length + 1}`;

    if (typeof append === 'function') {
      append({
        pointId,
        stationName: station,
        backSight: null,
        intermediateSight: null,
        foreSight: null,
        interval: 0,
        remarks: `${side} Point`,
        crossSectionType: side.toLowerCase(),
        offset: offset,
        isIntermediate: true,
      });
    } else {
      console.error('append is not a function', append);
    }
  };

  // Calculate the total number of columns
  const totalColumns = showCalculations ? 12 : 9;

  return (
    <div>
      <div className="rounded-lg border border-gray-300 shadow-sm overflow-hidden w-full">
        <Table className="border-collapse">
          <TableHeader className="bg-gray-100">
            <TableRow className="border-b border-gray-300">
              <TableHead className="w-[5%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                Station
              </TableHead>
              <TableHead className="w-[8%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                Point ID
              </TableHead>
              <TableHead className="w-[8%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                Distance (m)
              </TableHead>
              <TableHead className="w-[8%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                Side
              </TableHead>
              <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                BS (m)
              </TableHead>
              <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                IS (m)
              </TableHead>
              <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                FS (m)
              </TableHead>

              {/* Only show calculation columns when showCalculations is true */}
              {showCalculations && (
                <>
                  <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                    Rise
                  </TableHead>
                  <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                    Fall
                  </TableHead>
                  <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                    RL (m)
                  </TableHead>
                </>
              )}

              <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                Remarks
              </TableHead>
              <TableHead className="w-[10%] font-semibold text-sm text-gray-700 p-2">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Object.entries(stationGroups).length > 0 ? (
              Object.entries(stationGroups).map(([station, stationPoints]) => {
                // Sort points: centerline first, then left, then right, by offset
                const sortedPoints = [...stationPoints].sort((a, b) => {
                  // Priority: center > left > right
                  const typeOrder = { center: 0, left: 1, right: 2 };
                  const typeA = a.crossSectionType || 'center';
                  const typeB = b.crossSectionType || 'center';

                  if (typeA !== typeB) {
                    return typeOrder[typeA] - typeOrder[typeB];
                  }

                  // If same type, sort by offset
                  return (a.offset || 0) - (b.offset || 0);
                });

                const isExpanded = expandedStations[station] !== false; // Default to expanded

                return (
                  <React.Fragment key={station}>
                    {/* Station header row */}
                    <TableRow className="bg-yellow-50 border-b border-gray-300">
                      <TableCell
                        colSpan={totalColumns}
                        className="py-2 px-4 font-medium"
                        onClick={() => toggleStation(station)}
                      >
                        <div className="flex items-center cursor-pointer">
                          {isExpanded ? (
                            <ChevronDown size={16} />
                          ) : (
                            <ChevronRight size={16} />
                          )}
                          <span className="ml-2">Station {station}</span>

                          {/* Add cross-section buttons */}
                          <div className="ml-auto flex space-x-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                addCrossSectionPoint(station, 'Left');
                              }}
                              className="text-xs h-7"
                            >
                              + Left Point
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                addCrossSectionPoint(station, 'Right');
                              }}
                              className="text-xs h-7"
                            >
                              + Right Point
                            </Button>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* Station points (shown when expanded) */}
                    {isExpanded &&
                      sortedPoints.map((field, pointIndex) => {
                        const index = fields.findIndex(
                          (f) => f.id === field.id
                        );
                        const isCenterline =
                          field.crossSectionType === 'center' ||
                          !field.crossSectionType;

                        return (
                          <TableRow
                            key={field.id}
                            className={`${
                              isCenterline
                                ? 'bg-white'
                                : field.crossSectionType === 'left'
                                ? 'bg-blue-50'
                                : 'bg-green-50'
                            } border-b border-gray-300`}
                          >
                            {/* Make Station name editable for all points */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.stationName`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput {...field} />
                                )}
                              />
                            </TableCell>

                            {/* Point ID */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.pointId`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput {...field} />
                                )}
                              />
                            </TableCell>

                            {/* Distance */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.offset`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput
                                    {...field}
                                    type="number"
                                    step="0.001"
                                    value={
                                      field.value === null ? '' : field.value
                                    }
                                    onChange={(e) => {
                                      field.onChange(
                                        e.target.value === ''
                                          ? null
                                          : parseFloat(e.target.value)
                                      );
                                    }}
                                  />
                                )}
                              />
                            </TableCell>

                            {/* Side */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.crossSectionType`}
                                control={control}
                                render={({ field }) => (
                                  <select
                                    {...field}
                                    className="w-full border border-gray-300 rounded-md p-1 text-sm"
                                    onChange={(e) =>
                                      field.onChange(e.target.value)
                                    }
                                  >
                                    <option value="center">-</option>
                                    <option value="left">L</option>
                                    <option value="right">R</option>
                                  </select>
                                )}
                              />
                            </TableCell>

                            {/* BS */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.backSight`}
                                control={control}
                                render={({ field: inputField }) => (
                                  <BorderedInput
                                    {...inputField}
                                    type="number"
                                    step="0.001"
                                    value={
                                      inputField.value === null
                                        ? ''
                                        : inputField.value
                                    }
                                    onChange={(e) => {
                                      inputField.onChange(
                                        e.target.value === ''
                                          ? null
                                          : parseFloat(e.target.value)
                                      );
                                    }}
                                  />
                                )}
                              />
                            </TableCell>

                            {/* IS */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.intermediateSight`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput
                                    {...field}
                                    type="number"
                                    step="0.001"
                                    value={
                                      field.value === null ? '' : field.value
                                    }
                                    onChange={(e) => {
                                      field.onChange(
                                        e.target.value === ''
                                          ? null
                                          : parseFloat(e.target.value)
                                      );
                                    }}
                                  />
                                )}
                              />
                            </TableCell>

                            {/* FS */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.foreSight`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput
                                    {...field}
                                    type="number"
                                    step="0.001"
                                    value={
                                      field.value === null ? '' : field.value
                                    }
                                    onChange={(e) => {
                                      field.onChange(
                                        e.target.value === ''
                                          ? null
                                          : parseFloat(e.target.value)
                                      );
                                    }}
                                  />
                                )}
                              />
                            </TableCell>

                            {/* Calculation results - only shown when showCalculations is true */}
                            {showCalculations && (
                              <>
                                {/* Rise */}
                                <TableCell className="border-r border-gray-300 p-1 text-center">
                                  <Controller
                                    name={`surveyPoints.${index}.rise`}
                                    control={control}
                                    render={({ field }) => (
                                      <span>
                                        {field.value != null
                                          ? field.value.toFixed(3)
                                          : ''}
                                      </span>
                                    )}
                                  />
                                </TableCell>

                                {/* Fall */}
                                <TableCell className="border-r border-gray-300 p-1 text-center">
                                  <Controller
                                    name={`surveyPoints.${index}.fall`}
                                    control={control}
                                    render={({ field }) => (
                                      <span>
                                        {field.value != null
                                          ? field.value.toFixed(3)
                                          : ''}
                                      </span>
                                    )}
                                  />
                                </TableCell>

                                {/* RL */}
                                <TableCell className="border-r border-gray-300 p-1 text-center">
                                  <Controller
                                    name={`surveyPoints.${index}.reducedLevel`}
                                    control={control}
                                    render={({ field }) => (
                                      <span>
                                        {field.value != null
                                          ? field.value.toFixed(3)
                                          : ''}
                                      </span>
                                    )}
                                  />
                                </TableCell>
                              </>
                            )}

                            {/* Remarks */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.remarks`}
                                control={control}
                                render={({ field }) => (
                                  <BorderedInput {...field} />
                                )}
                              />
                            </TableCell>

                            {/* Actions */}
                            <TableCell className="p-1 text-center">
                              <Button
                                type="button"
                                onClick={() => handleDeletePoint(index)}
                                size="sm"
                                className="bg-red-500 hover:bg-red-600 text-white border border-red-600 px-3 py-1 h-8"
                              >
                                <Trash2 size={15} className="mr-1" />
                                Delete
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                  </React.Fragment>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={totalColumns}
                  className="text-center py-8 text-gray-500"
                >
                  No survey points added yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default SurveyPointsTable;
