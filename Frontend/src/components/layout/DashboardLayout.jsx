import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  ClipboardList,
  Ruler,
  Map,
  BarChart2,
  Users,
  Settings,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/Hooks/useAuth';

const DashboardLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [activeSidebarItem, setActiveSidebarItem] = useState(() => {
    // Extract the first part of the path to determine active item
    const path = location.pathname.split('/')[1] || 'dashboard';
    return path === 'survey' ? 'survey-form' : path;
  });

  const sidebarItems = [
    {
      id: 'dashboard',
      icon: <Home size={20} />,
      label: 'Dashboard',
      path: '/dashboard',
    },
    {
      id: 'surveys',
      icon: <ClipboardList size={20} />,
      label: 'Surveys',
      path: '/surveys',
    },
    {
      id: 'survey-form',
      icon: <Ruler size={20} />,
      label: 'New Survey',
      path: '/survey',
    },
    { id: 'map', icon: <Map size={20} />, label: 'Map View', path: '/map' },
    {
      id: 'analytics',
      icon: <BarChart2 size={20} />,
      label: 'Analytics',
      path: '/analytics',
    },
    { id: 'team', icon: <Users size={20} />, label: 'Team', path: '/team' },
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
              <li key={item.id}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      {
                        'bg-yellow-50 text-yellow-700':
                          item.id === activeSidebarItem || isActive,
                        'text-gray-700 hover:bg-gray-100':
                          item.id !== activeSidebarItem && !isActive,
                      }
                    )
                  }
                  onClick={() => setActiveSidebarItem(item.id)}
                >
                  {item.icon}
                  {item.label}
                  {item.id === activeSidebarItem && (
                    <div className="ml-auto w-1.5 h-5 bg-yellow-500 rounded-full" />
                  )}
                </NavLink>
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
