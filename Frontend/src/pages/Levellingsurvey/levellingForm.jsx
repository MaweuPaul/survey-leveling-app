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
import { LayoutGrid, GitBranch } from 'lucide-react';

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
