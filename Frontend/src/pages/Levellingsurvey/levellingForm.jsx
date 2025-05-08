import React, { useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import 'react-datepicker/dist/react-datepicker.css';
import LevellingWithCrossections from '@/components/levelling/levellingCrossections';
import LevellingSimple from '@/components/levelling/levellingSimple';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { HelpCircle, Info, LayoutGrid, GitBranch } from 'lucide-react';

const CrossSectionHelpDialog = () => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="flex items-center text-yellow-700 hover:bg-yellow-50"
        >
          <HelpCircle className="h-4 w-4 mr-1" />
          <span>Help</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Cross-Section Levelling Guide
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Learn how to effectively use the cross-section levelling features
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div className="space-y-2">
            <h3 className="text-base font-medium text-gray-800">
              What is Cross-Section Levelling?
            </h3>
            <p className="text-sm text-gray-600">
              Cross-section levelling captures elevation data perpendicular to
              the centerline of your survey, allowing you to create a profile of
              the terrain across the width of the project. This is useful for
              road designs, drainage studies, and other civil engineering
              applications.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-medium text-gray-800">
              Key Features
            </h3>
            <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
              <li>
                <span className="font-medium">Station Organization:</span>{' '}
                Points are grouped by station for easier management.
              </li>
              <li>
                <span className="font-medium">Cross-Section Types:</span>{' '}
                Center, Left, and Right points with customizable offset
                distances.
              </li>
              <li>
                <span className="font-medium">Visual Profile:</span> Interactive
                visualization of your cross-section elevation profile.
              </li>
              <li>
                <span className="font-medium">Quick Add Buttons:</span> Quickly
                add left/right points at common offset distances.
              </li>
              <li>
                <span className="font-medium">Color Coding:</span> Different
                colors for center, left, and right points for easy
                identification.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-medium text-gray-800">How to Use</h3>
            <ol className="list-decimal list-inside text-sm text-gray-600 space-y-2">
              <li>
                <span className="font-medium">Create a Station:</span> Start by
                adding your centerline points with proper station names.
              </li>
              <li>
                <span className="font-medium">Add Cross-Section Points:</span>{' '}
                Use the quick add buttons (10m Left, 20m Left, etc.) to add
                cross-section points to a station.
              </li>
              <li>
                <span className="font-medium">Enter Readings:</span> Input your
                backsight (BS), intermediate sight (IS), or foresight (FS)
                readings for each point.
              </li>
              <li>
                <span className="font-medium">View Profile:</span> Click "View
                Profile" on any station to see a visual representation of your
                cross-section.
              </li>
              <li>
                <span className="font-medium">Customize Offsets:</span> You can
                manually adjust the offset distance for each point if needed.
              </li>
            </ol>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-medium text-gray-800">
              Tips for Accurate Cross-Sections
            </h3>
            <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
              <li>
                Take readings at consistent offset intervals (e.g., every 5m or
                10m)
              </li>
              <li>Always measure offsets perpendicular to the centerline</li>
              <li>
                Include points at significant terrain changes, even if they
                don't fall on standard intervals
              </li>
              <li>Ensure your instrument is properly set up at each station</li>
              <li>
                For best results, record points on both left and right sides at
                matching offsets
              </li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const LevelingSurveyForm = () => {
  const [surveyType, setSurveyType] = useState('simple');

  return (
    <DashboardLayout>
      <div className="w-full">
        <Card className="mb-4 bg-white border border-gray-200 shadow-sm">
          <CardHeader className="bg-gray-50 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="text-lg font-semibold text-gray-800">
                  Levelling Survey
                </CardTitle>
                <CardDescription className="text-gray-600">
                  Choose the type of levelling survey to create
                </CardDescription>
              </div>

              {surveyType === 'cross-section' && <CrossSectionHelpDialog />}
            </div>
          </CardHeader>
        </Card>

        <Tabs
          defaultValue="simple"
          value={surveyType}
          onValueChange={setSurveyType}
          className="w-full"
        >
          <TabsList className="grid grid-cols-2 mb-6 bg-white border border-gray-200 shadow-sm rounded-lg overflow-hidden">
            <TabsTrigger
              value="simple"
              className={`font-medium flex items-center justify-center gap-2 py-3 transition-all
                ${
                  surveyType === 'simple'
                    ? 'bg-white border-b-2 border-b-white text-gray-900 shadow-sm z-10'
                    : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                }`}
            >
              <LayoutGrid size={16} className="text-gray-600" />
              <span>Simple Levelling</span>
              {surveyType === 'simple' && (
                <span className="ml-2 px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full">
                  Active
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="cross-section"
              className={`font-medium flex items-center justify-center gap-2 py-3 transition-all
                ${
                  surveyType === 'cross-section'
                    ? 'bg-white border-b-2 border-b-white text-gray-900 shadow-sm z-10'
                    : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                }`}
            >
              <GitBranch size={16} className="text-gray-600" />
              <span>Cross-Section Levelling</span>
              {surveyType === 'cross-section' && (
                <span className="ml-2 px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full">
                  Active
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="simple" className="m-0">
            <LevellingSimple showCrossSections={false} />
          </TabsContent>

          <TabsContent value="cross-section" className="m-0">
            <LevellingWithCrossections showCrossSections={true} />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default LevelingSurveyForm;
