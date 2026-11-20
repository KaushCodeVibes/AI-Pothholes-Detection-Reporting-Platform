import React from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowRight, 
  ChevronDown, 
  MapPin, 
  ShieldCheck, 
  Activity
} from 'lucide-react';
import { ShaderAnimation } from '../ui/shader-animation';

export const Hero: React.FC = () => {
  return (
    <section id="platform" className="relative min-h-[92vh] flex items-center justify-center pt-28 pb-20 overflow-hidden bg-[#081522]">
      {/* Three.js Shader Background Accent */}
      <ShaderAnimation opacity={0.65} />

      {/* Grid Overlay Mask */}
      <div 
        className="absolute inset-0 bg-[linear-gradient(to_right,#0f1d2d15_1px,transparent_1px),linear-gradient(to_bottom,#0f1d2d15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_70%,transparent_100%)] pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Storytelling & Action */}
          <div className="lg:col-span-7 text-left space-y-6">
            
            {/* Status Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-mono backdrop-blur-md shadow-xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
              </span>
              <span>AI-Powered Road Monitoring Prototype</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.1]">
              Smarter Roads.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 via-cyan-300 to-bright-teal">
                Safer Journeys.
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl font-normal">
              Transform dashcam footage into actionable road intelligence through AI-assisted 
              pothole detection, visual evidence, GPS-aware observations and accountable reporting workflows.
            </p>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <Link
                to="/overview"
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-teal-500 to-cyan-400 hover:from-teal-400 hover:to-cyan-300 text-slate-950 shadow-lg shadow-teal-500/25 hover:shadow-cyan-400/35 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <span>Explore Platform</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <a
                href="#workflow"
                onClick={(e) => {
                  e.preventDefault();
                  document.querySelector('#workflow')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-medium text-sm text-slate-300 bg-[#0F1D2D]/90 hover:bg-[#13283A] border border-slate-700/80 hover:text-white transition-all backdrop-blur-sm"
              >
                <span>See How It Works</span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </a>
            </div>

            {/* Micro Highlights Pill */}
            <div className="pt-4 grid grid-cols-3 gap-3 border-t border-slate-800/80 max-w-lg">
              <div>
                <span className="block text-xs font-semibold text-white">YOLO26s</span>
                <span className="text-[11px] text-slate-400">Object Detection</span>
              </div>
              <div>
                <span className="block text-xs font-semibold text-white">ByteTrack</span>
                <span className="text-[11px] text-slate-400">Spatial Association</span>
              </div>
              <div>
                <span className="block text-xs font-semibold text-white">24h SLA</span>
                <span className="text-[11px] text-slate-400">Citizen Escalation</span>
              </div>
            </div>

          </div>

          {/* Right Column: Creative Visual Illustration */}
          <div className="lg:col-span-5 relative">
            
            {/* Visual Glass Box */}
            <div className="relative rounded-2xl bg-[#0F1D2D]/90 border border-slate-700/80 p-5 shadow-2xl backdrop-blur-md overflow-hidden group">
              
              {/* Card Header: Simulated Sensor Viewport */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800 text-xs font-mono">
                <div className="flex items-center gap-2 text-cyan-400">
                  <Activity className="w-4 h-4 animate-pulse" />
                  <span className="font-semibold">SURVEY VIEWPORT</span>
                </div>
                <span className="text-[11px] text-slate-400">FEED: CAM_PUNE_01</span>
              </div>

              {/* Graphic: Perspective Road Canvas Simulation */}
              <div className="relative h-60 w-full rounded-xl bg-[#081522] border border-slate-800 overflow-hidden flex items-center justify-center">
                
                {/* Simulated Road Surface Grid */}
                <div 
                  className="absolute inset-0 opacity-40 bg-[linear-gradient(to_bottom,transparent_0%,#0f1d2d_100%),repeating-linear-gradient(90deg,#22d3ee10_0,#22d3ee10_2px,transparent_0,transparent_40px)]"
                />

                {/* Road Perspective Vanishing Lines */}
                <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 400 240">
                  {/* Road Edges */}
                  <line x1="160" y1="40" x2="20" y2="240" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
                  <line x1="240" y1="40" x2="380" y2="240" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
                  
                  {/* Center Lane Divider */}
                  <line x1="200" y1="40" x2="200" y2="240" stroke="#5eead4" strokeWidth="2" strokeDasharray="16 16" className="opacity-60" />
                  
                  {/* Scanning Laser Horizon Sweep */}
                  <line x1="80" y1="130" x2="320" y2="130" stroke="#22d3ee" strokeWidth="1.5" className="opacity-75" />
                </svg>

                {/* Simulated AI Detection Bounding Box */}
                <div className="absolute top-[35%] left-[26%] w-[48%] h-[42%] border-2 border-teal-400/90 bg-teal-400/10 rounded-lg p-2 flex flex-col justify-between shadow-[0_0_20px_rgba(94,234,212,0.2)] animate-pulse">
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold text-teal-300 bg-[#081522]/90 px-1.5 py-0.5 rounded border border-teal-500/40">
                    <span>POTHOLE #042</span>
                    <span>94.2% CONF</span>
                  </div>

                  <div className="flex items-center justify-between text-[9px] font-mono text-cyan-300">
                    <span>TRACK_001</span>
                    <span>BBOX: [412, 530]</span>
                  </div>
                </div>

                {/* GPS Observation Fix Badge */}
                <div className="absolute bottom-3 left-3 bg-[#0F1D2D]/95 border border-slate-700/80 px-2.5 py-1 rounded-md text-[10px] font-mono text-slate-300 flex items-center gap-1.5 shadow-sm">
                  <MapPin className="w-3 h-3 text-cyan-400" />
                  <span>GPS Fix: 18.5204° N, 73.8567° E</span>
                </div>

                {/* Status Indicator */}
                <div className="absolute top-3 right-3 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-medium text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>ACTIVE TRACK</span>
                </div>
              </div>

              {/* Lower Telemetry Info Bar */}
              <div className="mt-4 pt-3 border-t border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>VEHICLE GPS ACCURACY</span>
                  <span className="text-slate-200">±15.0m (Consumer GNSS)</span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>HUMAN GOVERNANCE</span>
                  <span className="text-teal-400 font-semibold">Review Gate Active</span>
                </div>

                {/* Conceptual Notice Footnote */}
                <div className="pt-1 text-[10px] text-slate-400 text-center italic">
                  * Conceptual Demonstration — Dashcam Video to Verified Road Intelligence
                </div>
              </div>
            </div>

            {/* Floating Decorative Badges */}
            <div className="absolute -bottom-5 -left-5 bg-[#13283A] border border-teal-500/30 p-3 rounded-xl shadow-xl hidden sm:flex items-center gap-3 backdrop-blur-md">
              <div className="p-2 bg-teal-500/20 text-teal-300 rounded-lg">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="text-left">
                <span className="text-xs font-bold text-white block">Audit-Compliant</span>
                <span className="text-[10px] text-slate-400">Human Approval Mandatory</span>
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
};

export default Hero;
