import React, { useState } from 'react';
import { Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import BorderedInput from './BorderedInput';
import { cn } from '@/lib/utils';

const SurveyPointsTable = ({
  fields,
  control,
  handleDeletePoint,
  calculationType = 'riseAndFall',
}) => {
  // State to track expanded rows in mobile view
  const [expandedRows, setExpandedRows] = useState({});

  const toggleRowExpansion = (index) => {
    setExpandedRows((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <>
      {/* Desktop Table View */}
      <div className="hidden md:block rounded-lg border border-gray-300 shadow-sm overflow-hidden w-full">
        <Table className="border-collapse">
          <TableHeader className="bg-gray-100">
            <TableRow className="border-b border-gray-300">
              <TableHead className="w-[8%] font-semibold text-sm text-gray-700 border-r border-gray-300 relative group p-2">
                Point ID
                <span className="ml-1 text-gray-500 text-xs cursor-help">
                  (?)
                </span>
                <div className="absolute left-0 top-full mt-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50 hidden group-hover:block">
                  Unique identifier for each survey point (e.g., P1, P2, etc.)
                </div>
              </TableHead>
              <TableHead className="w-[12%] font-semibold text-sm text-gray-700 border-r border-gray-300 relative group p-2">
                Station
                <span className="ml-1 text-gray-500 text-xs cursor-help">
                  (?)
                </span>
                <div className="absolute left-0 top-full mt-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50 hidden group-hover:block">
                  Location name or description (BM for benchmark, CP for change
                  point)
                </div>
              </TableHead>
              <TableHead className="w-[13%] font-semibold text-sm text-gray-700 border-r border-gray-300 relative group p-2">
                BS (m)
                <span className="ml-1 text-gray-500 text-xs cursor-help">
                  (?)
                </span>
                <div className="absolute left-0 top-full mt-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50 hidden group-hover:block">
                  Back Sight - Reading taken looking back toward a point of
                  known elevation
                </div>
              </TableHead>
              <TableHead className="w-[13%] font-semibold text-sm text-gray-700 border-r border-gray-300 relative group p-2">
                IS (m)
                <span className="ml-1 text-gray-500 text-xs cursor-help">
                  (?)
                </span>
                <div className="absolute left-0 top-full mt-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50 hidden group-hover:block">
                  Intermediate Sight - Used to record readings at points between
                  main setup points without changing the instrument position.
                </div>
              </TableHead>
              <TableHead className="w-[13%] font-semibold text-sm text-gray-700 border-r border-gray-300 relative group p-2">
                FS (m)
                <span className="ml-1 text-gray-500 text-xs cursor-help">
                  (?)
                </span>
                <div className="absolute left-0 top-full mt-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50 hidden group-hover:block">
                  Fore Sight - Reading taken looking forward to determine a new
                  elevation
                </div>
              </TableHead>
              <TableHead className="w-[13%] font-semibold text-sm text-gray-700 border-r border-gray-300 relative group p-2">
                Interval (m)
                <span className="ml-1 text-gray-500 text-xs cursor-help">
                  (?)
                </span>
                <div className="absolute left-0 top-full mt-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50 hidden group-hover:block">
                  Distance between consecutive surveying points
                </div>
              </TableHead>
              <TableHead className="w-[18%] font-semibold text-sm text-gray-700 border-r border-gray-300 relative group p-2">
                Remarks
                <span className="ml-1 text-gray-500 text-xs cursor-help">
                  (?)
                </span>
                <div className="absolute left-0 top-full mt-1 w-64 p-2 bg-white shadow-lg rounded border border-gray-200 text-xs text-gray-600 z-50 hidden group-hover:block">
                  Additional notes about the survey point (e.g., description of
                  location or special conditions)
                </div>
              </TableHead>
              <TableHead className="w-[10%] font-semibold text-sm text-gray-700 p-2 text-center"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.length > 0 ? (
              fields.map((field, index) => {
                const isFirstPoint = index === 0;
                const isLastPoint = index === fields.length - 1;

                return (
                  <TableRow
                    key={field.id}
                    className={
                      index % 2 === 0
                        ? 'bg-white border-b border-gray-300'
                        : 'bg-gray-50 border-b border-gray-300'
                    }
                  >
                    <TableCell className="p-1 border-r border-gray-300">
                      <Controller
                        name={`surveyPoints.${index}.pointId`}
                        control={control}
                        render={({ field }) => (
                          <BorderedInput {...field} readOnly={index === 0} />
                        )}
                      />
                    </TableCell>
                    <TableCell className="p-1 border-r border-gray-300">
                      <Controller
                        name={`surveyPoints.${index}.stationName`}
                        control={control}
                        render={({ field }) => (
                          <BorderedInput {...field} readOnly={index === 0} />
                        )}
                      />
                    </TableCell>
                    <TableCell className="p-1 border-r border-gray-300">
                      <Controller
                        name={`surveyPoints.${index}.backSight`}
                        control={control}
                        render={({ field }) => (
                          <BorderedInput
                            {...field}
                            type="number"
                            step="0.001"
                            value={field.value === null ? '' : field.value}
                            onChange={(e) => {
                              field.onChange(
                                e.target.value === '' ? null : e.target.value
                              );
                            }}
                            disabled={isLastPoint}
                          />
                        )}
                      />
                    </TableCell>
                    <TableCell className="p-1 border-r border-gray-300">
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
                                e.target.value === '' ? null : e.target.value
                              );
                            }}
                            disabled={index === 0}
                          />
                        )}
                      />
                    </TableCell>
                    <TableCell className="p-1 border-r border-gray-300">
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
                                e.target.value === '' ? null : e.target.value
                              );
                            }}
                            disabled={isFirstPoint}
                          />
                        )}
                      />
                    </TableCell>
                    <TableCell className="p-1 border-r border-gray-300">
                      <Controller
                        name={`surveyPoints.${index}.interval`}
                        control={control}
                        render={({ field }) => (
                          <BorderedInput
                            {...field}
                            type="number"
                            step="0.001"
                            value={field.value === null ? '' : field.value}
                            onChange={(e) => {
                              field.onChange(
                                e.target.value === '' ? null : e.target.value
                              );
                            }}
                          />
                        )}
                      />
                    </TableCell>
                    <TableCell className="p-1 border-r border-gray-300">
                      <Controller
                        name={`surveyPoints.${index}.remarks`}
                        control={control}
                        render={({ field }) => (
                          <BorderedInput {...field} readOnly={index === 0} />
                        )}
                      />
                    </TableCell>
                    <TableCell className="p-1 text-center">
                      <Button
                        type="button"
                        onClick={() => handleDeletePoint(index)}
                        size="sm"
                        className={
                          index === 0
                            ? 'bg-amber-500 hover:bg-amber-600 text-white border border-amber-600 px-3 py-1 h-8'
                            : 'bg-red-500 hover:bg-red-600 text-white border border-red-600 px-3 py-1 h-8'
                        }
                      >
                        <Trash2 size={15} className="mr-1" />
                        {index === 0 ? 'Delete BM' : 'Delete'}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center p-4 text-gray-500 italic"
                >
                  No survey points added. Click "Add Point" to start.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile View */}
      <div className="md:hidden space-y-4">
        {fields.length > 0 ? (
          fields.map((field, index) => {
            const isFirstPoint = index === 0;
            const isLastPoint = index === fields.length - 1;
            const isExpanded = expandedRows[index] || false;

            return (
              <div
                key={field.id}
                className={cn(
                  'border border-gray-300 rounded-lg overflow-hidden',
                  index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                )}
              >
                {/* Header Row - Always visible */}
                <div
                  className="flex items-center justify-between p-3 border-b border-gray-200 cursor-pointer"
                  onClick={() => toggleRowExpansion(index)}
                >
                  <div className="flex items-center space-x-2">
                    <Controller
                      name={`surveyPoints.${index}.pointId`}
                      control={control}
                      render={({ field }) => (
                        <div className="font-medium">
                          {field.value || `Point ${index + 1}`}
                        </div>
                      )}
                    />
                    <Controller
                      name={`surveyPoints.${index}.stationName`}
                      control={control}
                      render={({ field }) => (
                        <div className="text-sm text-gray-500">
                          {field.value || '-'}
                        </div>
                      )}
                    />
                  </div>
                  <div className="flex items-center">
                    <Button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePoint(index);
                      }}
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 mr-1"
                    >
                      <Trash2
                        size={16}
                        className={
                          index === 0 ? 'text-amber-500' : 'text-red-500'
                        }
                      />
                    </Button>
                    {isExpanded ? (
                      <ChevronUp size={18} className="text-gray-500" />
                    ) : (
                      <ChevronDown size={18} className="text-gray-500" />
                    )}
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="p-3 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">
                          Point ID
                        </div>
                        <Controller
                          name={`surveyPoints.${index}.pointId`}
                          control={control}
                          render={({ field }) => (
                            <BorderedInput {...field} readOnly={index === 0} />
                          )}
                        />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">
                          Station
                        </div>
                        <Controller
                          name={`surveyPoints.${index}.stationName`}
                          control={control}
                          render={({ field }) => (
                            <BorderedInput {...field} readOnly={index === 0} />
                          )}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">
                          BS (m)
                        </div>
                        <Controller
                          name={`surveyPoints.${index}.backSight`}
                          control={control}
                          render={({ field }) => (
                            <BorderedInput
                              {...field}
                              type="number"
                              step="0.001"
                              value={field.value === null ? '' : field.value}
                              onChange={(e) => {
                                field.onChange(
                                  e.target.value === '' ? null : e.target.value
                                );
                              }}
                              disabled={isLastPoint}
                            />
                          )}
                        />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">
                          FS (m)
                        </div>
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
                                  e.target.value === '' ? null : e.target.value
                                );
                              }}
                              disabled={isFirstPoint}
                            />
                          )}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">
                          IS (m)
                        </div>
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
                                  e.target.value === '' ? null : e.target.value
                                );
                              }}
                              disabled={index === 0}
                            />
                          )}
                        />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">
                          Interval (m)
                        </div>
                        <Controller
                          name={`surveyPoints.${index}.interval`}
                          control={control}
                          render={({ field }) => (
                            <BorderedInput
                              {...field}
                              type="number"
                              step="0.001"
                              value={field.value === null ? '' : field.value}
                              onChange={(e) => {
                                field.onChange(
                                  e.target.value === '' ? null : e.target.value
                                );
                              }}
                            />
                          )}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-gray-700 mb-1">
                        Remarks
                      </div>
                      <Controller
                        name={`surveyPoints.${index}.remarks`}
                        control={control}
                        render={({ field }) => (
                          <BorderedInput {...field} readOnly={index === 0} />
                        )}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-6 text-gray-500 italic border border-gray-300 rounded-lg bg-white">
            No survey points added. Click "Add Point" to start.
          </div>
        )}
      </div>
    </>
  );
};

export default SurveyPointsTable;
