import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import {
  Home,
  Map,
  BarChart2,
  Settings,
  LogOut,
  LineChart,
  ChevronDown,
  Plus,
  Layers,
  TrendingUp,
  HelpCircle,
  Users,
  FileText,
  Ruler,
  FolderOpen,
  Moon,
  Sun,
  Route,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/Hooks/useAuth';
import { useTheme } from '@/contexts/ThemeContext';
import { useState } from 'react';

export function AppSidebar() {
  const { collapsed, isMobile } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logoutUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [expandedItems, setExpandedItems] = useState({
    levels: location.pathname.startsWith('/level'),
    traverse: location.pathname.startsWith('/traverse'),
    help: location.pathname.startsWith('/help'),
    projects: location.pathname.startsWith('/projects'),
  });

  const toggleExpand = (itemId, e) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const handleNavigation = (path) => {
    navigate(path);
  };

  // Check if a path is active (exact match for parent items)
  const isPathActive = (path) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    if (path === '/level') {
      return (
        location.pathname === '/level' ||
        location.pathname.startsWith('/level/')
      );
    }
    if (path === '/traverse') {
      return (
        location.pathname === '/traverse' ||
        location.pathname.startsWith('/traverse/')
      );
    }
    return location.pathname === path;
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
        {
          id: 'cross-sections',
          icon: <Layers size={16} />,
          label: 'Cross Sections',
          path: '/level/cross-sections',
        },
        {
          id: 'longitudinal',
          icon: <TrendingUp size={16} />,
          label: 'Longitudinal Profiles',
          path: '/level/longitudinal',
        },
      ],
    },
    {
      id: 'traverse',
      icon: <Route size={18} />,
      label: 'Traverse Surveys',
      path: '/traverse',
      hasChildren: true,
      children: [
        {
          id: 'view-all',
          icon: <Route size={16} />,
          label: 'View All',
          path: '/traverse',
        },
        {
          id: 'new-traverse',
          icon: <Plus size={16} />,
          label: 'New Traverse',
          path: '/traverse/new',
        },
      ],
    },
    {
      id: 'projects',
      icon: <FolderOpen size={18} />,
      label: 'Projects',
      path: '/projects',
      hasChildren: true,
      children: [
        {
          id: 'projects-list',
          icon: <FolderOpen size={16} />,
          label: 'All Projects',
          path: '/projects',
        },
        {
          id: 'new-project',
          icon: <Plus size={16} />,
          label: 'New Project',
          path: '/projects/new',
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
    {
      id: 'help',
      icon: <HelpCircle size={20} />,
      label: 'Help & Guides',
      path: '/help',
      hasChildren: true,
      children: [
        {
          id: 'cross-sections-guide',
          icon: <Map size={16} />,
          label: 'Cross-Sections Guide',
          path: '/help/cross-sections-guide',
        },
      ],
    },
  ];
  return (
    <Sidebar className="border-r border-gray-200">
      <SidebarHeader className="py-4 px-4 border-b border-gray-200">
        {!collapsed || isMobile ? (
          <div className="flex items-center">
            <span className="text-xl font-bold text-gray-800">
              <span className="text-yellow-500">S</span>urveyor
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-center">
            <span className="text-xl font-bold text-yellow-500">S</span>
          </div>
        )}
      </SidebarHeader>

      <SidebarContent className="py-2">
        <SidebarMenu>
          {sidebarItems.map((item) => (
            <SidebarMenuItem key={item.id} className="mb-0.5">
              {item.hasChildren ? (
                <div className="space-y-1">
                  <div
                    className={cn(
                      'flex items-center justify-between w-full gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200 ease-in-out cursor-pointer',
                      {
                        'bg-yellow-50 text-yellow-700 hover:bg-yellow-100':
                          isPathActive(item.path),
                        'text-gray-700 hover:bg-gray-100': !isPathActive(
                          item.path
                        ),
                      }
                    )}
                    onClick={() => handleNavigation(item.path)}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          'flex items-center justify-center w-5 h-5',
                          isPathActive(item.path)
                            ? 'text-yellow-600'
                            : 'text-gray-500'
                        )}
                      >
                        {item.icon}
                      </div>
                      {(!collapsed || isMobile) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </div>
                    {(!collapsed || isMobile) && (
                      <ChevronDown
                        size={16}
                        className={cn('transition-transform duration-200', {
                          'transform rotate-180': expandedItems[item.id],
                        })}
                        onClick={(e) => toggleExpand(item.id, e)}
                      />
                    )}
                  </div>

                  <div
                    className={cn(
                      'overflow-hidden transition-all duration-200 ease-in-out',
                      {
                        'max-h-0 opacity-0':
                          !expandedItems[item.id] || (collapsed && !isMobile),
                        'max-h-40 opacity-100':
                          expandedItems[item.id] && (!collapsed || isMobile),
                      }
                    )}
                  >
                    <ul className="pl-8 space-y-1 mt-1">
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <NavLink
                            to={child.path}
                            className={({ isActive }) =>
                              cn(
                                'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200',
                                {
                                  'bg-yellow-50 text-yellow-700': isActive,
                                  'text-gray-600 hover:bg-gray-100 hover:text-gray-800':
                                    !isActive,
                                }
                              )
                            }
                            end={child.path === '/level'}
                          >
                            <div className="flex items-center justify-center w-4 h-4 text-yellow-600">
                              {child.icon}
                            </div>
                            <span className="truncate">{child.label}</span>
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <NavLink
                  to={item.path}
                  end={true}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200',
                      {
                        'bg-yellow-50 text-yellow-700 hover:bg-yellow-100':
                          isActive,
                        'text-gray-700 hover:bg-gray-100 hover:text-gray-900':
                          !isActive,
                      }
                    )
                  }
                >
                  <div
                    className={cn(
                      'flex items-center justify-center w-5 h-5',
                      ({ isActive }) =>
                        isActive ? 'text-yellow-600' : 'text-gray-500'
                    )}
                  >
                    {item.icon}
                  </div>
                  {(!collapsed || isMobile) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </NavLink>
              )}
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="mt-auto p-4 border-t border-gray-200">
        {/* Dark mode toggle */}
        <div className="flex items-center justify-between mb-3">
          {(!collapsed || isMobile) && (
            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Appearance</span>
          )}
          <button
            onClick={toggleTheme}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-500 hover:text-yellow-500 transition-colors"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>

        <div className="flex items-center justify-between">
          {!collapsed || isMobile ? (
            <>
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
                className="text-gray-500 hover:text-gray-700 transition-colors duration-200 p-1 rounded-md hover:bg-gray-100"
                onClick={() => logoutUser()}
                title="Log out"
                aria-label="Log out"
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <button
              className="w-full flex justify-center text-gray-500 hover:text-gray-700 transition-colors duration-200 p-1 rounded-md hover:bg-gray-100"
              onClick={() => logoutUser()}
              title="Log out"
              aria-label="Log out"
            >
              <LogOut size={18} />
            </button>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
