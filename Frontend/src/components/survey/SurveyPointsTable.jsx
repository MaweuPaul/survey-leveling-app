import React, { useState } from 'react';
import { Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight, Trash2, Plus, Circle } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import BorderedInput from './BorderedInput';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';

const SurveyPointsTable = ({
  fields,
  control,
  handleDeletePoint,
  append,
  showCalculations = false,
  showCrossSections = false,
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

  // Function to get color for cross section type
  const getCrossSectionTypeColor = (type) => {
    switch (type) {
      case 'center':
      case '':
      case null:
      case undefined:
        return 'bg-white';
      case 'left':
        return 'bg-blue-50';
      case 'right':
        return 'bg-green-50';
      default:
        return 'bg-white';
    }
  };

  // Function to get badge color for cross section type
  const getCrossSectionBadge = (type) => {
    switch (type) {
      case 'center':
      case '':
      case null:
      case undefined:
        return (
          <Badge variant="outline" className="bg-white border-gray-300">
            CENTER
          </Badge>
        );
      case 'left':
        return (
          <Badge
            variant="outline"
            className="bg-blue-100 border-blue-300 text-blue-800"
          >
            LEFT
          </Badge>
        );
      case 'right':
        return (
          <Badge
            variant="outline"
            className="bg-green-100 border-green-300 text-green-800"
          >
            RIGHT
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-white border-gray-300">
            CENTER
          </Badge>
        );
    }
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
        interval: fields.find((f) => f.stationName === station)?.interval || 0,
        remarks: `${side} ${offset}m`,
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

  // Add cross-section point with specific offset
  const addOffsetPoint = (station, side, offsetValue) => {
    const existingPoints = (stationGroups[station] || [])
      .filter((p) => p.crossSectionType === side.toLowerCase())
      .map((p) => p.offset || 0);

    // If offset already exists, increment by 5
    while (existingPoints.includes(offsetValue)) {
      offsetValue += 5;
    }

    addCrossSectionPoint(station, side, offsetValue);
  };

  return (
    <div>
      <div className="rounded-lg border border-gray-300 shadow-sm overflow-hidden w-full">
        <Table className="border-collapse">
          <TableHeader className="bg-gray-100">
            <TableRow className="border-b border-gray-300">
              <TableHead className="w-[5%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2 station-name-field">
                Station
              </TableHead>
              <TableHead className="w-[8%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2">
                Point ID
              </TableHead>
              <TableHead
                className={`w-[8%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2 cross-section-controls ${
                  !showCrossSections ? 'hidden' : ''
                }`}
              >
                Side
              </TableHead>
              <TableHead className="w-[8%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2 cross-section-controls">
                {showCrossSections ? 'Distance (m)' : 'Chainage (m)'}
              </TableHead>
              <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2 point-readings">
                BS (m)
              </TableHead>
              <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2 point-readings">
                IS (m)
              </TableHead>
              <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2 point-readings">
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

              <TableHead className="w-[10%] font-semibold text-sm text-gray-700 border-r border-gray-300 p-2 remarks-field">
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
                // Get center, left, and right points
                const centerPoints = stationPoints.filter(
                  (p) => p.crossSectionType === 'center' || !p.crossSectionType
                );
                const leftPoints = stationPoints
                  .filter((p) => p.crossSectionType === 'left')
                  .sort((a, b) => (a.offset || 0) - (b.offset || 0));
                const rightPoints = stationPoints
                  .filter((p) => p.crossSectionType === 'right')
                  .sort((a, b) => (a.offset || 0) - (b.offset || 0));

                const isExpanded = expandedStations[station] !== false; // Default to expanded

                // Count points by type for the badge display
                const centerCount = centerPoints.length;
                const leftCount = leftPoints.length;
                const rightCount = rightPoints.length;

                // Check if this station has cross-section points
                const hasCrossSections = leftCount > 0 || rightCount > 0;

                return (
                  <React.Fragment key={station}>
                    {/* Station header row */}
                    <TableRow
                      className={`${
                        hasCrossSections ? 'bg-yellow-50' : 'bg-gray-50'
                      } border-b border-gray-300`}
                    >
                      <TableCell
                        colSpan={totalColumns}
                        className="py-2 px-4 font-medium"
                      >
                        <div className="flex items-center">
                          <div
                            className="flex items-center cursor-pointer"
                            onClick={() => toggleStation(station)}
                          >
                            {isExpanded ? (
                              <ChevronDown size={16} />
                            ) : (
                              <ChevronRight size={16} />
                            )}
                            <span className="ml-2 font-semibold">
                              Station {station}
                            </span>
                          </div>

                          {/* Point type badges with counts */}
                          <div className="flex ml-4 space-x-4">
                            <div className="inline-flex items-center">
                              <Badge
                                variant="outline"
                                className="bg-white border-gray-300"
                              >
                                {centerCount} Center
                              </Badge>
                            </div>

                            <div className="inline-flex items-center">
                              <Badge
                                variant="outline"
                                className="bg-blue-100 border-blue-300 text-blue-800"
                              >
                                {leftCount} Left
                              </Badge>
                            </div>

                            <div className="inline-flex items-center">
                              <Badge
                                variant="outline"
                                className="bg-green-100 border-green-300 text-green-800"
                              >
                                {rightCount} Right
                              </Badge>
                            </div>
                          </div>

                          {/* Add cross-section buttons */}
                          {showCrossSections && (
                            <div className="ml-auto flex space-x-2 items-center">
                              <input
                                type="number"
                                className="w-16 h-7 border border-gray-300 rounded-md text-sm px-2"
                                placeholder="0"
                                min="0"
                                step="0.5"
                                id={`custom-offset-${station}`}
                              />
                              <select
                                className="h-7 border border-gray-300 rounded-md text-sm px-1"
                                id={`side-select-${station}`}
                                defaultValue="left"
                              >
                                <option value="left">Left</option>
                                <option value="right">Right</option>
                              </select>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const offsetInput =
                                          document.getElementById(
                                            `custom-offset-${station}`
                                          );
                                        const sideSelect =
                                          document.getElementById(
                                            `side-select-${station}`
                                          );

                                        const offsetValue =
                                          parseFloat(offsetInput.value) || 0;
                                        const side =
                                          sideSelect.value
                                            .charAt(0)
                                            .toUpperCase() +
                                          sideSelect.value.slice(1);

                                        addOffsetPoint(
                                          station,
                                          side,
                                          offsetValue
                                        );

                                        // Reset input
                                        offsetInput.value = '';
                                      }}
                                      className="text-xs h-7"
                                    >
                                      <Plus size={14} className="mr-1" /> Add
                                      Point
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>
                                      Add a cross-section point with custom
                                      offset
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* Visual cross-section layout for expanded stations */}
                    {isExpanded && showCrossSections && hasCrossSections && (
                      <TableRow className="bg-gray-50 border-b border-gray-300">
                        <TableCell colSpan={totalColumns} className="p-0">
                          <div className="flex flex-col items-center bg-gradient-to-b from-blue-50 via-yellow-50 to-green-50 p-3">
                            {/* Left points - Top section */}
                            <div className="w-full pb-3 flex justify-center space-x-8">
                              {leftPoints.map((point, i) => (
                                <Tooltip key={`left-visual-${i}`}>
                                  <TooltipTrigger>
                                    <div
                                      className="flex flex-col items-center cursor-pointer"
                                      onClick={() => {
                                        const index = fields.findIndex(
                                          (f) => f.id === point.id
                                        );
                                        if (index >= 0) {
                                          document
                                            .getElementById(`row-${index}`)
                                            .scrollIntoView({
                                              behavior: 'smooth',
                                              block: 'center',
                                            });
                                        }
                                      }}
                                    >
                                      <Circle className="h-4 w-4 text-blue-500 fill-blue-200" />
                                      <span className="text-xs font-medium text-blue-700">
                                        {point.pointId} ({point.offset}m)
                                      </span>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>
                                      {point.pointId}: Left {point.offset}m
                                      {point.intermediateSight
                                        ? `, IS: ${point.intermediateSight}`
                                        : ''}
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              ))}
                            </div>

                            {/* Center line and center points */}
                            <div className="w-full py-2 border-t border-b border-dashed border-gray-300 bg-yellow-100 flex justify-center space-x-8">
                              {centerPoints.map((point, i) => (
                                <Tooltip key={`center-visual-${i}`}>
                                  <TooltipTrigger>
                                    <div
                                      className="flex flex-col items-center cursor-pointer"
                                      onClick={() => {
                                        const index = fields.findIndex(
                                          (f) => f.id === point.id
                                        );
                                        if (index >= 0) {
                                          document
                                            .getElementById(`row-${index}`)
                                            .scrollIntoView({
                                              behavior: 'smooth',
                                              block: 'center',
                                            });
                                        }
                                      }}
                                    >
                                      <Circle className="h-5 w-5 text-yellow-600 fill-yellow-200" />
                                      <span className="text-xs font-bold text-yellow-800">
                                        {point.pointId} (Center)
                                      </span>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>
                                      {point.pointId}: Center Point
                                      {point.backSight
                                        ? `, BS: ${point.backSight}`
                                        : ''}
                                      {point.intermediateSight
                                        ? `, IS: ${point.intermediateSight}`
                                        : ''}
                                      {point.foreSight
                                        ? `, FS: ${point.foreSight}`
                                        : ''}
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              ))}
                            </div>

                            {/* Right points - Bottom section */}
                            <div className="w-full pt-3 flex justify-center space-x-8">
                              {rightPoints.map((point, i) => (
                                <Tooltip key={`right-visual-${i}`}>
                                  <TooltipTrigger>
                                    <div
                                      className="flex flex-col items-center cursor-pointer"
                                      onClick={() => {
                                        const index = fields.findIndex(
                                          (f) => f.id === point.id
                                        );
                                        if (index >= 0) {
                                          document
                                            .getElementById(`row-${index}`)
                                            .scrollIntoView({
                                              behavior: 'smooth',
                                              block: 'center',
                                            });
                                        }
                                      }}
                                    >
                                      <Circle className="h-4 w-4 text-green-500 fill-green-200" />
                                      <span className="text-xs font-medium text-green-700">
                                        {point.pointId} ({point.offset}m)
                                      </span>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>
                                      {point.pointId}: Right {point.offset}m
                                      {point.intermediateSight
                                        ? `, IS: ${point.intermediateSight}`
                                        : ''}
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              ))}
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}

                    {/* Left points first */}
                    {isExpanded &&
                      leftPoints.map((field) => {
                        const index = fields.findIndex(
                          (f) => f.id === field.id
                        );
                        return renderPointRow(field, index, 'left');
                      })}

                    {/* Center points in the middle */}
                    {isExpanded &&
                      centerPoints.map((field) => {
                        const index = fields.findIndex(
                          (f) => f.id === field.id
                        );
                        return renderPointRow(field, index, 'center');
                      })}

                    {/* Right points at the bottom */}
                    {isExpanded &&
                      rightPoints.map((field) => {
                        const index = fields.findIndex(
                          (f) => f.id === field.id
                        );
                        return renderPointRow(field, index, 'right');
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

  // Helper function to render a point row
  function renderPointRow(field, index, type) {
    return (
      <TableRow
        key={field.id}
        id={`row-${index}`}
        className={`${getCrossSectionTypeColor(
          field.crossSectionType
        )} border-b border-gray-300`}
      >
        {/* Station name */}
        <TableCell className="border-r border-gray-300 p-1">
          <Controller
            name={`surveyPoints.${index}.stationName`}
            control={control}
            render={({ field }) => <BorderedInput {...field} />}
          />
        </TableCell>

        {/* Point ID */}
        <TableCell className="border-r border-gray-300 p-1">
          <Controller
            name={`surveyPoints.${index}.pointId`}
            control={control}
            render={({ field }) => <BorderedInput {...field} />}
          />
        </TableCell>

        {/* Side */}
        <TableCell
          className={`border-r border-gray-300 p-1 ${
            !showCrossSections ? 'hidden' : ''
          }`}
        >
          <Controller
            name={`surveyPoints.${index}.crossSectionType`}
            control={control}
            render={({ field }) => (
              <select
                {...field}
                className="w-full border border-gray-300 rounded-md p-1 text-sm"
                onChange={(e) => field.onChange(e.target.value)}
              >
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            )}
          />
        </TableCell>

        {/* Distance/Offset */}
        <TableCell className="border-r border-gray-300 p-1">
          <Controller
            name={`surveyPoints.${index}.offset`}
            control={control}
            render={({ field }) => (
              <BorderedInput
                {...field}
                type="number"
                step="0.001"
                value={field.value === null ? '' : field.value}
                onChange={(e) => {
                  field.onChange(
                    e.target.value === '' ? null : parseFloat(e.target.value)
                  );
                }}
              />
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
                value={inputField.value === null ? '' : inputField.value}
                onChange={(e) => {
                  inputField.onChange(
                    e.target.value === '' ? null : parseFloat(e.target.value)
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
                value={field.value === null ? '' : field.value}
                onChange={(e) => {
                  field.onChange(
                    e.target.value === '' ? null : parseFloat(e.target.value)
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
                value={field.value === null ? '' : field.value}
                onChange={(e) => {
                  field.onChange(
                    e.target.value === '' ? null : parseFloat(e.target.value)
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
                    {field.value != null ? field.value.toFixed(3) : ''}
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
                    {field.value != null ? field.value.toFixed(3) : ''}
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
                    {field.value != null ? field.value.toFixed(3) : ''}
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
            render={({ field }) => <BorderedInput {...field} />}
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
  }
};

export default SurveyPointsTable;
