import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { getProject } from '@/services/projectService';
import { getSurveys } from '@/services/surveyService';
import { instance, goInstance } from '@/services/axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/Hooks/use-toast';
import { useProjectSocket } from '@/Hooks/useProjectSocket';
import {
  FolderOpen, Plus, Loader2, AlertTriangle, Users, MapPin, Calendar, FileText, ArrowLeft, Trash2, Route,
  Mail, RefreshCw, XCircle, Clock
} from 'lucide-react';
import { format } from 'date-fns';
import AddMemberModal from './components/AddMemberModal';

const STATUS_COLORS = {
  planning: 'bg-blue-100 text-blue-800',
  active: 'bg-green-100 text-green-800',
  completed: 'bg-gray-100 text-gray-700',
  archived: 'bg-red-100 text-red-700',
};

const ProjectDashboard = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);

  useProjectSocket(projectId, {
    'survey.created': (newSurvey) => {
      queryClient.setQueryData(['projectSurveys', projectId], (oldData) => {
        if (!oldData) return [newSurvey];
        const exists = oldData.find(s => s._id === newSurvey._id);
        if (exists) return oldData;
        return [newSurvey, ...oldData];
      });
      toast({ title: 'New survey added', description: newSurvey.projectName });
    },
    'survey.updated': (updatedSurvey) => {
      queryClient.setQueryData(['projectSurveys', projectId], (oldData) => {
        if (!oldData) return [];
        return oldData.map(s => (s._id === updatedSurvey._id ? { ...s, ...updatedSurvey } : s));
      });
      toast({ title: 'Survey updated', description: updatedSurvey.projectName });
    },
    'survey.deleted': ({ _id }) => {
      queryClient.setQueryData(['projectSurveys', projectId], (oldData) => {
        if (!oldData) return [];
        return oldData.filter(s => s._id !== _id);
      });
      toast({ title: 'Survey deleted', variant: 'destructive' });
    },
    'member.added': () => {
      queryClient.invalidateQueries(['projectMembers', projectId]);
      toast({ title: 'New member joined the project' });
    }
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }) =>
      goInstance.put(`/projects/${projectId}/members/${userId}`, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries(['projectMembers', projectId]);
      toast({ title: 'Role updated' });
    },
    onError: (err) => toast({ title: 'Error', description: err.response?.data?.error || err.message, variant: 'destructive' }),
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId) =>
      goInstance.delete(`/projects/${projectId}/members/${userId}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['projectMembers', projectId]);
      toast({ title: 'Member removed' });
    },
    onError: (err) => toast({ title: 'Error', description: err.response?.data?.error || err.message, variant: 'destructive' }),
  });

  const revokeInviteMutation = useMutation({
    mutationFn: (inviteId) =>
      goInstance.delete(`/projects/${projectId}/members/invites/${inviteId}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['projectInvites', projectId]);
      toast({ title: 'Invite revoked' });
    },
    onError: (err) => toast({ title: 'Error', description: err.response?.data?.error || err.message, variant: 'destructive' }),
  });

  const resendInviteMutation = useMutation({
    mutationFn: (inviteId) =>
      goInstance.post(`/projects/${projectId}/members/invites/${inviteId}/resend`),
    onSuccess: () => {
      queryClient.invalidateQueries(['projectInvites', projectId]);
      toast({ title: 'Invite resent', description: 'A new invite email has been sent.' });
    },
    onError: (err) => toast({ title: 'Error', description: err.response?.data?.error || err.message, variant: 'destructive' }),
  });

  // Fetch Project Details
  const { data: projectData, isLoading: isLoadingProject, error: projectError } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(projectId),
  });
  
  const project = projectData?.data;

  // Fetch Project Members (from Go backend)
  const { data: membersData, isLoading: isLoadingMembers } = useQuery({
    queryKey: ['projectMembers', projectId],
    queryFn: async () => {
      const response = await goInstance.get(`/projects/${projectId}/members`);
      return response.data;
    },
  });

  const members = membersData?.members || [];

  // Fetch Pending Invites (from Go backend)
  const { data: invitesData, isLoading: isLoadingInvites } = useQuery({
    queryKey: ['projectInvites', projectId],
    queryFn: async () => {
      const response = await goInstance.get(`/projects/${projectId}/members/invites`);
      return response.data?.invites || [];
    },
    // Don't fail loudly if the user isn't an owner
    retry: false,
  });

  const invites = invitesData || [];

  // Fetch Surveys for this project
  const { data: surveysData, isLoading: isLoadingSurveys } = useQuery({
    queryKey: ['projectSurveys', projectId],
    queryFn: async () => {
      const result = await getSurveys({ projectId, calculate: false });
      return result?.surveys || [];
    },
  });

  const surveys = surveysData || [];

  // Fetch Traverse Surveys for this project
  const { data: traversesData, isLoading: isLoadingTraverses } = useQuery({
    queryKey: ['projectTraverses', projectId],
    queryFn: async () => {
      const res = await instance.get(`/traverse?projectId=${projectId}`);
      return res.data?.data || [];
    },
  });

  if (isLoadingProject) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-yellow-500" /></div>
      </DashboardLayout>
    );
  }

  if (projectError || !project) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-20 text-red-500">
          <AlertTriangle className="mr-2" /> Failed to load project details. It may have been deleted or you don't have access.
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-4 md:p-8 space-y-8 w-full">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={() => navigate('/projects')}>
              <ArrowLeft size={16} />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <FolderOpen className="text-yellow-500" size={24} />
                {project.name}
              </h1>
              {project.jobNumber && (
                <p className="text-sm text-gray-500 mt-1 font-mono">Job #{project.jobNumber}</p>
              )}
            </div>
            <Badge className={`ml-2 capitalize ${STATUS_COLORS[project.status] || 'bg-gray-100'}`}>
              {project.status}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => navigate('/level/new')} className="bg-yellow-500 hover:bg-yellow-600 text-white">
              <Plus size={16} className="mr-2" /> New Survey
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Project Details */}
          <Card className="lg:col-span-2 shadow-sm border-gray-200">
            <CardHeader className="bg-gray-50/50 pb-4 border-b border-gray-100">
              <CardTitle>Project Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-sm">
                {project.description && (
                  <div>
                    <span className="text-gray-500 font-medium">Description</span>
                    <p className="mt-1 text-gray-800">{project.description}</p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  {project.clientName && (
                    <div>
                      <span className="text-gray-500 font-medium flex items-center gap-1"><Users size={14} /> Client</span>
                      <p className="mt-1 font-medium">{project.clientName}</p>
                    </div>
                  )}
                  {project.location && (
                    <div>
                      <span className="text-gray-500 font-medium flex items-center gap-1"><MapPin size={14} /> Location</span>
                      <p className="mt-1">{project.location}</p>
                    </div>
                  )}
                  {project.startDate && (
                    <div>
                      <span className="text-gray-500 font-medium flex items-center gap-1"><Calendar size={14} /> Start Date</span>
                      <p className="mt-1">{format(new Date(project.startDate), 'MMM dd, yyyy')}</p>
                    </div>
                  )}
                  {project.endDate && (
                    <div>
                      <span className="text-gray-500 font-medium flex items-center gap-1"><Calendar size={14} /> End Date</span>
                      <p className="mt-1">{format(new Date(project.endDate), 'MMM dd, yyyy')}</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Members */}
          <Card className="shadow-sm border-gray-200">
            <CardHeader className="flex flex-row items-center justify-between pb-4 bg-gray-50/50 border-b border-gray-100">
              <CardTitle className="text-lg">Members</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setIsAddMemberModalOpen(true)}>
                <Plus size={16} />
              </Button>
            </CardHeader>
            <CardContent>
              {isLoadingMembers ? (
                <div className="flex justify-center py-4"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>
              ) : members.length === 0 ? (
                <p className="text-gray-500 text-sm py-4 text-center">No members found.</p>
              ) : (
                <ul className="space-y-3">
                  {members.map((member) => (
                    <li key={member.id || member.userId} className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-medium flex-shrink-0">
                          {member.firstName?.charAt(0) || 'U'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate">{member.firstName} {member.lastName}</p>
                          <p className="text-xs text-gray-400 truncate">{member.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <Select
                          value={member.role}
                          onValueChange={(newRole) =>
                            updateRoleMutation.mutate({ userId: member.userId, role: newRole })
                          }
                        >
                          <SelectTrigger className="h-7 text-xs w-24 border-gray-200">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="viewer">Viewer</SelectItem>
                            <SelectItem value="editor">Editor</SelectItem>
                            <SelectItem value="owner">Owner</SelectItem>
                          </SelectContent>
                        </Select>
                        <button
                          className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                          onClick={() => {
                            if (window.confirm(`Remove ${member.firstName} from this project?`)) {
                              removeMemberMutation.mutate(member.userId);
                            }
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Pending Invitations */}
          <Card className="lg:col-span-3 shadow-sm border-gray-200">
              <CardHeader className="flex flex-row items-center justify-between pb-4 bg-gray-50/50 border-b border-gray-100">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Mail size={16} className="text-yellow-500" /> Pending Invitations
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {invites.filter(i => !i.used).length} pending · {invites.filter(i => i.used).length} accepted
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                {isLoadingInvites ? (
                  <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>
                ) : invites.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <Mail size={32} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No invitations sent yet. Use the <strong>+ Members</strong> button to invite collaborators.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100 text-left text-xs text-gray-400 uppercase tracking-wide">
                          <th className="pb-2 pr-4 font-medium">Email</th>
                          <th className="pb-2 pr-4 font-medium">Role</th>
                          <th className="pb-2 pr-4 font-medium">Status</th>
                          <th className="pb-2 pr-4 font-medium">Sent</th>
                          <th className="pb-2 pr-4 font-medium">Expires</th>
                          <th className="pb-2 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {invites.map((invite) => {
                          const isExpired = !invite.used && new Date(invite.expiresAt) < new Date();
                          const statusLabel = invite.used ? 'Accepted' : isExpired ? 'Expired' : 'Pending';
                          const statusClass = invite.used
                            ? 'bg-green-100 text-green-700'
                            : isExpired
                            ? 'bg-red-100 text-red-600'
                            : 'bg-yellow-100 text-yellow-700';

                          return (
                            <tr key={invite.id} className="hover:bg-gray-50/50 transition-colors">
                              <td className="py-3 pr-4 font-medium text-gray-800">{invite.email}</td>
                              <td className="py-3 pr-4">
                                <Badge variant="outline" className="text-xs capitalize border-gray-200 text-gray-500">
                                  {invite.role}
                                </Badge>
                              </td>
                              <td className="py-3 pr-4">
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusClass}`}>
                                  {statusLabel}
                                </span>
                              </td>
                              <td className="py-3 pr-4 text-gray-400">
                                {format(new Date(invite.createdAt), 'dd MMM yyyy')}
                              </td>
                              <td className="py-3 pr-4 text-gray-400">
                                {invite.used ? '—' : format(new Date(invite.expiresAt), 'dd MMM yyyy')}
                              </td>
                              <td className="py-3 text-right">
                                {!invite.used && (
                                  <div className="flex items-center justify-end gap-1">
                                    <button
                                      title="Resend invite"
                                      disabled={resendInviteMutation.isPending}
                                      onClick={() => resendInviteMutation.mutate(invite.id)}
                                      className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-500 transition-colors disabled:opacity-50 flex items-center gap-1 text-xs"
                                    >
                                      <RefreshCw size={12} /> Resend
                                    </button>
                                    <button
                                      title="Revoke invite"
                                      disabled={revokeInviteMutation.isPending}
                                      onClick={() => {
                                        if (window.confirm(`Revoke invite for ${invite.email}?`)) {
                                          revokeInviteMutation.mutate(invite.id);
                                        }
                                      }}
                                      className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50 flex items-center gap-1 text-xs"
                                    >
                                      <XCircle size={12} /> Revoke
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

          {/* Leveling Surveys */}
          <Card className="lg:col-span-3 shadow-sm border-gray-200">
            <CardHeader className="bg-gray-50/50 pb-4 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Leveling Surveys</CardTitle>
                  <CardDescription className="mt-1">Surveys associated with this project</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingSurveys ? (
                <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-yellow-500" /></div>
              ) : surveys.length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed rounded-xl">
                  <FileText size={48} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">No leveling surveys found</p>
                  <p className="text-gray-400 text-sm mb-4">Create your first leveling survey for this project</p>
                  <Button onClick={() => navigate('/level/new')} className="bg-yellow-500 hover:bg-yellow-600 text-white">
                    <Plus size={14} className="mr-1" /> New Leveling Survey
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                  {surveys.map(survey => (
                    <Card
                      key={survey._id}
                      className="hover:shadow-md transition-shadow cursor-pointer border-gray-200"
                      onClick={() => navigate(`/level/${survey._id}`)}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold text-gray-900 truncate" title={survey.projectName || survey.surveyId}>
                            {survey.projectName || survey.surveyId}
                          </h3>
                          <Badge variant="outline" className={`text-xs ${survey.status === 'completed' ? 'text-green-600 border-green-200 bg-green-50' : 'text-gray-600'}`}>
                            {survey.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-500 mb-3 line-clamp-1">{survey.projectLocation}</p>
                        <div className="flex justify-between text-xs text-gray-400">
                          <span className="flex items-center gap-1"><Calendar size={12} /> {format(new Date(survey.surveyDate || survey.createdAt), 'dd MMM yyyy')}</span>
                          <span className="flex items-center gap-1"><Users size={12} /> {survey.surveyor}</span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Traverse Surveys */}
          <Card className="lg:col-span-3 shadow-sm border-gray-200">
            <CardHeader className="bg-gray-50/50 pb-4 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Traverse Surveys</CardTitle>
                  <CardDescription className="mt-1">Traverse surveys associated with this project</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingTraverses ? (
                <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-yellow-500" /></div>
              ) : (traversesData || []).length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed rounded-xl">
                  <Route size={48} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">No traverse surveys found</p>
                  <p className="text-gray-400 text-sm mb-4">Create your first traverse survey for this project</p>
                  <Button onClick={() => navigate('/traverse/new')} className="bg-yellow-500 hover:bg-yellow-600 text-white">
                    <Plus size={14} className="mr-1" /> New Traverse Survey
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                  {(traversesData || []).map(t => (
                    <Card
                      key={t._id}
                      className="hover:shadow-md transition-shadow cursor-pointer border-gray-200"
                      onClick={() => navigate(`/traverse/${t._id}`)}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold text-gray-900 truncate" title={t.name}>{t.name}</h3>
                          <Badge variant="outline" className="text-xs capitalize">{t.traverseType}</Badge>
                        </div>
                        <p className="text-xs text-gray-500 mb-3 line-clamp-1">{t.location || 'No location'}</p>
                        <div className="flex justify-between text-xs text-gray-400">
                          <span className="flex items-center gap-1"><Calendar size={12} /> {format(new Date(t.date || t.createdAt), 'dd MMM yyyy')}</span>
                          <span className="flex items-center gap-1"><Users size={12} /> {t.surveyor || '—'}</span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AddMemberModal
        isOpen={isAddMemberModalOpen}
        onClose={() => setIsAddMemberModalOpen(false)}
        projectId={projectId}
        onMemberAdded={() => queryClient.invalidateQueries(['projectMembers', projectId])}
      />
    </DashboardLayout>
  );
};

export default ProjectDashboard;
