import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Map,
  BarChart2,
  Users,
  Settings,
  LogOut,
  LineChart,
  ChevronDown,
  Plus,
  Menu,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/Hooks/useAuth';
import { Navigate } from 'react-router-dom';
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

const DashboardLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, loading, logoutUser } = useAuth();
  const [expandedItems, setExpandedItems] = useState({
    levels: location.pathname.includes('/levels'),
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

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

  // Check if screen is mobile
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    // Initial check
    checkIfMobile();

    // Add event listener
    window.addEventListener('resize', checkIfMobile);

    // Clean up
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // Close sidebar when clicking a link on mobile
  const handleNavigation = (path) => {
    navigate(path);
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  const toggleExpand = (itemId, e) => {
    e.stopPropagation();
    setExpandedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  // Logout handlers
  const handleLogoutClick = () => {
    setLogoutDialogOpen(true);
  };

  const confirmLogout = async () => {
    setLogoutDialogOpen(false);
    await logoutUser();
  };

  const sidebarItems = [
    {
      id: 'dashboard',
      icon: <Home size={20} />,
      label: 'Dashboard',
      path: '/dashboard',
    },
    {
      id: 'levels',
      icon: <LineChart size={18} />,
      label: 'Level Surveys',
      path: '/level',
      hasChildren: true,
      children: [
        {
          id: 'view-all',
          icon: <LineChart size={16} />,
          label: 'View All',
          path: '/level',
        },
        {
          id: 'new-survey',
          icon: <Plus size={16} />,
          label: 'New Survey',
          path: '/level/new',
        },
      ],
    },
    { id: 'map', icon: <Map size={20} />, label: 'Map View', path: '/map' },
    {
      id: 'analytics',
      icon: <BarChart2 size={20} />,
      label: 'Analytics',
      path: '/analytics',
    },
    {
      id: 'settings',
      icon: <Settings size={20} />,
      label: 'Settings',
      path: '/settings',
    },
  ];

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-gray-100">
      {/* Mobile Header */}
      <div className="lg:hidden bg-white py-3 px-4 flex items-center justify-between border-b border-gray-200">
        <div className="flex items-center">
          <span className="text-xl font-bold text-gray-800">
            <span className="text-yellow-500">S</span>urveyor
          </span>
        </div>
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-md text-gray-500 hover:bg-gray-100"
        >
          {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Overlay for mobile when sidebar is open */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-10"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      {/* Sidebar */}
      <div
        className={cn(
          'lg:w-64 bg-white border-r border-gray-200 flex flex-col shadow-sm z-20',
          isMobile
            ? 'fixed inset-y-0 left-0 transform transition-transform duration-300 ease-in-out w-72'
            : 'relative',
          isMobile && !sidebarOpen && '-translate-x-full'
        )}
      >
        {/* Sidebar Header - Only shows on desktop */}
        <div className="hidden lg:block p-4 border-b border-gray-200">
          <div className="flex items-center">
            <span className="text-xl font-bold text-gray-800">
              <span className="text-yellow-500">S</span>urveyor
            </span>
          </div>
        </div>

        {/* Mobile sidebar close button */}
        {isMobile && (
          <div className="flex justify-end p-2">
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-md lg:hidden"
            >
              <X size={20} />
            </button>
          </div>
        )}

        {/* Sidebar Navigation */}
        <nav className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-1">
            {sidebarItems.map((item) => (
              <li key={item.id} className="space-y-1">
                {item.hasChildren ? (
                  <>
                    <div
                      className={cn(
                        'flex items-center justify-between w-full gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        {
                          'bg-yellow-50 text-yellow-700':
                            location.pathname.includes(item.path),
                          'text-gray-700 hover:bg-gray-100':
                            !location.pathname.includes(item.path),
                        }
                      )}
                    >
                      <div
                        className="flex items-center gap-3 cursor-pointer"
                        onClick={() => handleNavigation(item.path)}
                      >
                        {item.icon}
                        {item.label}
                      </div>
                      <ChevronDown
                        size={16}
                        className={cn('transition-transform cursor-pointer', {
                          'transform rotate-180': expandedItems[item.id],
                        })}
                        onClick={(e) => toggleExpand(item.id, e)}
                      />
                    </div>

                    {expandedItems[item.id] && (
                      <ul className="pl-8 space-y-1 mt-1">
                        {item.children.map((child) => (
                          <li key={child.id}>
                            <NavLink
                              to={child.path}
                              onClick={() => isMobile && setSidebarOpen(false)}
                              className={({ isActive }) =>
                                cn(
                                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                                  {
                                    'bg-yellow-50 text-yellow-700': isActive,
                                    'text-gray-600 hover:bg-gray-100':
                                      !isActive,
                                  }
                                )
                              }
                            >
                              {child.icon}
                              {child.label}
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <NavLink
                    to={item.path}
                    onClick={() => isMobile && setSidebarOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        {
                          'bg-yellow-50 text-yellow-700': isActive,
                          'text-gray-700 hover:bg-gray-100': !isActive,
                        }
                      )
                    }
                  >
                    {item.icon}
                    {item.label}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
                {user?.firstName?.[0] || 'U'}
              </div>
              <div className="text-sm">
                <p className="font-medium text-gray-700">
                  {user?.firstName || 'User'}
                </p>
                <p className="text-xs text-gray-500">{user?.company || ''}</p>
              </div>
            </div>
            <button
              className="text-gray-500 hover:text-gray-700"
              onClick={handleLogoutClick}
              title="Log out"
              aria-label="Log out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {/* Mobile menu button */}
        {isMobile && !sidebarOpen && (
          <button
            onClick={toggleSidebar}
            className="fixed bottom-4 right-4 z-10 bg-yellow-500 text-white p-3 rounded-full shadow-lg hover:bg-yellow-600 lg:hidden"
          >
            <Menu size={24} />
          </button>
        )}
        <div className="w-full">{children}</div>
      </div>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Log out</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to log out of your account?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmLogout}
              className="bg-yellow-500 hover:bg-yellow-600 text-black"
            >
              Log out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default DashboardLayout;
