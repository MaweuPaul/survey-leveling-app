import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { getTraverseSurveys, deleteTraverseSurvey } from '@/services/traverseService';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
  Plus,
  Search,
  Loader2,
  MapPin,
  Calendar,
  Trash2,
  Eye,
  Route,
  Target,
  AlertTriangle,
  X,
} from 'lucide-react';
import { format } from 'date-fns';

const TYPE_LABELS = { open: 'Open', closed: 'Closed', loop: 'Loop' };
const TYPE_COLORS = {
  open: 'bg-blue-100 text-blue-800',
  closed: 'bg-green-100 text-green-800',
  loop: 'bg-purple-100 text-purple-800',
};

const TraverseList = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['traverse-surveys'],
    queryFn: getTraverseSurveys,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTraverseSurvey,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['traverse-surveys'] });
      toast({ title: 'Deleted', description: 'Traverse survey deleted.' });
      setDeleteId(null);
    },
    onError: (err) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    },
  });

  const surveys = data?.data || [];
  const filtered = surveys.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.location?.toLowerCase().includes(q) ||
      s.surveyor?.toLowerCase().includes(q)
    );
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-[60vh]">
          <Loader2 className="h-10 w-10 animate-spin text-yellow-500" />
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <AlertTriangle className="h-12 w-12 text-red-500 mb-3" />
          <p className="font-medium text-gray-800">Failed to load traverse surveys</p>
          <p className="text-sm text-gray-500 mt-1">{error.message}</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-4 space-y-4 pb-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Route className="text-yellow-500" size={24} />
              Traverse Surveys
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {surveys.length} survey{surveys.length !== 1 ? 's' : ''}
            </p>
          </div>
          <Button
            onClick={() => navigate('/traverse/new')}
            className="bg-yellow-500 hover:bg-yellow-600 text-white"
          >
            <Plus size={16} className="mr-2" /> New Traverse
          </Button>
        </div>

        {/* Search */}
        {surveys.length > 0 && (
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by name, location, or surveyor..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
              >
                <X size={16} />
              </button>
            )}
          </div>
        )}

        {/* Empty state */}
        {surveys.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Route className="h-16 w-16 text-gray-300 mb-4" />
              <p className="text-lg font-medium text-gray-700">No traverse surveys yet</p>
              <p className="text-sm text-gray-500 mt-1">
                Create your first traverse survey to get started
              </p>
              <Button
                onClick={() => navigate('/traverse/new')}
                className="mt-4 bg-yellow-500 hover:bg-yellow-600 text-white"
              >
                <Plus size={16} className="mr-2" /> Create Traverse
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Survey list */}
        <div className="grid gap-3">
          {filtered.map((survey) => (
            <Card
              key={survey._id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => navigate(`/traverse/${survey._id}`)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {survey.name}
                      </h3>
                      <Badge className={TYPE_COLORS[survey.traverseType]}>
                        {TYPE_LABELS[survey.traverseType] || survey.traverseType}
                      </Badge>
                      {survey.isAdjusted && (
                        <Badge className="bg-green-100 text-green-800">Adjusted</Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-500">
                      {survey.location && (
                        <span className="flex items-center gap-1">
                          <MapPin size={12} /> {survey.location}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Target size={12} /> {survey.stations?.length || 0} stations
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        {format(new Date(survey.createdAt || survey.date), 'dd MMM yyyy')}
                      </span>
                      {survey.closure?.precisionRatio && (
                        <span className="font-medium text-gray-700">
                          Precision: {survey.closure.precisionRatio}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/traverse/${survey._id}`);
                      }}
                    >
                      <Eye size={16} className="text-gray-500" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteId(survey._id);
                      }}
                    >
                      <Trash2 size={16} className="text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete traverse survey?</AlertDialogTitle>
            <AlertDialogDescription>
              This will archive the survey. You can contact support to restore it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deleteId)}
              className="bg-red-500 hover:bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
};

export default TraverseList;
