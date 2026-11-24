import React from 'react';
import { Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ArrowRight,
  Compass,
  Video,
  Layers,
  FileCheck2,
  AlertTriangle
} from 'lucide-react';

export const PlatformPreview: React.FC = () => {
  return (
    <section id="preview" className="py-24 bg-[#0a0914] border-t border-purple-500/15 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-950/40 border border-purple-500/30 text-purple-300 text-xs font-mono mb-3 shadow-[0_0_12px_rgba(168,85,247,0.15)]">
            <LayoutDashboard className="w-3.5 h-3.5 text-purple-400" />
            <span>Interactive Operational Preview</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Designed for Municipal Decision-Makers
          </h2>
          <p className="text-base text-slate-400 mt-3 leading-relaxed">
            A unified interface for engineers, field officers, and administrators to review video passes, 
            inspect geospatial tracks, and accelerate road repair timelines.
          </p>
        </div>

        {/* Dashboard Preview Frame Mockup */}
        <div className="relative rounded-2xl bg-[#0e0d1d] border border-purple-500/30 p-2 sm:p-4 shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_30px_rgba(168,85,247,0.15)] overflow-hidden">
          
          {/* Top Window Chrome */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-purple-500/15 text-xs text-slate-400 font-mono">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
              <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
              <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
              <span className="ml-2 text-slate-300">roaddefect-os.gov.internal/overview</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px]">
                Live Console Mockup
              </span>
            </div>
          </div>

          {/* Inner Dashboard Mockup Body */}
          <div className="bg-[#07070b] p-4 sm:p-6 rounded-b-xl text-left space-y-5">
            
            {/* Mock Top Banner */}
            <div className="bg-purple-950/20 border border-purple-500/25 rounded-xl p-3.5 flex items-center justify-between text-xs text-purple-200">
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-purple-400 shrink-0" />
                <span className="font-semibold text-white">
                  Location Governance Active: All coordinates represent vehicle observation fixes (±15m).
                </span>
              </div>
              <span className="text-[10px] font-mono text-purple-300 hidden md:inline">
                Pune Zone 3 (Shivajinagar)
              </span>
            </div>

            {/* Mock Metric Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
                <div className="flex justify-between items-start">
                  <span className="text-[11px] text-purple-300/70 font-semibold uppercase">Total Videos</span>
                  <Video className="w-4 h-4 text-purple-400" />
                </div>
                <div className="text-2xl font-bold text-white font-mono mt-1">3</div>
                <div className="text-[10px] text-slate-400 mt-1">3 processed with YOLO26s</div>
              </div>
              <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
                <div className="flex justify-between items-start">
                  <span className="text-[11px] text-indigo-300/70 font-semibold uppercase">Observations</span>
                  <Layers className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="text-2xl font-bold text-white font-mono mt-1">5</div>
                <div className="text-[10px] text-slate-400 mt-1">Synthesized tracklets</div>
              </div>
              <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
                <div className="flex justify-between items-start">
                  <span className="text-[11px] text-purple-300/70 font-semibold uppercase">Complaints</span>
                  <FileCheck2 className="w-4 h-4 text-purple-400" />
                </div>
                <div className="text-2xl font-bold text-white font-mono mt-1">0</div>
                <div className="text-[10px] text-slate-400 mt-1">Human review pending</div>
              </div>
              <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
                <div className="flex justify-between items-start">
                  <span className="text-[11px] text-rose-300/70 font-semibold uppercase">Escalations</span>
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                </div>
                <div className="text-2xl font-bold text-white font-mono mt-1">0</div>
                <div className="text-[10px] text-slate-400 mt-1">All SLAs satisfied</div>
              </div>
            </div>

            {/* Mock Action Strip */}
            <div className="pt-2 flex items-center justify-between">
              <span className="text-xs text-slate-400 font-mono">
                Running Baseline YOLO26s (Conf 0.70 / IoU 0.60) on SQLite local backend
              </span>
              <Link
                to="/overview"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:shadow-purple-600/40"
              >
                <span>Open Full Interactive Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};
