import React from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  HelpCircle,
  Info,
  Book,
  Map,
  Ruler,
  Compass,
} from 'lucide-react';

const LevellingWithCrossSectionsGuide = () => {
  return (
    <DashboardLayout>
      <div className="container mx-auto p-4 max-w-4xl">
        <Link
          to="/dashboard"
          className="flex items-center text-yellow-600 hover:text-yellow-700 mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Link>

        <Card className="border border-gray-300 shadow-sm mb-8">
          <CardHeader className="bg-gray-50 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <Book className="h-5 w-5 text-yellow-600" />
              <CardTitle className="text-xl font-semibold text-gray-800">
                Levelling with Cross-Sections: Complete Guide
              </CardTitle>
            </div>
            <CardDescription className="text-gray-600">
              Learn how to effectively use the cross-section features in your
              levelling surveys
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 pb-8 px-6">
            <div className="prose max-w-none">
              <h2 className="text-lg font-medium text-gray-800 mb-4 flex items-center gap-2">
                <Info className="h-5 w-5 text-blue-500" />
                Introduction to Levelling with Cross-Sections
              </h2>

              <p className="text-gray-700 mb-4">
                Cross-sections in levelling surveys provide a profile view of
                the terrain perpendicular to the main survey line. This feature
                is essential for:
              </p>

              <ul className="list-disc pl-6 mb-6 space-y-2 text-gray-700">
                <li>Road and highway design</li>
                <li>Drainage and water management planning</li>
                <li>Volume calculations for earthworks</li>
                <li>Terrain profiling for infrastructure projects</li>
                <li>Environmental impact assessments</li>
              </ul>

              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
                <h3 className="font-medium text-yellow-800 mb-1">
                  Interactive Tour Available
                </h3>
                <p className="text-yellow-700 text-sm">
                  When working with cross-sections, click the "Start Tour"
                  button in the top-right corner of the form to launch an
                  interactive walkthrough of all features.
                </p>
              </div>

              <h2 className="text-lg font-medium text-gray-800 mb-4 flex items-center gap-2 mt-8">
                <Map className="h-5 w-5 text-green-500" />
                Understanding the Cross-Section Structure
              </h2>

              <p className="text-gray-700 mb-4">
                Each station in your survey can have multiple cross-section
                points categorized as:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-md border border-blue-100">
                  <h4 className="font-medium text-blue-700 mb-2">
                    Left Points
                  </h4>
                  <p className="text-sm text-blue-600">
                    Points to the left of the centerline, with increasing
                    offsets (e.g., 10m, 20m, 30m)
                  </p>
                </div>

                <div className="bg-white p-4 rounded-md border border-gray-200">
                  <h4 className="font-medium text-gray-700 mb-2">
                    Center Points
                  </h4>
                  <p className="text-sm text-gray-600">
                    Points along the main survey line with zero offset
                  </p>
                </div>

                <div className="bg-green-50 p-4 rounded-md border border-green-100">
                  <h4 className="font-medium text-green-700 mb-2">
                    Right Points
                  </h4>
                  <p className="text-sm text-green-600">
                    Points to the right of the centerline, with increasing
                    offsets (e.g., 10m, 20m, 30m)
                  </p>
                </div>
              </div>

              <h2 className="text-lg font-medium text-gray-800 mb-4 flex items-center gap-2 mt-8">
                <Compass className="h-5 w-5 text-purple-500" />
                Step-by-Step Guide
              </h2>

              <ol className="list-decimal pl-6 mb-6 space-y-4 text-gray-700">
                <li>
                  <strong className="text-gray-800">
                    Define your Benchmark:
                  </strong>
                  <p className="mt-1">
                    Start with a benchmark point with a known elevation.
                  </p>
                </li>

                <li>
                  <strong className="text-gray-800">
                    Add Main Station Points:
                  </strong>
                  <p className="mt-1">
                    Create center points for each station along your survey
                    line.
                  </p>
                </li>

                <li>
                  <strong className="text-gray-800">
                    Add Cross-Section Points:
                  </strong>
                  <p className="mt-1">
                    For each station, add left and right points with appropriate
                    offsets.
                  </p>
                </li>

                <li>
                  <strong className="text-gray-800">Take Readings:</strong>
                  <p className="mt-1">
                    Record backsight, intermediate sight, or foresight readings
                    for each point.
                  </p>
                </li>

                <li>
                  <strong className="text-gray-800">Add Remarks:</strong>
                  <p className="mt-1">
                    Include descriptive notes about terrain features at each
                    point.
                  </p>
                </li>

                <li>
                  <strong className="text-gray-800">Review Your Data:</strong>
                  <p className="mt-1">
                    Ensure all points are properly categorized and have correct
                    readings.
                  </p>
                </li>

                <li>
                  <strong className="text-gray-800">Save and Process:</strong>
                  <p className="mt-1">
                    Save your survey and run calculations to generate
                    cross-section profiles.
                  </p>
                </li>
              </ol>

              <h2 className="text-lg font-medium text-gray-800 mb-4 flex items-center gap-2 mt-8">
                <Ruler className="h-5 w-5 text-orange-500" />
                Best Practices
              </h2>

              <ul className="list-disc pl-6 mb-6 space-y-2 text-gray-700">
                <li>Use consistent spacing between cross-section points</li>
                <li>
                  Add more points in areas with significant terrain changes
                </li>
                <li>Take readings from a stable instrument setup</li>
                <li>
                  Verify readings with multiple observations when possible
                </li>
                <li>
                  Record detailed remarks about terrain features and obstacles
                </li>
                <li>
                  Use the "Load Test Data" function to see example data
                  structure
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default LevellingWithCrossSectionsGuide;
