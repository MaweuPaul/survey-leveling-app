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
import { RotateCw, AlertCircle, Info } from 'lucide-react';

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
      <div className="space-y-4">
        <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
          <h3 className="text-lg font-medium text-amber-800 mb-2">
            Survey Calculation
          </h3>
          <p className="text-sm text-amber-600 mb-2">
            Loading calculation method...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
        <h3 className="text-lg font-medium text-amber-800 mb-2">
          Survey Calculation
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          Select a calculation method and click '
          {hasUnappliedChanges ? 'Apply & Recalculate' : 'Recalculate'}' to
          generate {hasUnappliedChanges ? 'new' : ''} results.
        </p>

        <div>
          <div className="mb-4">
            <Label
              htmlFor="calculation-method"
              className="text-sm font-medium text-gray-700 mb-1 block"
            >
              Calculation Method
            </Label>
            <div className="flex items-center gap-2">
              <div className="flex-grow">
                <Select
                  value={currentMethod}
                  onValueChange={(value) => {
                    onMethodChange(value);
                  }}
                  disabled={isLoading}
                >
                  <SelectTrigger
                    id="calculation-method"
                    className={`w-full border-gray-300 focus:border-amber-500 focus:ring focus:ring-amber-200 focus:ring-opacity-50 ${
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

              <Button
                type="button"
                onClick={() => onRecalculate(currentMethod)}
                disabled={isLoading}
                className={`${
                  hasUnappliedChanges
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-amber-400 hover:bg-amber-500'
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

            {hasUnappliedChanges && (
              <div className="flex items-center gap-1 mt-1 text-amber-600 text-xs">
                <AlertCircle size={12} />
                <span>Click 'Apply & Recalculate' to apply this method</span>
              </div>
            )}
          </div>

          {hasUnappliedChanges && (
            <div className="p-2 bg-amber-100 border border-amber-200 rounded-md text-sm text-amber-800 flex items-start gap-2">
              <Info size={16} className="text-amber-500 mt-0.5 flex-shrink-0" />
              <div>
                <p>
                  The calculation method has been changed but not yet applied.
                </p>
                <p>
                  Click "Apply & Recalculate" to see results with{' '}
                  {getMethodDisplayName(currentMethod)}.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Method descriptions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div className="p-3 bg-gray-50 rounded-lg">
          <p className="font-semibold text-gray-800 mb-1">Rise and Fall:</p>
          <p className="text-gray-600">
            Uses the difference in readings between adjacent points
          </p>
        </div>
        <div className="p-3 bg-gray-50 rounded-lg">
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
