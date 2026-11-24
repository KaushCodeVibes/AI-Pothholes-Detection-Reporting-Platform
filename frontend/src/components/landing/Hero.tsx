import React from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowRight, 
  ChevronDown, 
  MapPin
} from 'lucide-react';
import { ShaderAnimation } from '../ui/shader-animation';

export const Hero: React.FC = () => {
  return (
    <section id="platform" className="relative min-h-[92vh] flex items-center justify-center pt-28 pb-20 overflow-hidden bg-[#07070b]">
      {/* Background Shader Accent */}
      <ShaderAnimation opacity={0.45} />

      {/* Grid Overlay Mask */}
      <div 
        className="absolute inset-0 bg-[linear-gradient(to_right,#a855f70a_1px,transparent_1px),linear-gradient(to_bottom,#a855f70a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_70%,transparent_100%)] pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Storytelling & Action */}
          <div className="lg:col-span-7 text-left space-y-6">
            
            {/* Status Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-950/40 border border-purple-500/30 text-purple-300 text-xs font-mono backdrop-blur-md shadow-[0_0_15px_rgba(168,85,247,0.2)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-400"></span>
              </span>
              <span>AI Road Defect Intelligence & Escalation OS</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.1]">
              Smarter Roads.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-purple-200 to-indigo-300 drop-shadow-[0_0_25px_rgba(168,85,247,0.4)]">
                Safer Journeys.
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl font-normal">
              Transform dashcam footage into actionable road intelligence through custom-trained 
              YOLO26s detection, ByteTrack spatial deduplication, GPS-aware observations, and human-verified municipal grievance escalation.
            </p>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <Link
                to="/overview"
                className="inline-flex items-center justify-center gap-2.5 px-6.5 py-3.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-purple-600 via-purple-500 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-[0_0_25px_rgba(168,85,247,0.35)] hover:shadow-[0_0_35px_rgba(168,85,247,0.55)] border border-purple-400/30 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Launch Operational Console</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <a
                href="#workflow"
                onClick={(e) => {
                  e.preventDefault();
                  document.querySelector('#workflow')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-medium text-sm text-purple-200 bg-[#121021]/80 hover:bg-[#18162b] border border-purple-500/25 hover:border-purple-500/40 hover:text-white transition-all backdrop-blur-sm cursor-pointer"
              >
                <span>Pipeline Architecture</span>
                <ChevronDown className="w-4 h-4 text-purple-400" />
              </a>
            </div>

            {/* Micro Highlights Pill */}
            <div className="pt-4 grid grid-cols-3 gap-3 border-t border-purple-500/15 max-w-lg">
              <div>
                <span className="block text-xs font-bold text-white font-mono">YOLO26s</span>
                <span className="text-[11px] text-slate-400">Deployed Model</span>
              </div>
              <div>
                <span className="block text-xs font-bold text-purple-300 font-mono">ByteTrack</span>
                <span className="text-[11px] text-slate-400">Trajectory Synthesis</span>
              </div>
              <div>
                <span className="block text-xs font-bold text-white font-mono">24h SLA</span>
                <span className="text-[11px] text-slate-400">Charter Escalation</span>
              </div>
            </div>

          </div>

          {/* Right Column: High-tech Glassmorphic Telemetry HUD Card */}
          <div className="lg:col-span-5 relative">
            <div className="absolute -inset-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-3xl blur-2xl opacity-25" />
            
            <div className="relative glass-panel rounded-2xl p-5 border border-purple-500/30 bg-[#0e0d1c]/90 text-left space-y-4 shadow-2xl">
              
              {/* Telemetry Header */}
              <div className="flex items-center justify-between pb-3 border-b border-purple-500/15 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                  <span className="font-mono text-purple-200 font-semibold text-[11px]">SURVEY STREAM TELEMETRY</span>
                </div>
                <span className="font-mono text-[10px] text-slate-400">30.0 FPS • 1080p</span>
              </div>

              {/* Synthetic Camera HUD Viewport */}
              <div className="relative h-48 w-full rounded-xl bg-[#090812] border border-purple-500/20 overflow-hidden flex flex-col justify-between p-3">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>FRAME: 00142</span>
                  <span className="text-purple-300 font-semibold">REC ● 00:04.7</span>
                </div>

                {/* Bounding box mock overlay */}
                <div className="relative mx-auto my-auto w-40 h-24 border-2 border-purple-400/90 bg-purple-500/15 rounded-lg p-2 flex flex-col justify-between shadow-[0_0_20px_rgba(168,85,247,0.35)]">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="bg-purple-600 text-white px-1.5 py-0.5 rounded font-bold">pothole 92.4%</span>
                    <span className="text-purple-200 font-semibold">TRK-01</span>
                  </div>
                  <div className="text-[9px] font-mono text-purple-200/80">
                    IoU 0.84 • Area: 3,420px²
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 border-t border-purple-500/10 pt-1.5">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-purple-400" />
                    18.5204° N, 73.8567° E
                  </span>
                  <span className="text-emerald-400">±12.4m FIX</span>
                </div>
              </div>

              {/* Detection Attributes Grid */}
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                <div className="bg-[#141224] p-2.5 rounded-xl border border-purple-500/15">
                  <span className="text-[10px] text-slate-400 block">Classifier Confidence</span>
                  <span className="text-sm font-bold text-white">0.924 (HIGH)</span>
                </div>
                <div className="bg-[#141224] p-2.5 rounded-xl border border-purple-500/15">
                  <span className="text-[10px] text-slate-400 block">Trajectory Association</span>
                  <span className="text-sm font-bold text-purple-300">ByteTrack Matched</span>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
