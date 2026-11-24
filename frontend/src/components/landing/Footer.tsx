import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ExternalLink, GitBranch } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#050508] text-slate-400 border-t border-purple-500/15 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white font-black shadow-[0_0_15px_rgba(168,85,247,0.4)]">
                <Shield className="w-5 h-5 text-white fill-white" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">
                Road<span className="text-purple-400">Defect</span> <span className="text-xs uppercase px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono font-semibold border border-purple-500/30">OS</span>
              </span>
            </Link>

            <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
              AI-Powered Road Defect Monitoring & Government Escalation Platform. 
              Engineering accountability for smart municipal infrastructure with computer vision, spatial intelligence, and human-in-the-loop escalation.
            </p>

            <div className="pt-2 flex flex-wrap gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded bg-[#121021] border border-purple-500/25 text-purple-300 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Baseline YOLO26s Active
              </span>
              <span className="px-2.5 py-1 rounded bg-[#121021] border border-purple-500/25 text-slate-400 inline-flex items-center gap-1">
                <GitBranch className="w-3 h-3 text-purple-400" />
                DEC-09 & DEC-12 Active
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-4 font-mono">
              Platform Sections
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <a href="#platform" className="hover:text-purple-400 transition-colors">
                  Overview
                </a>
              </li>
              <li>
                <a href="#capabilities" className="hover:text-purple-400 transition-colors">
                  Core Capabilities
                </a>
              </li>
              <li>
                <a href="#workflow" className="hover:text-purple-400 transition-colors">
                  5-Step Pipeline
                </a>
              </li>
              <li>
                <a href="#technology" className="hover:text-purple-400 transition-colors">
                  Technology Stack
                </a>
              </li>
              <li>
                <a href="#governance" className="hover:text-purple-400 transition-colors">
                  Governance Protocol
                </a>
              </li>
            </ul>
          </div>

          {/* Operational Console Routes */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-4 font-mono">
              Operational Pages
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/overview" className="hover:text-purple-400 transition-colors">
                  Operations Overview
                </Link>
              </li>
              <li>
                <Link to="/map" className="hover:text-purple-400 transition-colors">
                  GIS Pothole Map
                </Link>
              </li>
              <li>
                <Link to="/videos" className="hover:text-purple-400 transition-colors">
                  Video Management
                </Link>
              </li>
              <li>
                <Link to="/jobs" className="hover:text-purple-400 transition-colors">
                  Processing Jobs
                </Link>
              </li>
              <li>
                <Link to="/observations" className="hover:text-purple-400 transition-colors">
                  Track Observations
                </Link>
              </li>
              <li>
                <Link to="/complaints" className="hover:text-purple-400 transition-colors">
                  Municipal Complaints
                </Link>
              </li>
              <li>
                <Link to="/escalations" className="hover:text-purple-400 transition-colors">
                  24h SLA Escalations
                </Link>
              </li>
            </ul>
          </div>

          {/* Technical Specs */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-4 font-mono">
              Technical Stack
            </h4>
            <ul className="space-y-2 text-xs font-mono text-slate-400">
              <li>YOLO26s • Ultralytics</li>
              <li>ByteTrack Tracker</li>
              <li>FastAPI • Python 3.13</li>
              <li>React 19 • TypeScript</li>
              <li>Tailwind CSS • Glassmorphism</li>
              <li>SQLite / PostgreSQL</li>
              <li>Leaflet • OpenStreetMap</li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-purple-500/10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2026 RoadDefect OS • AI Pothole Detection & Government Escalation Platform.</p>
          <div className="flex items-center gap-6">
            <span className="text-purple-300 font-mono">Pune Municipal Corporation Jurisdiction</span>
            <a
              href="https://github.com/kaustubh3271/AI-Pothole-Detection-Platform"
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple-400 hover:text-purple-300 transition-colors flex items-center gap-1"
            >
              <span>GitHub Repository</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
