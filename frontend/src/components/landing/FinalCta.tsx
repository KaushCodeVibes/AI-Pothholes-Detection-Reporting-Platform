import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Activity, ShieldCheck, Cpu } from 'lucide-react';

export const FinalCta: React.FC = () => {
  return (
    <section className="relative py-28 px-4 sm:px-6 lg:px-8 bg-[#06101A] overflow-hidden border-t border-slate-800">
      {/* Background Glows */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-teal-500/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 left-1/3 w-[300px] h-[200px] bg-cyan-500/10 rounded-full blur-[90px]" />
        <div 
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #22D3EE 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      <div className="relative max-w-5xl mx-auto">
        <div className="rounded-3xl border border-teal-500/20 bg-gradient-to-b from-[#0B1E2E] to-[#07131D] p-8 sm:p-12 lg:p-16 text-center shadow-2xl shadow-teal-950/40 relative overflow-hidden">
          {/* Subtle inner grid glow accent */}
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Micro Status Chip */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-950/80 border border-teal-500/30 text-teal-300 text-xs font-mono uppercase tracking-wider mb-8">
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-ping" />
            <Activity className="w-3.5 h-3.5 text-teal-400" />
            <span>Operational Console Ready • v1.0.0-rc</span>
          </div>

          {/* Headline */}
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-6 leading-tight">
            Make Every Road Observation <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 via-cyan-300 to-sky-400">Count.</span>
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
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 font-bold text-base hover:from-teal-400 hover:to-cyan-400 transition-all duration-200 shadow-lg shadow-teal-500/25 hover:shadow-teal-500/40 hover:-translate-y-0.5"
            >
              <span>Open RoadDefect OS</span>
              <ArrowRight className="w-5 h-5" />
            </Link>

            <a
              href="#workflow"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 font-semibold text-base border border-slate-700 transition-colors duration-150"
            >
              <span>Explore the Workflow</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </a>
          </div>

          {/* Feature Badges below CTAs */}
          <div className="mt-12 pt-8 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-900/40 border border-slate-800/50">
              <ShieldCheck className="w-5 h-5 text-teal-400 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">DEC-12 Governed</p>
                <p className="text-[11px] text-slate-400">Human sign-off before dispatch</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-900/40 border border-slate-800/50">
              <Cpu className="w-5 h-5 text-cyan-400 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">Custom YOLO26s</p>
                <p className="text-[11px] text-slate-400">Specialized road defect weights</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-900/40 border border-slate-800/50">
              <Activity className="w-5 h-5 text-teal-300 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">PostGIS Spatial Math</p>
                <p className="text-[11px] text-slate-400">DEC-09 vehicle GPS attribution</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
