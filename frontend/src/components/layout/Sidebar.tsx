import React from 'react';
import { NavLink, Link } from 'react-router-dom';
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
  ArrowLeft,
  Sparkles,
  Database,
} from 'lucide-react';

interface NavItem {
  name: string;
  path: string;
  icon: React.ReactNode;
  badge?: string;
}

const navItems: NavItem[] = [
  { name: 'Overview', path: '/overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { name: 'Pothole Map', path: '/map', icon: <MapPin className="w-4 h-4" /> },
  { name: 'Video Library', path: '/videos', icon: <Video className="w-4 h-4" /> },
  { name: 'Processing Jobs', path: '/jobs', icon: <Cpu className="w-4 h-4" /> },
  { name: 'Observations', path: '/observations', icon: <Layers className="w-4 h-4" /> },
  { name: 'Complaints', path: '/complaints', icon: <FileCheck2 className="w-4 h-4" /> },
  { name: 'Escalations', path: '/escalations', icon: <AlertTriangle className="w-4 h-4" /> },
  { name: 'Database & Personnel', path: '/database', icon: <Database className="w-4 h-4" /> },
  { name: 'Settings', path: '/settings', icon: <Settings className="w-4 h-4" /> },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-64 bg-[#0a0914]/90 backdrop-blur-xl text-slate-300 flex flex-col shrink-0 min-h-screen border-r border-purple-500/15 relative z-20">
      {/* Brand Header */}
      <Link
        to="/"
        className="p-5 border-b border-purple-500/15 flex items-center gap-3 hover:bg-purple-950/20 transition-all group"
      >
        <div className="p-2.5 bg-gradient-to-br from-purple-600 to-indigo-600 text-white rounded-xl shadow-[0_0_18px_rgba(168,85,247,0.35)] group-hover:shadow-[0_0_24px_rgba(168,85,247,0.55)] transition-shadow">
          <ShieldCheck className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-white text-sm tracking-tight flex items-center gap-1.5">
            RoadDefect OS
            <span className="inline-flex items-center px-1.5 py-0.2 text-[9px] font-mono rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
              v1.0
            </span>
          </h1>
          <p className="text-[11px] text-purple-300/70 font-medium group-hover:text-purple-200 transition-colors flex items-center gap-1 mt-0.5">
            <Sparkles className="w-3 h-3 text-purple-400" />
            <span>AI Defect Platform</span>
          </p>
        </div>
      </Link>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-bold text-purple-300/60 uppercase tracking-widest">
          Platform Operations
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/overview'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-purple-600/30 to-indigo-600/20 text-white border border-purple-500/30 shadow-[0_0_16px_rgba(168,85,247,0.2)]'
                  : 'text-slate-400 hover:bg-purple-950/30 hover:text-purple-200 hover:border-purple-500/15 border border-transparent'
              }`
            }
          >
            {item.icon}
            <span className="flex-1">{item.name}</span>
            {item.badge && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-purple-900/50 text-purple-300 border border-purple-500/30">
                {item.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer System Status & Return to Landing */}
      <div className="p-4 border-t border-purple-500/15 bg-purple-950/15 text-[11px] text-slate-400 space-y-3">
        <Link
          to="/"
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#141224] border border-purple-500/20 hover:border-purple-500/40 text-purple-200 hover:text-white transition-all shadow-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-xs font-medium">Back to Landing Page</span>
        </Link>
        <div className="flex items-center justify-between pt-1">
          <span className="text-slate-400">YOLO26s Engine</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-mono text-[10px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse"></span>
            ACTIVE
          </span>
        </div>
        <div className="text-[10px] text-purple-300/60 font-mono">
          API: <code className="text-purple-300">http://127.0.0.1:8000</code>
        </div>
      </div>
    </aside>
  );
};
