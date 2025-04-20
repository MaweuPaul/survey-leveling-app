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
  Calculator,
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
import { getAccessToken } from '../../services/axios';

const LevelSurveyList = () => {
  const [filteredSurveys, setFilteredSurveys] = useState([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [surveyToDelete, setSurveyToDelete] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({
    key: 'surveyDate',
    direction: 'desc',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Check authentication on component mount
  useEffect(() => {
    const token = getAccessToken();
    console.log(
      'Current authentication token:',
      token ? 'Token exists' : 'No token'
    );
    setIsAuthenticated(!!token);

    // Redirect to login if not authenticated
    if (!token) {
      toast({
        title: 'Authentication required',
        description: 'Please log in to view your surveys',
        variant: 'destructive',
      });
      navigate('/login');
    }
  }, [navigate, toast]);

  const { data, isLoading, error } = useQuery({
    queryKey: ['surveys'],
    enabled: isAuthenticated, // Only run query if authenticated
    queryFn: async () => {
      const response = await getSurveys();
      console.log('API Response:', response);

      // Handle different response formats gracefully
      if (response.surveys) {
        return response.surveys;
      } else if (response.data && Array.isArray(response.data.surveys)) {
        return response.data.surveys;
      } else if (response.data && Array.isArray(response.data)) {
        return response.data;
      } else if (Array.isArray(response)) {
        return response;
      }

      console.warn('Unexpected API response format:', response);
      return [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    onError: (error) => {
      console.error('Query error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to fetch level surveys',
        variant: 'destructive',
      });
    },
  });

  const surveysData = data || [];
  console.log('Survey data after processing:', surveysData);

  useEffect(() => {
    console.log('useEffect triggered with surveysData:', surveysData);

    // Guard against invalid data
    if (!Array.isArray(surveysData)) {
      console.warn('surveysData is not an array:', surveysData);
      setFilteredSurveys([]);
      return;
    }

    let result = [...surveysData];

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (survey) =>
          (survey.projectName &&
            survey.projectName.toLowerCase().includes(query)) ||
          (survey.projectLocation &&
            survey.projectLocation.toLowerCase().includes(query)) ||
          (survey.surveyor && survey.surveyor.toLowerCase().includes(query)) ||
          (survey.company && survey.company.toLowerCase().includes(query)) ||
          (survey.surveyId && survey.surveyId.toLowerCase().includes(query))
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      result = result.filter((survey) => survey.status === statusFilter);
    }

    // Apply sorting
    result.sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];

      // Handle missing values
      if (aValue === undefined && bValue === undefined) return 0;
      if (aValue === undefined) return sortConfig.direction === 'asc' ? -1 : 1;
      if (bValue === undefined) return sortConfig.direction === 'asc' ? 1 : -1;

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

    console.log('Filtered surveys result:', result);
    setFilteredSurveys(result);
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

  const getCalculationTypeLabel = (calculationType) => {
    if (calculationType === 'riseAndFall') {
      return 'Rise & Fall';
    } else if (
      calculationType === 'heightOfCollimation' ||
      calculationType === 'hoc'
    ) {
      return 'Height of Collimation';
    } else {
      return calculationType || 'None';
    }
  };

  const getCalculationTypeIcon = (calculationType) => {
    return (
      <Calculator
        size={16}
        className={
          calculationType === 'heightOfCollimation' || calculationType === 'hoc'
            ? 'text-purple-500'
            : 'text-blue-500'
        }
      />
    );
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-4 p-6">
          <div className="flex justify-center items-center h-48">
            <Loader2 className="h-8 w-8 animate-spin text-yellow-500" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    console.error('Query error detected:', error);
    return (
      <DashboardLayout>
        <div className="space-y-4 p-6">
          <div className="p-6 text-center text-gray-500">
            <AlertTriangle className="h-12 w-12 mx-auto mb-3 text-red-500" />
            <p>Error loading surveys. Please try again later.</p>
            <pre className="mt-4 p-4 bg-gray-100 rounded text-xs text-left overflow-auto">
              {error.message || 'Unknown error'}
            </pre>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  console.log(
    'Before rendering condition check - filteredSurveys:',
    filteredSurveys
  );
  console.log('Raw data from query:', data);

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
            <Button
              onClick={handleCreateSurvey}
              className="bg-yellow-500 hover:bg-yellow-600 text-white w-full md:w-auto"
            >
              <AddIcon size={18} className="mr-2" />
              New Survey
            </Button>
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
        </div>

        <Card>
          <CardContent className="p-0">
            {!data ||
            (Array.isArray(filteredSurveys) && filteredSurveys.length === 0) ? (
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
                    <div className="mt-4 text-xs text-gray-400">
                      Debug info:
                      <pre className="mt-1 p-2 bg-gray-50 rounded overflow-auto text-left">
                        {JSON.stringify(
                          {
                            dataExists: !!data,
                            dataLength: Array.isArray(data)
                              ? data.length
                              : 'N/A',
                          },
                          null,
                          2
                        )}
                      </pre>
                    </div>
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
                        <TableHead className="w-[250px]">
                          Project / Survey ID
                        </TableHead>
                        <TableHead>Date / Location</TableHead>
                        <TableHead>Company / Surveyor</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Points</TableHead>
                        <TableHead>Calculation</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSurveys.map((survey) => (
                        <TableRow
                          key={survey._id}
                          className="group hover:bg-gray-50"
                        >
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
                                    : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                                }
                              `}
                            >
                              {survey.status === 'completed'
                                ? 'Completed'
                                : 'Draft'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="bg-gray-50">
                              {survey.pointCount || 0} points
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              {survey.calculations ? (
                                <>
                                  {getCalculationTypeIcon(
                                    survey.calculations.calculationType
                                  )}
                                  <span className="text-xs text-gray-600">
                                    {getCalculationTypeLabel(
                                      survey.calculations.calculationType
                                    )}
                                  </span>
                                </>
                              ) : (
                                <span className="text-xs text-gray-400">
                                  None
                                </span>
                              )}
                            </div>
                            {survey.calculations?.isWithinTolerance !==
                              undefined && (
                              <div className="flex items-center mt-1 gap-1">
                                {survey.calculations.isWithinTolerance ? (
                                  <CheckCircle
                                    size={12}
                                    className="text-green-500"
                                  />
                                ) : (
                                  <AlertTriangle
                                    size={12}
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
                                </span>
                              </div>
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
                  {filteredSurveys.map((survey) => (
                    <div
                      key={survey._id}
                      className="border-b border-gray-200 p-4 hover:bg-gray-50"
                      onClick={() => handleViewSurvey(survey._id)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-medium text-blue-600">
                            {survey.projectName}
                          </h3>
                          <div className="flex items-center text-xs text-gray-500 mt-1">
                            <Tag size={12} className="mr-1" />
                            {survey.surveyId}
                          </div>
                        </div>
                        <Badge
                          className={`
                            ${
                              survey.status === 'completed'
                                ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                            }
                          `}
                        >
                          {survey.status === 'completed'
                            ? 'Completed'
                            : 'Draft'}
                        </Badge>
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
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="bg-gray-50">
                            {survey.pointCount || 0} points
                          </Badge>
                          <div className="flex items-center gap-1">
                            {getCalculationTypeIcon(
                              survey.calculations?.calculationType
                            )}
                            <span className="text-xs text-gray-600">
                              {getCalculationTypeLabel(
                                survey.calculations?.calculationType
                              )}
                            </span>
                          </div>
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

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Deletion</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete the level survey "
                {surveyToDelete?.projectName}"? This action cannot be undone.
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
      </div>
    </DashboardLayout>
  );
};

export default LevelSurveyList;
