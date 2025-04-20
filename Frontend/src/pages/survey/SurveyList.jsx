import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/Hooks/use-toast';
import {
  Trash2 as DeleteIcon,
  PenSquare as EditIcon,
  Eye as ViewIcon,
  Plus as AddIcon,
  Loader2,
  Search,
  SlidersHorizontal,
  ChevronUp,
  ChevronDown,
  FileText,
  Calendar,
  Tag,
  MapPin,
  Building,
  User,
  AlertTriangle,
  CheckCircle,
  CheckSquare,
  Square,
} from 'lucide-react';
import { getSurveys, deleteSurvey } from '../../services/surveyService';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { useQuery } from '@tanstack/react-query';
import { queryClient } from '@/lib/react-query';

const LevelSurveyList = () => {
  const [filteredSurveys, setFilteredSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [surveyToDelete, setSurveyToDelete] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({
    key: 'surveyDate',
    direction: 'desc',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedSurveys, setSelectedSurveys] = useState([]);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [isDeletingMultiple, setIsDeletingMultiple] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const { data, isLoading, error } = useQuery({
    queryKey: ['surveys'],
    queryFn: async () => {
      console.log('Fetching surveys data...');
      try {
        // Always fetch with calculate=true to get calculation status
        const result = await getSurveys({ calculate: true });
        console.log('Complete API Response:', result);

        // The API response has this structure: { success: true, count: 30, surveys: [...] }
        if (result && result.success && Array.isArray(result.surveys)) {
          console.log('Survey count from API:', result.count);
          console.log('Surveys array from API:', result.surveys);
          return result.surveys;
        } else {
          console.error('Unexpected API response structure:', result);
          return [];
        }
      } catch (err) {
        console.error('Error in query function:', err);
        throw err;
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    onError: (error) => {
      console.error('Error fetching surveys:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to fetch level surveys',
        variant: 'destructive',
      });
    },
  });

  const surveysData = data || [];
  console.log('Current surveysData state:', surveysData);

  useEffect(() => {
    console.log('Processing survey data in useEffect');
    let result = [...surveysData];
    console.log('Initial result array:', result);

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (survey) =>
          survey.projectName.toLowerCase().includes(query) ||
          survey.projectLocation.toLowerCase().includes(query) ||
          survey.surveyor.toLowerCase().includes(query) ||
          survey.company.toLowerCase().includes(query) ||
          survey.surveyId.toLowerCase().includes(query)
      );
      console.log('After search filter:', result);
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      result = result.filter((survey) => survey.status === statusFilter);
      console.log('After status filter:', result);
    }

    // Apply sorting
    result.sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];

      // Handle dates appropriately
      if (sortConfig.key === 'surveyDate' || sortConfig.key === 'createdAt') {
        return sortConfig.direction === 'asc'
          ? new Date(aValue) - new Date(bValue)
          : new Date(bValue) - new Date(aValue);
      }

      // Handle numerical values
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortConfig.direction === 'asc'
          ? aValue - bValue
          : bValue - aValue;
      }

      // Handle strings
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortConfig.direction === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      return 0;
    });
    console.log('After sorting:', result);

    // Only update filteredSurveys, don't update surveys state
    setFilteredSurveys(result);
    console.log('FilteredSurveys set to:', result);
  }, [surveysData, searchQuery, statusFilter, sortConfig]);

  const handleViewSurvey = (surveyId) => {
    navigate(`/level/${surveyId}`);
  };

  const handleEditSurvey = (surveyId) => {
    navigate(`/level/edit/${surveyId}`);
  };

  const handleDeleteClick = (survey) => {
    setSurveyToDelete(survey);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      await deleteSurvey(surveyToDelete._id);
      toast({
        title: 'Success',
        description: 'Level survey deleted successfully',
      });
      queryClient.invalidateQueries(['surveys']);
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete level survey',
        variant: 'destructive',
      });
    } finally {
      setDeleteDialogOpen(false);
      setSurveyToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setSurveyToDelete(null);
  };

  const handleBulkDeleteClick = () => {
    if (selectedSurveys.length === 0) {
      toast({
        title: 'Selection Required',
        description: 'Please select at least one survey to delete',
        variant: 'default',
      });
      return;
    }
    setBulkDeleteDialogOpen(true);
  };

  const handleBulkDeleteConfirm = async () => {
    if (selectedSurveys.length === 0) return;

    setIsDeletingMultiple(true);
    try {
      // Use Promise.all to delete multiple surveys in parallel
      await Promise.all(
        selectedSurveys.map((surveyId) => deleteSurvey(surveyId))
      );

      toast({
        title: 'Success',
        description: `${selectedSurveys.length} surveys deleted successfully`,
      });

      // Reset selection
      setSelectedSurveys([]);

      // Refresh survey list
      queryClient.invalidateQueries(['surveys']);
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete some surveys',
        variant: 'destructive',
      });
    } finally {
      setBulkDeleteDialogOpen(false);
      setIsDeletingMultiple(false);
    }
  };

  const handleBulkDeleteCancel = () => {
    setBulkDeleteDialogOpen(false);
  };

  const handleSelectSurvey = (surveyId, isChecked) => {
    if (isChecked) {
      setSelectedSurveys((prev) => [...prev, surveyId]);
    } else {
      setSelectedSurveys((prev) => prev.filter((id) => id !== surveyId));
    }
  };

  const handleSelectAllSurveys = (isChecked) => {
    if (isChecked) {
      const allSurveyIds = filteredSurveys.map((survey) => survey._id);
      setSelectedSurveys(allSurveyIds);
    } else {
      setSelectedSurveys([]);
    }
  };

  const isAllSelected =
    filteredSurveys.length > 0 &&
    selectedSurveys.length === filteredSurveys.length;

  const handleCreateSurvey = () => {
    navigate('/level/new');
  };

  const handleSort = (key) => {
    setSortConfig((prevConfig) => ({
      key,
      direction:
        prevConfig.key === key && prevConfig.direction === 'asc'
          ? 'desc'
          : 'asc',
    }));
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSortConfig({
      key: 'surveyDate',
      direction: 'desc',
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-yellow-500" />
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-4 p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold">Level Surveys</h1>
              <p className="text-gray-500 text-sm mt-1">
                Browse and manage your level surveys
              </p>
            </div>
            <div className="flex gap-2">
              {selectedSurveys.length > 0 && (
                <Button
                  onClick={handleBulkDeleteClick}
                  variant="outline"
                  className="text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600 w-full md:w-auto"
                >
                  <DeleteIcon size={18} className="mr-2" />
                  Delete Selected ({selectedSurveys.length})
                </Button>
              )}
              <Button
                onClick={handleCreateSurvey}
                className="bg-yellow-500 hover:bg-yellow-600 text-white w-full md:w-auto"
              >
                <AddIcon size={18} className="mr-2" />
                New Survey
              </Button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search surveys..."
                className="pl-8 w-full"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={statusFilter}
                onValueChange={setStatusFilter}
                className="min-w-[150px]"
              >
                <SelectTrigger className="w-full md:w-[150px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowFilters(!showFilters)}
                className={showFilters ? 'bg-gray-100' : ''}
              >
                <SlidersHorizontal size={18} />
              </Button>
              {(searchQuery || statusFilter !== 'all' || showFilters) && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear
                </Button>
              )}
            </div>
          </div>

          {showFilters && (
            <div className="bg-gray-50 p-4 rounded-md border border-gray-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">Sort by</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowFilters(false)}
                >
                  Hide filters
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className={
                    sortConfig.key === 'surveyDate' ? 'bg-gray-100' : ''
                  }
                  onClick={() => handleSort('surveyDate')}
                >
                  Date
                  {sortConfig.key === 'surveyDate' &&
                    (sortConfig.direction === 'asc' ? (
                      <ChevronUp size={14} className="ml-1" />
                    ) : (
                      <ChevronDown size={14} className="ml-1" />
                    ))}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className={
                    sortConfig.key === 'projectName' ? 'bg-gray-100' : ''
                  }
                  onClick={() => handleSort('projectName')}
                >
                  Project Name
                  {sortConfig.key === 'projectName' &&
                    (sortConfig.direction === 'asc' ? (
                      <ChevronUp size={14} className="ml-1" />
                    ) : (
                      <ChevronDown size={14} className="ml-1" />
                    ))}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className={
                    sortConfig.key === 'projectLocation' ? 'bg-gray-100' : ''
                  }
                  onClick={() => handleSort('projectLocation')}
                >
                  Location
                  {sortConfig.key === 'projectLocation' &&
                    (sortConfig.direction === 'asc' ? (
                      <ChevronUp size={14} className="ml-1" />
                    ) : (
                      <ChevronDown size={14} className="ml-1" />
                    ))}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className={sortConfig.key === 'surveyor' ? 'bg-gray-100' : ''}
                  onClick={() => handleSort('surveyor')}
                >
                  Surveyor
                  {sortConfig.key === 'surveyor' &&
                    (sortConfig.direction === 'asc' ? (
                      <ChevronUp size={14} className="ml-1" />
                    ) : (
                      <ChevronDown size={14} className="ml-1" />
                    ))}
                </Button>
              </div>
            </div>
          )}

          {/* Survey summary stats */}
          <div className="flex flex-wrap justify-between items-center bg-gray-50 p-3 rounded-md text-sm text-gray-600">
            <div>
              {searchQuery || statusFilter !== 'all' ? (
                <p>
                  Showing{' '}
                  <span className="font-medium">{filteredSurveys.length}</span>{' '}
                  of <span className="font-medium">{surveysData.length}</span>{' '}
                  total surveys
                  {searchQuery && (
                    <span className="ml-1">
                      matching "<span className="italic">{searchQuery}</span>"
                    </span>
                  )}
                  {statusFilter !== 'all' && (
                    <span className="ml-1">
                      with status "
                      <span className="italic">{statusFilter}</span>"
                    </span>
                  )}
                </p>
              ) : (
                <p>
                  Showing{' '}
                  <span className="font-medium">{filteredSurveys.length}</span>{' '}
                  total surveys
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-2 sm:mt-0">
              {/* Calculation method */}
              <span className="text-xs flex items-center">
                <span className="inline-block w-2 h-2 rounded-full bg-blue-500 mr-1"></span>
                Rise & Fall
              </span>
              <span className="text-xs flex items-center">
                <span className="inline-block w-2 h-2 rounded-full bg-purple-500 mr-1"></span>
                Height of Collimation
              </span>
              <div className="border-l border-gray-300 h-4 mx-2 hidden sm:block"></div>

              {/* Calculation status */}
              <span className="text-xs flex items-center">
                <CheckCircle size={14} className="text-green-500 mr-1" />
                Within Tolerance
              </span>
              <span className="text-xs flex items-center">
                <AlertTriangle size={14} className="text-amber-500 mr-1" />
                Outside Tolerance
              </span>
              <span className="text-xs flex items-center">
                <span className="w-3 h-3 rounded-full bg-gray-200 mr-1 flex items-center justify-center">
                  <span className="text-gray-600 text-[8px]">?</span>
                </span>
                Not Calculated
              </span>

              <div className="border-l border-gray-300 h-4 mx-2 hidden sm:block"></div>

              {/* Survey status */}
              <span className="text-xs flex items-center">
                <span className="h-2 w-2 bg-green-500 rounded-full mr-1"></span>
                Completed
              </span>
              <span className="text-xs flex items-center">
                <span className="h-2 w-2 bg-yellow-500 rounded-full mr-1"></span>
                Draft
              </span>
            </div>
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            {filteredSurveys.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                {searchQuery || statusFilter !== 'all' ? (
                  <>
                    <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>No matching surveys found.</p>
                    <Button variant="link" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  </>
                ) : (
                  <>
                    <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>
                      No level surveys found. Create your first level survey!
                    </p>
                    <Button variant="link" onClick={handleCreateSurvey}>
                      Create new survey
                    </Button>
                  </>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                {/* Desktop Table View */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50">
                        <TableHead className="w-[40px]">
                          <div
                            className="flex items-center cursor-pointer"
                            onClick={() =>
                              handleSelectAllSurveys(!isAllSelected)
                            }
                          >
                            {isAllSelected ? (
                              <CheckSquare
                                size={16}
                                className="text-yellow-500"
                              />
                            ) : (
                              <Square size={16} className="text-gray-400" />
                            )}
                          </div>
                        </TableHead>
                        <TableHead className="w-[250px]">
                          Project / Survey ID
                        </TableHead>
                        <TableHead>Date / Location</TableHead>
                        <TableHead>Company / Surveyor</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Calculation Method</TableHead>
                        <TableHead>Tolerance</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSurveys.map((survey) => (
                        <TableRow
                          key={survey._id}
                          className="group hover:bg-gray-50"
                        >
                          <TableCell>
                            <div
                              className="cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectSurvey(
                                  survey._id,
                                  !selectedSurveys.includes(survey._id)
                                );
                              }}
                            >
                              {selectedSurveys.includes(survey._id) ? (
                                <CheckSquare
                                  size={16}
                                  className="text-yellow-500"
                                />
                              ) : (
                                <Square size={16} className="text-gray-400" />
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">
                            <div className="flex flex-col">
                              <span
                                className="text-blue-600 hover:underline cursor-pointer"
                                onClick={() => handleViewSurvey(survey._id)}
                              >
                                {survey.projectName}
                              </span>
                              <span className="text-xs text-gray-500 mt-1 flex items-center">
                                <Tag size={12} className="mr-1" />
                                {survey.surveyId}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="flex items-center text-gray-700">
                                <Calendar
                                  size={14}
                                  className="mr-1 text-gray-400"
                                />
                                {survey.surveyDate
                                  ? format(new Date(survey.surveyDate), 'PPP')
                                  : 'No date'}
                              </span>
                              <span className="text-xs text-gray-500 mt-1 flex items-center">
                                <MapPin size={12} className="mr-1" />
                                {survey.projectLocation}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="flex items-center text-gray-700">
                                <Building
                                  size={14}
                                  className="mr-1 text-gray-400"
                                />
                                {survey.company}
                              </span>
                              <span className="text-xs text-gray-500 mt-1 flex items-center">
                                <User size={12} className="mr-1" />
                                {survey.surveyor}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={`
                                ${
                                  survey.status === 'completed'
                                    ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                    : survey.status === 'in_progress'
                                    ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                    : survey.status === 'archived'
                                    ? 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                                    : survey.status === 'cancelled'
                                    ? 'bg-red-100 text-red-800 hover:bg-red-200'
                                    : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                                }
                              `}
                            >
                              {survey.status === 'completed'
                                ? 'Completed'
                                : survey.status === 'in_progress'
                                ? 'In Progress'
                                : survey.status === 'archived'
                                ? 'Archived'
                                : survey.status === 'cancelled'
                                ? 'Cancelled'
                                : 'Draft'}

                              {survey.status === 'draft' &&
                                survey.calculations &&
                                survey.calculations.isCalculated && (
                                  <span className="ml-1 text-xs bg-blue-100 text-blue-800 px-1 rounded-sm">
                                    (Needs update)
                                  </span>
                                )}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {survey.calculations && (
                              <div className="flex items-center gap-1">
                                <Badge
                                  className={`
                                    ${
                                      survey.calculations.calculationType ===
                                      'riseAndFall'
                                        ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                        : 'bg-purple-100 text-purple-800 hover:bg-purple-200'
                                    }
                                  `}
                                >
                                  {survey.calculations.calculationType ===
                                  'riseAndFall'
                                    ? 'Rise & Fall'
                                    : survey.calculations.calculationType ===
                                      'heightOfCollimation'
                                    ? 'Height of Collimation'
                                    : survey.calculations.calculationType ===
                                      'hoc'
                                    ? 'Height of Collimation'
                                    : survey.calculations.calculationType ||
                                      'Unknown'}
                                </Badge>
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            {survey.calculations ? (
                              <div className="flex items-center gap-1">
                                {survey.calculations.isCalculated ? (
                                  <>
                                    {survey.calculations.isWithinTolerance !==
                                    undefined ? (
                                      <>
                                        {survey.calculations
                                          .isWithinTolerance ? (
                                          <CheckCircle
                                            size={16}
                                            className="text-green-500"
                                          />
                                        ) : (
                                          <AlertTriangle
                                            size={16}
                                            className="text-amber-500"
                                          />
                                        )}
                                        <span
                                          className={`text-xs ${
                                            survey.calculations
                                              .isWithinTolerance
                                              ? 'text-green-600'
                                              : 'text-amber-600'
                                          }`}
                                        >
                                          {survey.calculations.isWithinTolerance
                                            ? 'Within'
                                            : 'Outside'}{' '}
                                          tolerance
                                          {survey.calculations.closingError && (
                                            <span className="ml-1">
                                              (
                                              {survey.calculations.closingError.toFixed(
                                                3
                                              )}
                                              mm)
                                            </span>
                                          )}
                                        </span>
                                      </>
                                    ) : (
                                      <span className="text-xs text-gray-500">
                                        Calculation incomplete
                                      </span>
                                    )}
                                  </>
                                ) : (
                                  <span className="text-xs text-gray-500">
                                    Not calculated
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-gray-500">
                                No data
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="invisible group-hover:visible flex justify-end space-x-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleViewSurvey(survey._id)}
                                className="h-8 w-8"
                              >
                                <ViewIcon size={16} className="text-blue-500" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditSurvey(survey._id)}
                                className="h-8 w-8"
                              >
                                <EditIcon
                                  size={16}
                                  className="text-amber-500"
                                />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteClick(survey)}
                                className="h-8 w-8"
                              >
                                <DeleteIcon
                                  size={16}
                                  className="text-red-500"
                                />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden">
                  {/* Mobile Select All Option */}
                  <div className="flex justify-between items-center p-4 border-b border-gray-200">
                    <div
                      className="flex items-center gap-2 cursor-pointer"
                      onClick={() => handleSelectAllSurveys(!isAllSelected)}
                    >
                      {isAllSelected ? (
                        <CheckSquare size={18} className="text-yellow-500" />
                      ) : (
                        <Square size={18} className="text-gray-400" />
                      )}
                      <span className="text-sm font-medium">
                        {isAllSelected ? 'Deselect All' : 'Select All'}
                      </span>
                    </div>
                    {selectedSurveys.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleBulkDeleteClick}
                        className="text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <DeleteIcon size={14} className="mr-1" />
                        Delete ({selectedSurveys.length})
                      </Button>
                    )}
                  </div>

                  {/* Survey Cards (existing code) */}
                  {filteredSurveys.map((survey) => (
                    <div
                      key={survey._id}
                      className="border-b border-gray-200 p-4 hover:bg-gray-50"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <div
                            className="cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectSurvey(
                                survey._id,
                                !selectedSurveys.includes(survey._id)
                              );
                            }}
                          >
                            {selectedSurveys.includes(survey._id) ? (
                              <CheckSquare
                                size={16}
                                className="text-yellow-500"
                              />
                            ) : (
                              <Square size={16} className="text-gray-400" />
                            )}
                          </div>
                          <div>
                            <h3
                              className="font-medium text-blue-600"
                              onClick={() => handleViewSurvey(survey._id)}
                            >
                              {survey.projectName}
                            </h3>
                            <div className="flex items-center text-xs text-gray-500 mt-1">
                              <Tag size={12} className="mr-1" />
                              {survey.surveyId}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <Badge
                            className={`
                            ${
                              survey.status === 'completed'
                                ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                : survey.status === 'in_progress'
                                ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                : survey.status === 'archived'
                                ? 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                                : survey.status === 'cancelled'
                                ? 'bg-red-100 text-red-800 hover:bg-red-200'
                                : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                            }
                          `}
                          >
                            {survey.status === 'completed'
                              ? 'Completed'
                              : survey.status === 'in_progress'
                              ? 'In Progress'
                              : survey.status === 'archived'
                              ? 'Archived'
                              : survey.status === 'cancelled'
                              ? 'Cancelled'
                              : 'Draft'}

                            {survey.status === 'draft' &&
                              survey.calculations &&
                              survey.calculations.isCalculated && (
                                <span className="ml-1 text-xs bg-blue-100 text-blue-800 px-1 rounded-sm">
                                  (Needs update)
                                </span>
                              )}
                          </Badge>

                          {survey.calculations &&
                            survey.calculations.calculationType && (
                              <Badge
                                className={`
                                ${
                                  survey.calculations.calculationType ===
                                  'riseAndFall'
                                    ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                    : 'bg-purple-100 text-purple-800 hover:bg-purple-200'
                                }
                              `}
                              >
                                {survey.calculations.calculationType ===
                                'riseAndFall'
                                  ? 'Rise & Fall'
                                  : survey.calculations.calculationType ===
                                      'heightOfCollimation' ||
                                    survey.calculations.calculationType ===
                                      'hoc'
                                  ? 'Height of Collimation'
                                  : survey.calculations.calculationType}
                              </Badge>
                            )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-sm mt-3">
                        <div>
                          <div className="flex items-center text-gray-700 mb-1">
                            <Calendar
                              size={14}
                              className="mr-1 text-gray-400"
                            />
                            {survey.surveyDate
                              ? format(new Date(survey.surveyDate), 'PPP')
                              : 'No date'}
                          </div>
                          <div className="flex items-center text-gray-500">
                            <MapPin size={12} className="mr-1" />
                            {survey.projectLocation}
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center text-gray-700 mb-1">
                            <Building
                              size={14}
                              className="mr-1 text-gray-400"
                            />
                            {survey.company}
                          </div>
                          <div className="flex items-center text-gray-500">
                            <User size={12} className="mr-1" />
                            {survey.surveyor}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between items-center mt-3">
                        <div className="flex items-center gap-1">
                          {survey.calculations ? (
                            <>
                              {survey.calculations.isCalculated ? (
                                <>
                                  {survey.calculations.isWithinTolerance !==
                                  undefined ? (
                                    <>
                                      {survey.calculations.isWithinTolerance ? (
                                        <CheckCircle
                                          size={16}
                                          className="text-green-500"
                                        />
                                      ) : (
                                        <AlertTriangle
                                          size={16}
                                          className="text-amber-500"
                                        />
                                      )}
                                      <span
                                        className={`text-xs ${
                                          survey.calculations.isWithinTolerance
                                            ? 'text-green-600'
                                            : 'text-amber-600'
                                        }`}
                                      >
                                        {survey.calculations.isWithinTolerance
                                          ? 'Within'
                                          : 'Outside'}{' '}
                                        tolerance
                                        {survey.calculations.closingError && (
                                          <span className="ml-1">
                                            (
                                            {survey.calculations.closingError.toFixed(
                                              3
                                            )}
                                            mm)
                                          </span>
                                        )}
                                      </span>
                                    </>
                                  ) : (
                                    <span className="text-xs text-gray-500">
                                      Calculation incomplete
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="text-xs text-gray-500">
                                  Not calculated
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-gray-500">
                              No data
                            </span>
                          )}
                        </div>

                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditSurvey(survey._id);
                            }}
                            className="h-8 w-8"
                          >
                            <EditIcon size={16} className="text-amber-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteClick(survey);
                            }}
                            className="h-8 w-8"
                          >
                            <DeleteIcon size={16} className="text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Single Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Survey</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-medium">
                {surveyToDelete?.projectName || 'this survey'}
              </span>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleDeleteCancel}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Dialog */}
      <AlertDialog
        open={bulkDeleteDialogOpen}
        onOpenChange={setBulkDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Multiple Surveys</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedSurveys.length} selected
              surveys? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleBulkDeleteCancel}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDeleteConfirm}
              className="bg-red-500 hover:bg-red-600 text-white"
              disabled={isDeletingMultiple}
            >
              {isDeletingMultiple ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete All Selected'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
};

export default LevelSurveyList;
