import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/Hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/Hooks/use-toast';
import {
  Settings as SettingsIcon,
  User,
  Ruler,
  Wrench,
  Shield,
  Mail,
  Building,
  Save,
  ArrowRight,
  CheckCircle,
} from 'lucide-react';

const Settings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [preferences, setPreferences] = useState({
    defaultUnits: 'meters',
    defaultPrecision: '3',
    defaultCalcMethod: 'riseAndFall',
    allowableErrorPerKm: '0.024',
  });

  const [saved, setSaved] = useState(false);

  // Load preferences from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('survey_preferences');
      if (stored) {
        setPreferences(JSON.parse(stored));
      }
    } catch {
      /* ignore */
    }
  }, []);

  const handleSavePreferences = () => {
    try {
      localStorage.setItem('survey_preferences', JSON.stringify(preferences));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      toast({
        title: 'Preferences Saved',
        description: 'Your survey preferences have been updated.',
      });
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to save preferences.',
        variant: 'destructive',
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 space-y-6 pb-10 max-w-4xl">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <SettingsIcon className="text-yellow-500" size={24} />
            Settings
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage your profile and survey preferences
          </p>
        </div>

        {/* Profile Section */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <User size={16} className="text-yellow-500" />
              Profile Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center gap-4 md:col-span-2">
                <div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center text-2xl font-bold text-yellow-700 flex-shrink-0">
                  {user?.firstName?.[0] || 'U'}
                </div>
                <div>
                  <p className="text-lg font-semibold text-gray-900">
                    {user?.firstName || 'User'} {user?.lastName || ''}
                  </p>
                  <Badge variant="outline" className="mt-1">
                    Surveyor
                  </Badge>
                </div>
              </div>

              <Separator className="md:col-span-2" />

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-500 flex items-center gap-1.5">
                  <Mail size={14} /> Email
                </label>
                <Input
                  value={user?.email || '—'}
                  disabled
                  className="bg-gray-50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-500 flex items-center gap-1.5">
                  <Building size={14} /> Company
                </label>
                <Input
                  value={user?.company || '—'}
                  disabled
                  className="bg-gray-50"
                />
              </div>
            </div>

            <p className="text-xs text-gray-400 mt-4">
              Profile updates are managed through your account provider. Contact support for changes.
            </p>
          </CardContent>
        </Card>

        {/* Survey Preferences */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Ruler size={16} className="text-yellow-500" />
              Survey Defaults
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Default Units
                </label>
                <Select
                  value={preferences.defaultUnits}
                  onValueChange={(v) =>
                    setPreferences((p) => ({ ...p, defaultUnits: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="meters">Meters</SelectItem>
                    <SelectItem value="feet">Feet</SelectItem>
                    <SelectItem value="yards">Yards</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Decimal Precision
                </label>
                <Select
                  value={preferences.defaultPrecision}
                  onValueChange={(v) =>
                    setPreferences((p) => ({ ...p, defaultPrecision: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">2 decimal places</SelectItem>
                    <SelectItem value="3">3 decimal places</SelectItem>
                    <SelectItem value="4">4 decimal places</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Default Calculation Method
                </label>
                <Select
                  value={preferences.defaultCalcMethod}
                  onValueChange={(v) =>
                    setPreferences((p) => ({ ...p, defaultCalcMethod: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="riseAndFall">Rise &amp; Fall</SelectItem>
                    <SelectItem value="heightOfCollimation">
                      Height of Collimation
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Allowable Error per km (m)
                </label>
                <Input
                  type="number"
                  step="0.001"
                  min="0"
                  value={preferences.allowableErrorPerKm}
                  onChange={(e) =>
                    setPreferences((p) => ({
                      ...p,
                      allowableErrorPerKm: e.target.value,
                    }))
                  }
                />
                <p className="text-xs text-gray-400">
                  Standard: 0.024m (24mm per km)
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <Button
                onClick={handleSavePreferences}
                className="bg-yellow-500 hover:bg-yellow-600 text-white"
              >
                {saved ? (
                  <>
                    <CheckCircle size={16} className="mr-2" /> Saved!
                  </>
                ) : (
                  <>
                    <Save size={16} className="mr-2" /> Save Preferences
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Wrench size={16} className="text-yellow-500" />
              Tools & Resources
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => navigate('/instrument-details')}
                className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-left"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Instrument Details
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Manage your survey instruments
                  </p>
                </div>
                <ArrowRight size={16} className="text-gray-400" />
              </button>

              <button
                onClick={() => navigate('/help/cross-sections-guide')}
                className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-left"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Cross-Sections Guide
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Learn about cross-section levelling
                  </p>
                </div>
                <ArrowRight size={16} className="text-gray-400" />
              </button>

              <button
                onClick={() => navigate('/map')}
                className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-left"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">Map View</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    See survey locations on a map
                  </p>
                </div>
                <ArrowRight size={16} className="text-gray-400" />
              </button>

              <button
                onClick={() => navigate('/analytics')}
                className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-left"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">Analytics</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    View survey statistics and charts
                  </p>
                </div>
                <ArrowRight size={16} className="text-gray-400" />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Security Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Shield size={16} className="text-yellow-500" />
              Security
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700">
                    Authentication
                  </p>
                  <p className="text-xs text-gray-500">
                    JWT-based secure authentication
                  </p>
                </div>
                <Badge className="bg-green-100 text-green-800">Active</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700">
                    Data Encryption
                  </p>
                  <p className="text-xs text-gray-500">
                    All data transmitted over HTTPS
                  </p>
                </div>
                <Badge className="bg-green-100 text-green-800">Enabled</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
