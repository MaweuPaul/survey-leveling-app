import React, { useState } from 'react';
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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/Hooks/useAuth';

const DashboardLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [expandedItems, setExpandedItems] = useState({
    levels: location.pathname.includes('/levels'),
  });

  const toggleExpand = (itemId, e) => {
    e.stopPropagation();
    setExpandedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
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
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col h-full shadow-sm">
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center">
            <span className="text-xl font-bold text-gray-800">
              <span className="text-yellow-500">S</span>urveyor
            </span>
          </div>
        </div>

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
                        onClick={() => navigate(item.path)}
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
              onClick={() => navigate('/logout')}
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="w-full">{children}</div>
      </div>
    </div>
  );
};

export default DashboardLayout;
