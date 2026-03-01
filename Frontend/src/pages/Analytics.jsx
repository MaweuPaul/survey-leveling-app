import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { getSurveys } from '@/services/surveyService';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  BarChart2,
  TrendingUp,
  FileText,
  CheckCircle,
  Clock,
  MapPin,
  Loader2,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Ruler,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { format, subMonths, startOfMonth, isAfter } from 'date-fns';

const CHART_COLORS = ['#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ef4444', '#f97316', '#14b8a6'];
const STATUS_COLORS = {
  completed: '#22c55e',
  draft: '#eab308',
  in_progress: '#3b82f6',
  archived: '#6b7280',
  cancelled: '#ef4444',
};

const Analytics = () => {
  const navigate = useNavigate();

  const { data: surveys = [], isLoading, error } = useQuery({
    queryKey: ['surveys-analytics'],
    queryFn: async () => {
      const result = await getSurveys({});
      return result?.surveys || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  // ---------- Computed stats ----------
  const stats = useMemo(() => {
    const total = surveys.length;
    const completed = surveys.filter((s) => s.status === 'completed').length;
    const draft = surveys.filter((s) => s.status === 'draft').length;
    const inProgress = surveys.filter((s) => s.status === 'in_progress').length;
    const totalPoints = surveys.reduce((sum, s) => sum + (s.points?.length || 0), 0);
    const avgPoints = total > 0 ? Math.round(totalPoints / total) : 0;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, draft, inProgress, totalPoints, avgPoints, completionRate };
  }, [surveys]);

  // Status distribution for pie chart
  const statusData = useMemo(() => {
    const counts = {};
    surveys.forEach((s) => {
      counts[s.status] = (counts[s.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({
      name: name.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      value,
      color: STATUS_COLORS[name] || '#6b7280',
    }));
  }, [surveys]);

  // Monthly activity for area chart (last 6 months)
  const monthlyData = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(new Date(), i));
      const nextMonthStart = startOfMonth(subMonths(new Date(), i - 1));
      const monthSurveys = surveys.filter((s) => {
        const d = new Date(s.createdAt || s.date);
        return isAfter(d, monthStart) && !isAfter(d, nextMonthStart);
      });
      months.push({
        month: format(monthStart, 'MMM yyyy'),
        surveys: monthSurveys.length,
        completed: monthSurveys.filter((s) => s.status === 'completed').length,
        draft: monthSurveys.filter((s) => s.status === 'draft').length,
      });
    }
    return months;
  }, [surveys]);

  // Top locations bar chart
  const locationData = useMemo(() => {
    const locCounts = {};
    surveys.forEach((s) => {
      const loc = s.projectLocation || 'Unknown';
      locCounts[loc] = (locCounts[loc] || 0) + 1;
    });
    return Object.entries(locCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));
  }, [surveys]);

  // Calculation method distribution
  const methodData = useMemo(() => {
    const methods = { 'Rise & Fall': 0, 'Height of Collimation': 0, Unknown: 0 };
    surveys.forEach((s) => {
      const type = s.calculations?.calculationType || s.calculationType;
      if (type === 'riseAndFall') methods['Rise & Fall']++;
      else if (type === 'heightOfCollimation' || type === 'hoc') methods['Height of Collimation']++;
      else methods['Unknown']++;
    });
    return Object.entries(methods)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }));
  }, [surveys]);

  // Recent surveys
  const recentSurveys = useMemo(() => {
    return [...surveys]
      .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
      .slice(0, 5);
  }, [surveys]);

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
          <p className="text-gray-800 font-medium">Failed to load analytics</p>
          <p className="text-sm text-gray-500 mt-1">{error.message}</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-4 space-y-6 pb-10">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart2 className="text-yellow-500" size={24} />
            Analytics Dashboard
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Overview of your surveying activity and performance
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-yellow-500">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Surveys</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stats.total}</p>
                </div>
                <FileText className="h-10 w-10 text-yellow-500/30" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Completed</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stats.completed}</p>
                  <p className="text-xs text-green-600 mt-0.5">{stats.completionRate}% rate</p>
                </div>
                <CheckCircle className="h-10 w-10 text-green-500/30" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Points</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalPoints}</p>
                  <p className="text-xs text-blue-600 mt-0.5">~{stats.avgPoints} avg/survey</p>
                </div>
                <Ruler className="h-10 w-10 text-blue-500/30" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-orange-500">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Drafts</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stats.draft}</p>
                  <p className="text-xs text-orange-600 mt-0.5">{stats.inProgress} in progress</p>
                </div>
                <Clock className="h-10 w-10 text-orange-500/30" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Monthly Activity */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp size={16} className="text-yellow-500" />
                Survey Activity (Last 6 Months)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="colorSurveys" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#eab308" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#eab308" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="surveys"
                    stroke="#eab308"
                    fill="url(#colorSurveys)"
                    strokeWidth={2}
                    name="Total"
                  />
                  <Line type="monotone" dataKey="completed" stroke="#22c55e" strokeWidth={2} name="Completed" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Status Distribution */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart2 size={16} className="text-yellow-500" />
                Status Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    labelLine={false}
                  >
                    {statusData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Locations */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin size={16} className="text-yellow-500" />
                Top Survey Locations
              </CardTitle>
            </CardHeader>
            <CardContent>
              {locationData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={locationData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis type="number" tick={{ fontSize: 12 }} allowDecimals={false} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={120} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#eab308" radius={[0, 4, 4, 0]} name="Surveys" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[280px] text-gray-400">
                  No location data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Surveys */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar size={16} className="text-yellow-500" />
                Recent Surveys
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recentSurveys.length > 0 ? (
                <div className="space-y-3">
                  {recentSurveys.map((survey) => (
                    <div
                      key={survey._id}
                      className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 cursor-pointer transition-colors"
                      onClick={() => navigate(`/level/${survey._id}`)}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{survey.projectName}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {survey.projectLocation} • {survey.points?.length || 0} points
                        </p>
                      </div>
                      <div className="flex items-center gap-2 ml-3">
                        <Badge
                          className={`text-xs ${
                            survey.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {survey.status === 'completed' ? 'Done' : 'Draft'}
                        </Badge>
                        <ArrowRight size={14} className="text-gray-400" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center h-[280px] text-gray-400">
                  No surveys yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Calculation Methods */}
        {methodData.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Ruler size={16} className="text-yellow-500" />
                Calculation Methods Used
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-6 items-center justify-center py-4">
                {methodData.map((method, i) => (
                  <div key={method.name} className="text-center">
                    <div
                      className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold text-white mx-auto mb-2"
                      style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                    >
                      {method.value}
                    </div>
                    <p className="text-sm font-medium text-gray-700">{method.name}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Analytics;
