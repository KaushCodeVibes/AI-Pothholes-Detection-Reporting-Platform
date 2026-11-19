import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  MapPin,
  Video,
  Cpu,
  Layers,
  FileCheck2,
  AlertTriangle,
  Settings,
  ShieldCheck,
} from 'lucide-react';

interface NavItem {
  name: string;
  path: string;
  icon: React.ReactNode;
  badge?: string;
}

const navItems: NavItem[] = [
  { name: 'Overview', path: '/', icon: <LayoutDashboard className="w-4 h-4" /> },
  { name: 'Pothole Map', path: '/map', icon: <MapPin className="w-4 h-4" /> },
  { name: 'Video Management', path: '/videos', icon: <Video className="w-4 h-4" /> },
  { name: 'Processing Jobs', path: '/jobs', icon: <Cpu className="w-4 h-4" /> },
  { name: 'Observations', path: '/observations', icon: <Layers className="w-4 h-4" /> },
  { name: 'Complaints', path: '/complaints', icon: <FileCheck2 className="w-4 h-4" /> },
  { name: 'Escalations', path: '/escalations', icon: <AlertTriangle className="w-4 h-4" /> },
  { name: 'Settings', path: '/settings', icon: <Settings className="w-4 h-4" /> },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 min-h-screen border-r border-slate-800">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800 flex items-center gap-3">
        <div className="p-2 bg-blue-600 text-white rounded-lg shadow-sm">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-bold text-white text-sm tracking-tight">RoadDefect OS</h1>
          <p className="text-[11px] text-slate-400 font-medium">Govt Escalation Platform</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
          Operations
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`
            }
          >
            {item.icon}
            <span className="flex-1">{item.name}</span>
            {item.badge && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-slate-800 text-slate-300">
                {item.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer System Status */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 text-[11px] text-slate-400">
        <div className="flex items-center justify-between mb-1.5">
          <span>Engine Status</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Operational
          </span>
        </div>
        <div className="text-[10px] text-slate-400">
          Backend: <code className="text-slate-400 font-mono">/api/v1</code>
        </div>
      </div>
    </aside>
  );
};
