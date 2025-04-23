import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { getSurveys } from '@/services/surveyService';
import { useToast } from '@/hooks/use-toast';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Loader2, Search, LineChart, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { LoadingSpinner } from '@/components/loadingSpinner';

const LongitudinalProfile = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const { toast } = useToast();

  // Fetch all surveys
  const {
    data: surveyData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['surveys'],
    queryFn: async () => {
      try {
        const result = await getSurveys({ calculate: true });
        return result && result.success ? result.surveys : [];
      } catch (err) {
        throw err;
      }
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to fetch surveys',
        variant: 'destructive',
      });
    },
  });

  // Filter surveys based on search query
  const filteredSurveys = surveyData
    ? surveyData.filter(
        (survey) =>
          survey.projectName
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          survey.projectLocation
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          survey.surveyor.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  // Function to view longitudinal profile for a survey
  const handleViewProfile = (surveyId) => {
    // For now, just navigate to the survey detail page
    // This will be replaced with a specific longitudinal profile view
    navigate(`/level/longitudinal/${surveyId}`);
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
            <div>
              <CardTitle className="text-2xl font-bold">
                Longitudinal Profiles
              </CardTitle>
              <CardDescription>
                Create and view longitudinal profiles from your leveling surveys
              </CardDescription>
            </div>
          </div>
          <div className="mt-4 flex flex-col md:flex-row justify-between gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search surveys..."
                className="pl-8 outline-gray-500 outline outline-[1px] focus:ring-2 focus:ring-red-700 w-full"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="bg-yellow-50 p-4 rounded-md mb-4 border border-yellow-200">
            <h3 className="font-medium text-yellow-800 flex items-center">
              <TrendingUp className="h-5 w-5 mr-2" />
              Creating Longitudinal Profiles
            </h3>
            <p className="text-sm text-yellow-700 mt-1">
              Longitudinal profiles show elevation changes along a specific
              alignment. Select a leveling survey below to generate a
              longitudinal profile.
            </p>
          </div>

          {filteredSurveys.length === 0 ? (
            <div className="text-center p-8 bg-gray-50 rounded-md">
              <LineChart className="h-12 w-12 mx-auto text-gray-400 mb-2" />
              <p className="text-gray-500">
                No surveys found. Create a leveling survey first.
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => navigate('/level/new')}
              >
                Create New Survey
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Project Name</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Points</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSurveys.map((survey) => (
                    <TableRow key={survey._id}>
                      <TableCell className="font-medium">
                        {survey.projectName}
                      </TableCell>
                      <TableCell>{survey.projectLocation}</TableCell>
                      <TableCell>{survey.points?.length || 0} points</TableCell>
                      <TableCell>
                        <Badge
                          className={`
                            ${
                              survey.status === 'completed'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }
                          `}
                        >
                          {survey.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          className="text-blue-600"
                          onClick={() => handleViewProfile(survey._id)}
                        >
                          View Profile
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <div className="mt-6 bg-gray-50 p-4 rounded-md">
            <h3 className="font-medium mb-2">About Longitudinal Profiles</h3>
            <p className="text-sm text-gray-600">
              Longitudinal profiles represent elevation changes along a linear
              alignment such as roads, pipelines, or drainage channels. They're
              essential for design, construction, and analysis of linear
              infrastructure projects.
            </p>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default LongitudinalProfile;
