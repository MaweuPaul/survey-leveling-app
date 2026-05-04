import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { createProject } from '@/services/projectService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/Hooks/use-toast';
import { FolderOpen, ArrowLeft, Save } from 'lucide-react';

const CRS_OPTIONS = [
  { value: 'local', label: 'Local Grid' },
  { value: 'EPSG:32736', label: 'UTM Zone 36S (East Kenya/Uganda)' },
  { value: 'EPSG:32737', label: 'UTM Zone 37S (Nairobi/Mombasa)' },
  { value: 'EPSG:32636', label: 'UTM Zone 36N' },
  { value: 'EPSG:32637', label: 'UTM Zone 37N' },
  { value: 'EPSG:21037', label: 'Arc 1960 / UTM Zone 37S' },
];

const NewProject = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    name: '',
    clientName: '',
    jobNumber: '',
    description: '',
    status: 'active',
    location: '',
    coordinateSystem: 'local',
    startDate: '',
    endDate: '',
  });

  const mutation = useMutation({
    mutationFn: createProject,
    onSuccess: (result) => {
      queryClient.invalidateQueries(['projects']);
      toast({ title: 'Project created!', description: form.name });
      navigate(`/projects/${result.data._id}`);
    },
    onError: (err) => toast({ title: 'Error', description: err.message, variant: 'destructive' }),
  });

  const update = (field, value) => setForm(p => ({ ...p, [field]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast({ title: 'Project name required', variant: 'destructive' });
      return;
    }
    mutation.mutate(form);
  };

  return (
    <DashboardLayout>
      <div className="p-4 md:p-8 w-full space-y-8">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate('/projects')}>
            <ArrowLeft size={14} className="mr-1" /> Back
          </Button>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <FolderOpen className="text-yellow-500" size={20} /> New Project
          </h1>
        </div>

        <form onSubmit={handleSubmit}>
          <Card className="shadow-sm border-gray-200">
            <CardHeader className="bg-gray-50/50 pb-4 border-b border-gray-100">
              <CardTitle className="text-base">Project Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div>
                <Label>Project Name <span className="text-red-500">*</span></Label>
                <Input value={form.name} onChange={e => update('name', e.target.value)} placeholder="e.g. A104 Road Survey" className="mt-1" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Client Name</Label>
                  <Input value={form.clientName} onChange={e => update('clientName', e.target.value)} placeholder="e.g. KURA" className="mt-1" />
                </div>
                <div>
                  <Label>Job Number</Label>
                  <Input value={form.jobNumber} onChange={e => update('jobNumber', e.target.value)} placeholder="e.g. 2024-042" className="mt-1" />
                </div>
              </div>

              <div>
                <Label>Description</Label>
                <Textarea value={form.description} onChange={e => update('description', e.target.value)} placeholder="Brief description of the project…" className="mt-1 h-24 resize-none" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Location</Label>
                  <Input value={form.location} onChange={e => update('location', e.target.value)} placeholder="e.g. Nairobi CBD" className="mt-1" />
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={v => update('status', v)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="planning">Planning</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Default Coordinate System</Label>
                <Select value={form.coordinateSystem} onValueChange={v => update('coordinateSystem', v)}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CRS_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Start Date</Label>
                  <Input type="date" value={form.startDate} onChange={e => update('startDate', e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>End Date</Label>
                  <Input type="date" value={form.endDate} onChange={e => update('endDate', e.target.value)} className="mt-1" />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={mutation.isPending} className="bg-yellow-500 hover:bg-yellow-600 text-white">
                  <Save size={14} className="mr-2" />
                  {mutation.isPending ? 'Saving…' : 'Create Project'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default NewProject;
