import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ExternalLink, GitBranch, MapPin, Terminal, Layers } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#050D15] text-slate-400 border-t border-slate-800 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center text-slate-950 font-black shadow-md shadow-teal-500/30">
                <Shield className="w-5 h-5 text-slate-950 fill-slate-950" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">
                Road<span className="text-teal-400">Defect</span> <span className="text-xs uppercase px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 font-mono font-semibold border border-teal-500/30">OS</span>
              </span>
            </Link>

            <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
              AI-Powered Road Defect Monitoring & Government Escalation Platform. 
              Engineering accountability for smart municipal infrastructure with computer vision, PostGIS spatial intelligence, and human-in-the-loop escalation.
            </p>

            <div className="pt-2 flex flex-wrap gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-teal-400 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
                Phase 8 Production Build
              </span>
              <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-slate-400 inline-flex items-center gap-1">
                <GitBranch className="w-3 h-3 text-cyan-400" />
                DEC-09 & DEC-12 Active
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-4 font-mono">
              Platform Sections
            </h4>
            <ul className="space-y-2.5">
              <li>
                <a href="#hero" className="hover:text-teal-400 transition-colors">
                  Overview
                </a>
              </li>
              <li>
                <a href="#capabilities" className="hover:text-teal-400 transition-colors">
                  Core Capabilities
                </a>
              </li>
              <li>
                <a href="#workflow" className="hover:text-teal-400 transition-colors">
                  5-Step Pipeline
                </a>
              </li>
              <li>
                <a href="#technology" className="hover:text-teal-400 transition-colors">
                  Tech Architecture
                </a>
              </li>
              <li>
                <a href="#governance" className="hover:text-teal-400 transition-colors">
                  Governance & Compliance
                </a>
              </li>
              <li>
                <a href="#preview" className="hover:text-teal-400 transition-colors">
                  Console Mockup
                </a>
              </li>
            </ul>
          </div>

          {/* Operational Console Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-4 font-mono">
              Live Console
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link to="/overview" className="hover:text-teal-400 transition-colors flex items-center gap-1">
                  System Overview
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </Link>
              </li>
              <li>
                <Link to="/map" className="hover:text-teal-400 transition-colors flex items-center gap-1">
                  GIS Spatial Map
                  <MapPin className="w-3 h-3 opacity-60" />
                </Link>
              </li>
              <li>
                <Link to="/videos" className="hover:text-teal-400 transition-colors">
                  Video Ingestion
                </Link>
              </li>
              <li>
                <Link to="/jobs" className="hover:text-teal-400 transition-colors">
                  Extraction Jobs
                </Link>
              </li>
              <li>
                <Link to="/observations" className="hover:text-teal-400 transition-colors">
                  Defect Observations
                </Link>
              </li>
              <li>
                <Link to="/complaints" className="hover:text-teal-400 transition-colors">
                  Complaints Desk
                </Link>
              </li>
              <li>
                <Link to="/escalations" className="hover:text-teal-400 transition-colors">
                  24h Escalation SLA
                </Link>
              </li>
              <li>
                <Link to="/settings" className="hover:text-teal-400 transition-colors">
                  Platform Settings
                </Link>
              </li>
            </ul>
          </div>

          {/* Architectural Notes */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-4 font-mono">
              Engineering Specs
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li className="flex items-start gap-2">
                <Terminal className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                <span>Custom YOLO26s (PyTorch 2.x, ONNX)</span>
              </li>
              <li className="flex items-start gap-2">
                <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                <span>ByteTrack + ST-DBSCAN spatio-temporal clustering</span>
              </li>
              <li className="flex items-start gap-2">
                <Shield className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                <span>DEC-12 Human Validation Gate</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>DEC-09 Vehicle GPS Attribution Notice</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal Disclaimer Box */}
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400 space-y-2 mb-8">
          <p className="font-semibold text-slate-300 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Academic Research & Engineering Prototype Notice
          </p>
          <p className="leading-relaxed">
            RoadDefect OS is an academic research and engineering prototype developed for automated road safety monitoring and spatial deduplication. 
            It is not officially affiliated with, endorsed by, or operated on behalf of any municipal road transport department, public works department (PWD), or statutory governmental body. 
            All government escalation workflows follow a strict human-in-the-loop review policy prior to any formal communication dispatch.
          </p>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} RoadDefect OS. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <a href="#governance" className="hover:text-slate-300 transition-colors">Governance Rules</a>
            <a href="#technology" className="hover:text-slate-300 transition-colors">Architecture</a>
            <Link to="/overview" className="hover:text-teal-400 transition-colors font-medium">Console</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
