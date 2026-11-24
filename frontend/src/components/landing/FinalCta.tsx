import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Activity } from 'lucide-react';

export const FinalCta: React.FC = () => {
  return (
    <section className="relative py-28 px-4 sm:px-6 lg:px-8 bg-[#07070b] overflow-hidden border-t border-purple-500/15">
      {/* Background Glows */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-purple-600/10 rounded-full blur-[140px]" />
        <div className="absolute top-1/3 left-1/3 w-[350px] h-[250px] bg-indigo-600/10 rounded-full blur-[100px]" />
        <div 
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #a855f7 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      <div className="relative max-w-5xl mx-auto">
        <div className="rounded-3xl border border-purple-500/25 bg-gradient-to-b from-[#100f21] to-[#0a0914] p-8 sm:p-12 lg:p-16 text-center shadow-[0_20px_60px_rgba(0,0,0,0.8),0_0_40px_rgba(168,85,247,0.15)] relative overflow-hidden">
          {/* Subtle inner grid glow accent */}
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

          {/* Micro Status Chip */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-950/60 border border-purple-500/30 text-purple-300 text-xs font-mono uppercase tracking-wider mb-8 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
            <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
            <Activity className="w-3.5 h-3.5 text-purple-400" />
            <span>Operational Console Ready • v1.0 Production Candidate</span>
          </div>

          {/* Headline */}
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-6 leading-tight">
            Make Every Road Observation <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-purple-200 to-indigo-300 drop-shadow-[0_0_20px_rgba(168,85,247,0.4)]">Count.</span>
          </h2>

          {/* Supporting Copy */}
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300 leading-relaxed mb-10">
            RoadDefect OS converts opportunistic dashcam footage into verifiable, deduplicated spatial records. 
            Empower municipal engineers with high-precision AI detection, transparent vehicle telemetry, and rigorous human-governed escalation.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/overview"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-gradient-to-r from-purple-600 via-purple-500 to-indigo-600 text-white font-bold text-base hover:from-purple-500 hover:to-indigo-500 transition-all duration-200 shadow-[0_0_25px_rgba(168,85,247,0.4)] hover:shadow-[0_0_35px_rgba(168,85,247,0.6)] hover:-translate-y-0.5 cursor-pointer"
            >
              <span>Launch Operational Dashboard</span>
              <ArrowRight className="w-5 h-5" />
            </Link>

            <Link
              to="/map"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-[#141224] hover:bg-[#1a172e] border border-purple-500/30 text-purple-200 hover:text-white font-semibold text-base transition-all duration-200 shadow-md cursor-pointer"
            >
              <span>View Pune Defect Map</span>
            </Link>
          </div>

          {/* Micro Footer Notice */}
          <p className="mt-8 text-xs text-slate-400 font-mono">
            Designed for municipal road authorities • Pune Municipal Corporation (PMC) compliance
          </p>
        </div>
      </div>
    </section>
  );
};
