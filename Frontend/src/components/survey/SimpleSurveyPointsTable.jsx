import React from 'react';
import { Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight, Trash2, Plus } from 'lucide-react';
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

const SimpleSurveyPointsTable = ({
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
  const [expandedStations, setExpandedStations] = React.useState({});

  const toggleStation = (station) => {
    setExpandedStations((prev) => ({
      ...prev,
      [station]: !prev[station],
    }));
  };

  // Calculate the total number of columns
  const totalColumns = showCalculations ? 11 : 8;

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
                Chainage (m)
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
                const isExpanded = expandedStations[station] !== false; // Default to expanded

                return (
                  <React.Fragment key={station}>
                    {/* Station header row */}
                    <TableRow className="bg-gray-50 border-b border-gray-300">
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
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* Station points (shown when expanded) */}
                    {isExpanded &&
                      stationPoints.map((field, pointIndex) => {
                        const index = fields.findIndex(
                          (f) => f.id === field.id
                        );

                        return (
                          <TableRow
                            key={field.id}
                            className="bg-white border-b border-gray-300"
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

                            {/* Chainage/Interval */}
                            <TableCell className="border-r border-gray-300 p-1">
                              <Controller
                                name={`surveyPoints.${index}.interval`}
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

export default SimpleSurveyPointsTable;
