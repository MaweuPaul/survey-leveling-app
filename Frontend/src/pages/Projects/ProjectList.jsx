import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { getProjects, deleteProject } from '@/services/projectService';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/Hooks/use-toast';
import {
  FolderOpen, Plus, Search, Loader2, AlertTriangle, Trash2,
  Calendar, MapPin, User, FileText,
} from 'lucide-react';
import { format } from 'date-fns';

const STATUS_COLORS = {
  planning: 'bg-blue-100 text-blue-800',
  active: 'bg-green-100 text-green-800',
  completed: 'bg-gray-100 text-gray-700',
  archived: 'bg-red-100 text-red-700',
};

const ProjectList = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProject,
    onSuccess: () => {
      queryClient.invalidateQueries(['projects']);
      toast({ title: 'Project deleted' });
    },
    onError: (err) => toast({ title: 'Error', description: err.message, variant: 'destructive' }),
  });

  const projects = (data?.data || []).filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.clientName || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.jobNumber || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="p-4 md:p-8 space-y-8 w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <FolderOpen className="text-yellow-500" size={24} />
              Projects
            </h1>
            <p className="text-sm text-gray-500 mt-1">Organise your surveys under client jobs</p>
          </div>
          <Button onClick={() => navigate('/projects/new')} className="bg-yellow-500 hover:bg-yellow-600 text-white">
            <Plus size={16} className="mr-2" /> New Project
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            className="pl-9"
            placeholder="Search by name, client or job number…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-yellow-500" /></div>
        ) : error ? (
          <div className="flex justify-center py-20">
            <AlertTriangle className="text-red-500 mr-2" /><p className="text-red-500">Failed to load projects</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed rounded-xl">
            <FolderOpen size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">No projects yet</p>
            <p className="text-gray-400 text-sm mb-4">Group your surveys under a project to keep things organised</p>
            <Button onClick={() => navigate('/projects/new')} className="bg-yellow-500 hover:bg-yellow-600 text-white">
              <Plus size={14} className="mr-1" /> Create First Project
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {projects.map(project => (
              <Card
                key={project._id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate(`/projects/${project._id}`)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-semibold text-gray-900 truncate">{project.name}</h3>
                        <Badge className={`text-xs capitalize ${STATUS_COLORS[project.status] || 'bg-gray-100'}`}>
                          {project.status}
                        </Badge>
                      </div>
                      {project.jobNumber && (
                        <p className="text-xs text-gray-500 font-mono mb-1">Job #{project.jobNumber}</p>
                      )}
                      {project.description && (
                        <p className="text-sm text-gray-600 line-clamp-2 mb-2">{project.description}</p>
                      )}
                      <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-gray-400">
                        {project.clientName && (
                          <span className="flex items-center gap-1"><User size={11} /> {project.clientName}</span>
                        )}
                        {project.location && (
                          <span className="flex items-center gap-1"><MapPin size={11} /> {project.location}</span>
                        )}
                        <span className="flex items-center gap-1">
                          <Calendar size={11} /> {format(new Date(project.createdAt), 'dd MMM yyyy')}
                        </span>
                      </div>
                    </div>
                    <button
                      className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
                      onClick={e => { e.stopPropagation(); if (window.confirm('Delete this project?')) deleteMutation.mutate(project._id); }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ProjectList;
