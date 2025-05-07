import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';
import { useToast } from '../../../Hooks/use-toast';
import { getSurveys } from '@/services/surveyService';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';

const CrossSections = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredSurveys, setFilteredSurveys] = useState([]);

  useEffect(() => {
    fetchSurveys();
  }, []);

  useEffect(() => {
    if (surveys.length > 0) {
      const filtered = surveys.filter(
        (survey) =>
          survey.projectName
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          survey.projectLocation
            .toLowerCase()
            .includes(searchQuery.toLowerCase())
      );
      setFilteredSurveys(filtered);
    }
  }, [searchQuery, surveys]);

  const fetchSurveys = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getSurveys();
      console.log('Surveys response:', response);

      // Handle the response format from the API
      const surveysData = response.surveys || [];

      if (surveysData.length === 0) {
        setSurveys([]);
        setFilteredSurveys([]);
        setError('No surveys found');
        return;
      }

      // Filter surveys to only those with cross-section data
      const surveysWithCrossSections = surveysData.filter(
        (survey) =>
          survey.crossSections?.hasCrossSections ||
          survey.crossSections?.leftPoints > 0 ||
          survey.crossSections?.rightPoints > 0
      );

      setSurveys(surveysWithCrossSections);
      setFilteredSurveys(surveysWithCrossSections);
    } catch (err) {
      console.error('Error fetching surveys:', err);
      setError(err.message || 'Failed to load surveys');
      toast({
        title: 'Error',
        description: err.message || 'Failed to load surveys',
        variant: 'destructive',
      });
      setSurveys([]);
      setFilteredSurveys([]);
    } finally {
      setLoading(false);
    }
  };

  const viewCrossSections = (surveyId) => {
    navigate(`/level/cross-sections/${surveyId}`);
  };

  return (
    <DashboardLayout>
      <Card className="border border-gray-300 shadow-sm">
        <CardHeader className="bg-gray-50 border-b border-gray-200">
          <div className="flex flex-col space-y-4">
            <div>
              <CardTitle className="text-xl font-semibold text-gray-800">
                Cross-Sections
              </CardTitle>
              <CardDescription className="text-gray-600">
                View and analyze cross-section data from your surveys
              </CardDescription>
            </div>

            <div className="relative w-full max-w-md">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search surveys..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : error ? (
            <div className="p-8 text-center text-red-500">
              <p>{error}</p>
              <Button
                onClick={fetchSurveys}
                variant="outline"
                size="sm"
                className="mt-4"
              >
                Retry
              </Button>
            </div>
          ) : filteredSurveys.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p>No surveys with cross-section data found.</p>
              <p className="text-sm mt-2">
                Cross-section points are created when you add left or right
                measurements to your survey stations.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-gray-100">
                  <TableRow>
                    <TableHead className="w-[25%] font-semibold text-sm text-gray-700 p-4">
                      Project Name
                    </TableHead>
                    <TableHead className="w-[20%] font-semibold text-sm text-gray-700 p-4">
                      Location
                    </TableHead>
                    <TableHead className="w-[10%] font-semibold text-sm text-gray-700 p-4">
                      Status
                    </TableHead>
                    <TableHead className="w-[25%] font-semibold text-sm text-gray-700 p-4">
                      Cross-Section Data
                    </TableHead>
                    <TableHead className="w-[20%] font-semibold text-sm text-gray-700 p-4">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSurveys.map((survey) => (
                    <TableRow key={survey._id} className="hover:bg-gray-50">
                      <TableCell className="p-4 text-sm font-medium">
                        {survey.projectName}
                      </TableCell>
                      <TableCell className="p-4 text-sm">
                        {survey.projectLocation}
                      </TableCell>
                      <TableCell className="p-4 text-sm">
                        <Badge className="bg-green-100 text-green-800 font-normal">
                          {survey.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="p-4 text-sm">
                        <div className="flex flex-wrap gap-1">
                          {survey.crossSections?.centerlinePoints > 0 && (
                            <Badge className="bg-gray-200 text-gray-700">
                              {survey.crossSections.centerlinePoints} Center
                            </Badge>
                          )}
                          {survey.crossSections?.leftPoints > 0 && (
                            <Badge className="bg-blue-100 text-blue-700">
                              {survey.crossSections.leftPoints} Left
                            </Badge>
                          )}
                          {survey.crossSections?.rightPoints > 0 && (
                            <Badge className="bg-green-100 text-green-700">
                              {survey.crossSections.rightPoints} Right
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="p-4 text-sm">
                        <Button
                          variant="default"
                          onClick={() => viewCrossSections(survey._id)}
                        >
                          View Cross-Sections
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">About Cross-Sections</h2>
        <Card className="border border-gray-300 shadow-sm p-6">
          <p className="mb-3">
            Cross-sections show the elevation profile perpendicular to the
            centerline at specific stations.
          </p>
          <p className="mb-3">
            They are created by taking measurements to the left and right of the
            centerline during your survey, and are useful for calculating areas,
            volumes, and analyzing terrain features.
          </p>
          <p>
            To create cross-sections, add left and right measurements to your
            stations when performing a level survey.
          </p>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default CrossSections;
