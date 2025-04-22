import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/Hooks/useAuth';
import { Navigate } from 'react-router-dom';
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarRail,
} from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';

const DashboardLayout = ({ children }) => {
  const location = useLocation();
  const { isAuthenticated, loading } = useAuth();

  // Authentication check - redirect to login if not authenticated
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return (
    <SidebarProvider defaultCollapsed={false}>
      <div className="flex min-h-screen bg-gray-50">
        <AppSidebar />
        <SidebarRail />
        <main className="flex-1 overflow-auto transition-all duration-200">
          <div className="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8">
            {/* Mobile Header with SidebarTrigger */}
            <div className="sticky top-0 z-10 flex items-center justify-between mb-4 lg:hidden bg-white py-3 px-4 rounded-lg shadow-sm border border-gray-200">
              <SidebarTrigger className="text-gray-500 hover:bg-gray-100 rounded-md" />
              <div className="text-lg font-bold">
                <span className="text-yellow-500">S</span>urveyor
              </div>
              <div className="w-10"></div> {/* Empty div for balance */}
            </div>

            {/* Main content */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
              {children}
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;
