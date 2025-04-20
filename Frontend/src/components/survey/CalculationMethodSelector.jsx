import React from 'react';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { RotateCw, AlertCircle } from 'lucide-react';

// Helper function to get the display name for a calculation method
const getMethodDisplayName = (method) => {
  if (method === 'heightOfCollimation' || method === 'hoc') {
    return 'Height of Collimation';
  } else if (method === 'riseAndFall') {
    return 'Rise and Fall';
  } else {
    return method || 'Unknown';
  }
};

const CalculationMethodSelector = ({
  currentMethod,
  onMethodChange,
  isLoading = false,
  hasCalculationResults = false,
  onRecalculate = () => {},
  activeMethod,
}) => {
  const hasUnappliedChanges = currentMethod !== activeMethod;

  // If currentMethod is null, return a loading state
  if (currentMethod === null) {
    return (
      <div className="space-y-6">
        <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
          <h3 className="text-lg font-medium text-blue-800 mb-2">
            Survey Calculation
          </h3>
          <p className="text-sm text-blue-600 mb-4">
            Loading calculation method...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <h3 className="text-lg font-medium text-blue-800 mb-2">
          Survey Calculation
        </h3>
        <p className="text-sm text-blue-600 mb-4">
          Select a calculation method and click the "Recalculate" button to
          generate survey results.
        </p>

        <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
          <div className="flex-grow">
            <Label
              htmlFor="calculation-method"
              className="text-sm font-medium text-gray-700 mb-1 block"
            >
              Calculation Method
            </Label>
            <div className="flex items-center space-x-2">
              <Select
                value={currentMethod}
                onValueChange={(value) => {
                  onMethodChange(value);
                }}
                disabled={isLoading}
              >
                <SelectTrigger
                  id="calculation-method"
                  className={`w-full border-gray-300 focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50 ${
                    hasUnappliedChanges ? 'border-amber-400' : ''
                  }`}
                >
                  <SelectValue>
                    {getMethodDisplayName(currentMethod)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="riseAndFall">Rise and Fall</SelectItem>
                  <SelectItem value="heightOfCollimation">
                    Height of Collimation
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {hasUnappliedChanges && (
              <div className="flex items-center gap-1 mt-1 text-amber-600 text-xs">
                <AlertCircle size={12} />
                <span>Click Recalculate to apply this method</span>
              </div>
            )}
          </div>

          <Button
            type="button"
            onClick={() => onRecalculate(currentMethod)}
            disabled={isLoading}
            className={`${
              hasUnappliedChanges
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'bg-blue-600 hover:bg-blue-700'
            } text-white`}
          >
            <RotateCw
              size={16}
              className={`mr-2 ${isLoading ? 'animate-spin' : ''}`}
            />
            {isLoading
              ? 'Calculating...'
              : hasUnappliedChanges
              ? 'Apply & Recalculate'
              : 'Recalculate'}
          </Button>
        </div>
      </div>

      <div className="flex items-center bg-gray-50 p-2 rounded-md text-sm text-gray-700 mb-2">
        <span className="font-medium">Current active method: </span>
        <span className="ml-2">{getMethodDisplayName(activeMethod)}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div className="p-4 bg-gray-50 rounded-lg">
          <p className="font-semibold text-gray-800 mb-1">Rise and Fall:</p>
          <p className="text-gray-600">
            Uses the difference in readings between adjacent points
          </p>
        </div>
        <div className="p-4 bg-gray-50 rounded-lg">
          <p className="font-semibold text-gray-800 mb-1">
            Height of Collimation:
          </p>
          <p className="text-gray-600">
            Uses the height of the line of sight above datum
          </p>
        </div>
      </div>
    </div>
  );
};

export default CalculationMethodSelector;
