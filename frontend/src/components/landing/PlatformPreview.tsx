import React from 'react';
import { Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  MapPin, 
  ArrowRight,
  Compass
} from 'lucide-react';

export const PlatformPreview: React.FC = () => {
  return (
    <section id="preview" className="py-24 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-mono mb-3">
            <LayoutDashboard className="w-3.5 h-3.5 text-teal-600" />
            <span>Interactive Console Preview</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#162435] tracking-tight">
            Designed for Municipal Decision-Makers
          </h2>
          <p className="text-base text-slate-600 mt-3 leading-relaxed">
            A unified interface for engineers, field officers, and administrators to review video passes, 
            inspect geospatial tracks, and accelerate road repair timelines.
          </p>
        </div>

        {/* Dashboard Preview Frame Mockup */}
        <div className="relative rounded-2xl bg-slate-900 border border-slate-800 p-2 sm:p-4 shadow-2xl overflow-hidden">
          
          {/* Top Window Chrome */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 text-xs text-slate-400 font-mono">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
              <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
              <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
              <span className="ml-2 text-slate-300">roaddefect-os.gov.internal/overview</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/30 text-[10px]">
                Illustrative Preview
              </span>
            </div>
          </div>

          {/* Inner Dashboard Mockup Body */}
          <div className="bg-slate-50 p-4 sm:p-6 rounded-b-xl text-left space-y-6">
            
            {/* Mock Top Banner */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center justify-between text-xs text-blue-900">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="font-semibold">
                  Location Governance Active: All coordinates represent vehicle observation locations (±15m).
                </span>
              </div>
              <span className="text-[10px] font-mono text-blue-700 hidden md:inline">
                Pune Zone 3 (Shivajinagar)
              </span>
            </div>

            {/* Mock KPI Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <div className="text-xs text-slate-500 font-medium">Survey Videos</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">3 Completed</div>
                <div className="text-[11px] text-teal-600 mt-1">100% Ingested</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <div className="text-xs text-slate-500 font-medium">Pothole Tracks</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">56 Observations</div>
                <div className="text-[11px] text-blue-600 mt-1">ByteTrack Associated</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <div className="text-xs text-slate-500 font-medium">Vehicle GPS Fixes</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">100% Georeferenced</div>
                <div className="text-[11px] text-cyan-600 mt-1">±15m Radius</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <div className="text-xs text-slate-500 font-medium">Active Escalations</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">0 Critical</div>
                <div className="text-[11px] text-emerald-600 mt-1">Within 24h SLA</div>
              </div>
            </div>

            {/* Split View: Mini Map + Complaint Dossier List */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left: GIS Map Visual Preview */}
              <div className="lg:col-span-7 bg-slate-900 rounded-xl border border-slate-800 p-4 text-white relative h-64 overflow-hidden flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-1.5 text-cyan-400">
                    <MapPin className="w-4 h-4" />
                    <span>GIS DEFECT OVERLAY</span>
                  </div>
                  <span className="text-[10px] text-slate-400">Shivajinagar Survey Corridor</span>
                </div>

                {/* Simulated Map Markers */}
                <div className="relative w-full h-36 flex items-center justify-around">
                  <div className="relative flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-rose-500/20 border border-rose-500 flex items-center justify-center animate-ping" />
                    <div className="absolute top-1 w-6 h-6 rounded-full bg-rose-600 text-white font-mono text-[9px] font-bold flex items-center justify-center shadow-lg">
                      94%
                    </div>
                    <span className="text-[9px] font-mono text-slate-300 mt-3 bg-slate-950/80 px-1 rounded">
                      Track #042
                    </span>
                  </div>

                  <div className="relative flex flex-col items-center">
                    <div className="w-6 h-6 rounded-full bg-amber-500 text-white font-mono text-[9px] font-bold flex items-center justify-center shadow-lg">
                      78%
                    </div>
                    <span className="text-[9px] font-mono text-slate-300 mt-2 bg-slate-950/80 px-1 rounded">
                      Track #019
                    </span>
                  </div>

                  <div className="relative flex flex-col items-center">
                    <div className="w-6 h-6 rounded-full bg-rose-600 text-white font-mono text-[9px] font-bold flex items-center justify-center shadow-lg">
                      89%
                    </div>
                    <span className="text-[9px] font-mono text-slate-300 mt-2 bg-slate-950/80 px-1 rounded">
                      Track #031
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 border-t border-slate-800 pt-2">
                  <span>Leaflet Interactive GIS</span>
                  <span className="text-teal-400">Layer: OpenStreetMap + Confidence Radius</span>
                </div>
              </div>

              {/* Right: Complaint Ledger Preview */}
              <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 pb-2 border-b border-slate-100">
                  <span>Grievance Dossiers</span>
                  <span className="text-[10px] font-mono text-slate-400">PMC Protocol</span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-800 block">Jangali Maharaj Road Defect</span>
                      <span className="text-[10px] text-slate-500 font-mono">Assigned: Junior Engineer</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                      APPROVED
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-800 block">FC Road Cavity Track #019</span>
                      <span className="text-[10px] text-slate-500 font-mono">Awaiting Operator Review</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                      DRAFT
                    </span>
                  </div>
                </div>

                <div className="pt-2 text-[11px] text-slate-500 text-center font-mono">
                  Full 8-section administrative dashboard live
                </div>
              </div>

            </div>

          </div>
        </div>

        {/* CTA Button to Live Operational Dashboard */}
        <div className="mt-12 text-center">
          <Link
            to="/overview"
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white shadow-lg shadow-teal-600/20 hover:shadow-cyan-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <span>Explore the Operations Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

      </div>
    </section>
  );
};

export default PlatformPreview;
