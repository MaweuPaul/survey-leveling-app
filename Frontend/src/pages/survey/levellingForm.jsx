import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import DatePicker from 'react-datepicker';
import { useAuth } from '@/Hooks/useAuth';
import { useToast } from '@/Hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Loader2,
  Plus,
  Trash2,
  CalendarIcon,
  Save,
  CornerDownLeft,
} from 'lucide-react';
import { createSurvey } from '@/services/surveyService';
import { getInstruments } from '@/services/intruments';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import 'react-datepicker/dist/react-datepicker.css';

const LevelingSurveyForm = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [instruments, setInstruments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const defaultValues = {
    projectName: '',
    projectLocation: '',
    company: user?.company || '',
    surveyor: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
    startBenchMark: '',
    weather: 'Sunny',
    instrument: '',
    date: new Date(),
    surveyPoints: [
      {
        pointId: 'P1',
        stationName: 'BM',
        backSight: '',
        foreSight: null,
        interval: 0,
        remarks: 'Starting Benchmark',
      },
    ],
  };

  const form = useForm({ defaultValues });
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'surveyPoints',
  });

  const surveyPoints = watch('surveyPoints');

  // Load instruments on component mount
  useEffect(() => {
    const fetchInstruments = async () => {
      setLoading(true);
      try {
        const response = await getInstruments();
        console.log('API Response:', response);

        // Properly extract the instruments array from the response
        if (response && response.data && response.data.instruments) {
          setInstruments(response.data.instruments);
        } else {
          // Fallback if the structure is different than expected
          setInstruments([]);
          console.error('Unexpected API response structure:', response);
        }
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to load instruments. ' + error.message,
          variant: 'destructive',
        });
        setInstruments([]);
      } finally {
        setLoading(false);
      }
    };

    fetchInstruments();
  }, [toast]);

  // Apply leveling survey rules to the last point
  useEffect(() => {
    if (surveyPoints.length > 0) {
      const lastIndex = surveyPoints.length - 1;

      // First point can only have BS
      if (lastIndex === 0) {
        setValue(`surveyPoints.${lastIndex}.foreSight`, null);
      }

      // Last point can only have FS
      setValue(
        `surveyPoints.${lastIndex}.backSight`,
        lastIndex === 0 ? surveyPoints[lastIndex].backSight : null
      );
    }
  }, [surveyPoints.length, setValue]);

  const addNewPoint = () => {
    const pointCount = fields.length + 1;

    const newPoint = {
      pointId: `P${pointCount}`,
      stationName:
        pointCount === 1
          ? 'BM'
          : pointCount === 2
          ? 'CP1'
          : `CP${pointCount - 1}`,
      backSight: '',
      foreSight: '',
      interval: 0,
      remarks:
        pointCount === 1
          ? 'Starting Benchmark'
          : pointCount === 2
          ? 'Change Point'
          : pointCount === fields.length + 1
          ? 'Closing Point'
          : 'Change Point',
    };

    append(newPoint);
  };

  const onSubmit = async (data) => {
    // Validate survey structure
    if (data.surveyPoints.length < 2) {
      toast({
        title: 'Validation Error',
        description: 'A survey must have at least 2 points.',
        variant: 'destructive',
      });
      return;
    }

    // First point should only have BS
    if (data.surveyPoints[0].foreSight) {
      toast({
        title: 'Validation Error',
        description: 'First point (Benchmark) must have only backSight.',
        variant: 'destructive',
      });
      return;
    }

    // Last point should only have FS
    const lastIdx = data.surveyPoints.length - 1;
    if (data.surveyPoints[lastIdx].backSight) {
      toast({
        title: 'Validation Error',
        description: 'Last point must have only foreSight.',
        variant: 'destructive',
      });
      return;
    }

    // Middle points should have both BS and FS
    for (let i = 1; i < lastIdx; i++) {
      if (!data.surveyPoints[i].backSight || !data.surveyPoints[i].foreSight) {
        toast({
          title: 'Validation Error',
          description: `Change point ${i} must have both backSight and foreSight.`,
          variant: 'destructive',
        });
        return;
      }
    }

    // Convert numerical values
    data.startBenchMark = parseFloat(data.startBenchMark);
    data.surveyPoints = data.surveyPoints.map((point) => ({
      ...point,
      backSight: point.backSight ? parseFloat(point.backSight) : null,
      foreSight: point.foreSight ? parseFloat(point.foreSight) : null,
      interval: point.interval ? parseFloat(point.interval) : 0,
    }));

    setIsSubmitting(true);

    try {
      const response = await createSurvey(data);
      toast({
        title: 'Success',
        description: 'Survey saved successfully!',
      });
      navigate(`/surveys/${response.data._id}`);
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save survey',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit)}>
          <Card className="bg-white shadow-md rounded-xl overflow-hidden border-0">
            <CardHeader className="bg-gradient-to-r from-yellow-50 to-amber-50 border-b border-yellow-100 pb-8">
              <div className="flex items-center space-x-2">
                <Badge
                  variant="outline"
                  className="px-3 py-1 bg-yellow-100 text-yellow-800 border-yellow-200"
                >
                  Leveling
                </Badge>
                <CardTitle className="text-2xl font-bold text-gray-800">
                  Create Survey
                </CardTitle>
              </div>
              <CardDescription className="text-gray-600">
                Enter survey details and add leveling points below
              </CardDescription>
            </CardHeader>

            <CardContent className="p-6 space-y-8">
              {/* Survey metadata section */}
              <section>
                <h3 className="text-base font-medium text-gray-900 mb-4">
                  Survey Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={control}
                    name="projectName"
                    rules={{ required: 'Project name is required' }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Name</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="e.g. Downtown Elevation Survey"
                            className="rounded-md"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={control}
                    name="projectLocation"
                    rules={{ required: 'Project location is required' }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Location</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="e.g. Main Street, City"
                            className="rounded-md"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={control}
                    name="company"
                    rules={{ required: 'Company is required' }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company</FormLabel>
                        <FormControl>
                          <Input {...field} className="rounded-md" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={control}
                    name="surveyor"
                    rules={{ required: 'Surveyor name is required' }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Surveyor</FormLabel>
                        <FormControl>
                          <Input {...field} className="rounded-md" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={control}
                    name="startBenchMark"
                    rules={{
                      required: 'Benchmark elevation is required',
                      pattern: {
                        value: /^-?\d*\.?\d*$/,
                        message: 'Please enter a valid number',
                      },
                    }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Benchmark Elevation (m)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            step="0.001"
                            placeholder="e.g. 23.918"
                            className="rounded-md"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={control}
                    name="weather"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weather</FormLabel>
                        <FormControl>
                          <Select {...field} className="rounded-md h-10">
                            <option value="Sunny">Sunny</option>
                            <option value="Cloudy">Cloudy</option>
                            <option value="Rainy">Rainy</option>
                            <option value="Windy">Windy</option>
                            <option value="Snowy">Snowy</option>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={control}
                    name="date"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Survey Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn(
                                  'w-full pl-3 text-left font-normal',
                                  !field.value && 'text-muted-foreground'
                                )}
                              >
                                {field.value ? (
                                  format(field.value, 'PPPP')
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <DatePicker
                              selected={field.value}
                              onChange={(date) => field.onChange(date)}
                              inline
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={control}
                    name="instrument"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Instrument</FormLabel>
                        <FormControl>
                          <Select
                            {...field}
                            disabled={loading || instruments.length === 0}
                            className="rounded-md h-10"
                          >
                            <option value="">Select an instrument</option>
                            {Array.isArray(instruments) &&
                            instruments.length > 0 ? (
                              instruments.map((instrument) => (
                                <option
                                  key={instrument._id}
                                  value={instrument._id}
                                >
                                  {instrument.type} - {instrument.manufacturer}{' '}
                                  {instrument.model} (SN:{' '}
                                  {instrument.serialNumber})
                                </option>
                              ))
                            ) : (
                              <option value="" disabled>
                                {loading
                                  ? 'Loading instruments...'
                                  : 'No instruments available'}
                              </option>
                            )}
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>

              <Separator className="my-6" />

              {/* Survey points section */}
              <section>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-base font-medium text-gray-900">
                    Survey Points
                  </h3>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          onClick={addNewPoint}
                          size="sm"
                          className="bg-yellow-500 hover:bg-yellow-600 text-white"
                        >
                          <Plus size={16} className="mr-1" /> Add Point
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Add a new survey point</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-gray-50">
                      <TableRow>
                        <TableHead className="w-[8%]">Point ID</TableHead>
                        <TableHead className="w-[12%]">Station</TableHead>
                        <TableHead className="w-[15%]">BS (m)</TableHead>
                        <TableHead className="w-[15%]">FS (m)</TableHead>
                        <TableHead className="w-[15%]">Interval (m)</TableHead>
                        <TableHead className="w-[25%]">Remarks</TableHead>
                        <TableHead className="w-[10%] text-right"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fields.length > 0 ? (
                        fields.map((field, index) => {
                          const isFirstPoint = index === 0;
                          const isLastPoint = index === fields.length - 1;
                          const isMiddlePoint = !isFirstPoint && !isLastPoint;

                          return (
                            <TableRow
                              key={field.id}
                              className={
                                index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                              }
                            >
                              <TableCell>
                                <Controller
                                  name={`surveyPoints.${index}.pointId`}
                                  control={control}
                                  render={({ field }) => (
                                    <Input
                                      {...field}
                                      className="w-full h-9 text-sm"
                                    />
                                  )}
                                />
                              </TableCell>
                              <TableCell>
                                <Controller
                                  name={`surveyPoints.${index}.stationName`}
                                  control={control}
                                  render={({ field }) => (
                                    <Input
                                      {...field}
                                      className="w-full h-9 text-sm"
                                    />
                                  )}
                                />
                              </TableCell>
                              <TableCell>
                                <Controller
                                  name={`surveyPoints.${index}.backSight`}
                                  control={control}
                                  render={({ field }) => (
                                    <Input
                                      {...field}
                                      type="number"
                                      step="0.001"
                                      className="w-full h-9 text-sm"
                                      value={
                                        field.value === null ? '' : field.value
                                      }
                                      onChange={(e) => {
                                        field.onChange(
                                          e.target.value === ''
                                            ? null
                                            : e.target.value
                                        );
                                      }}
                                      disabled={isLastPoint}
                                    />
                                  )}
                                />
                              </TableCell>
                              <TableCell>
                                <Controller
                                  name={`surveyPoints.${index}.foreSight`}
                                  control={control}
                                  render={({ field }) => (
                                    <Input
                                      {...field}
                                      type="number"
                                      step="0.001"
                                      className="w-full h-9 text-sm"
                                      value={
                                        field.value === null ? '' : field.value
                                      }
                                      onChange={(e) => {
                                        field.onChange(
                                          e.target.value === ''
                                            ? null
                                            : e.target.value
                                        );
                                      }}
                                      disabled={isFirstPoint}
                                    />
                                  )}
                                />
                              </TableCell>
                              <TableCell>
                                <Controller
                                  name={`surveyPoints.${index}.interval`}
                                  control={control}
                                  render={({ field }) => (
                                    <Input
                                      {...field}
                                      type="number"
                                      step="0.001"
                                      className="w-full h-9 text-sm"
                                      value={
                                        field.value === null ? '' : field.value
                                      }
                                      onChange={(e) => {
                                        field.onChange(
                                          e.target.value === ''
                                            ? null
                                            : e.target.value
                                        );
                                      }}
                                    />
                                  )}
                                />
                              </TableCell>
                              <TableCell>
                                <Controller
                                  name={`surveyPoints.${index}.remarks`}
                                  control={control}
                                  render={({ field }) => (
                                    <Input
                                      {...field}
                                      className="w-full h-9 text-sm"
                                    />
                                  )}
                                />
                              </TableCell>
                              <TableCell className="text-right">
                                {fields.length > 1 && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => remove(index)}
                                  >
                                    <Trash2 size={16} />
                                  </Button>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="h-24 text-center text-muted-foreground"
                          >
                            No survey points. Click "Add Point" to begin.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                {fields.length > 1 && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    <ul className="list-disc pl-5 space-y-1">
                      <li>First point should only have backSight (BS)</li>
                      <li>Last point should only have foreSight (FS)</li>
                      <li>Middle points should have both BS and FS</li>
                    </ul>
                  </div>
                )}
              </section>
            </CardContent>

            <CardFooter className="bg-gray-50 py-4 px-6 flex justify-end space-x-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/surveys')}
                disabled={isSubmitting}
                className="rounded-md"
              >
                <CornerDownLeft className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-yellow-500 hover:bg-yellow-600 text-white rounded-md"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Survey
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </div>
  );
};

export default LevelingSurveyForm;
