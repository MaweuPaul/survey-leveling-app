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
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/Hooks/use-toast';
import {
  Trash2 as DeleteIcon,
  PenSquare as EditIcon,
  Eye as ViewIcon,
  Plus as AddIcon,
  Loader2,
} from 'lucide-react';
import { getSurveys, deleteSurvey } from '../../services/surveyService';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';

const SurveyList = () => {
  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [surveyToDelete, setSurveyToDelete] = useState(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchSurveys();
  }, []);

  const fetchSurveys = async () => {
    try {
      setLoading(true);
      const data = await getSurveys();
      setSurveys(data.surveys || []);
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to fetch surveys',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleViewSurvey = (surveyId) => {
    navigate(`/survey/${surveyId}`);
  };

  const handleEditSurvey = (surveyId) => {
    navigate(`/survey/edit/${surveyId}`);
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
        description: 'Survey deleted successfully',
      });
      fetchSurveys();
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete survey',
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
    navigate('/survey/new');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-yellow-500" />
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Survey List</h1>
          <Button
            onClick={handleCreateSurvey}
            className="bg-yellow-500 hover:bg-yellow-600 text-white"
          >
            <AddIcon size={20} className="mr-2" />
            New Survey
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {surveys.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                No surveys found. Create your first survey!
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Surveyor</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {surveys.map((survey) => (
                    <TableRow key={survey._id}>
                      <TableCell className="font-medium">
                        {survey.projectName}
                      </TableCell>
                      <TableCell>{survey.location}</TableCell>
                      <TableCell>
                        {survey.date
                          ? format(new Date(survey.date), 'PPP')
                          : 'No date'}
                      </TableCell>
                      <TableCell>{survey.surveyor}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleViewSurvey(survey._id)}
                          >
                            <ViewIcon size={16} />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleEditSurvey(survey._id)}
                          >
                            <EditIcon size={16} />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="text-red-500 hover:text-red-600"
                            onClick={() => handleDeleteClick(survey)}
                          >
                            <DeleteIcon size={16} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Deletion</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete the survey "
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

export default SurveyList;
