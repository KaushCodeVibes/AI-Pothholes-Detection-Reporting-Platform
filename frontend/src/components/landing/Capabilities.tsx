import React from 'react';
import { 
  Target, 
  Film, 
  MapPin, 
  FileCheck2, 
  Sparkles, 
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface CapabilityCard {
  title: string;
  badge: string;
  description: string;
  highlight: string;
  icon: React.ReactNode;
  illustration: React.ReactNode;
  tag: string;
}

export const Capabilities: React.FC = () => {
  const capabilities: CapabilityCard[] = [
    {
      title: 'AI Pothole Detection',
      badge: 'YOLO26s Architecture',
      description:
        'Analyze dashcam video frames using deep convolutional features and custom-trained YOLO26s checkpoints to localize and classify road surface defects.',
      highlight:
        'Baseline YOLO26s checkpoint deployed (Conf 0.70, NMS IoU 0.60) with sub-100ms inference times.',
      icon: <Target className="w-5 h-5 text-purple-400" />,
      tag: 'Computer Vision',
      illustration: (
        <div className="relative h-44 w-full rounded-xl bg-[#090812] border border-purple-500/25 p-3 overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>DETECTOR: YOLO26s</span>
            <span className="text-purple-300 font-semibold font-mono">94.2% CONF</span>
          </div>

          <div className="relative my-auto flex items-center justify-center">
            <div className="w-36 h-20 border-2 border-purple-400/80 bg-purple-500/15 rounded-lg p-1.5 flex flex-col justify-between shadow-[0_0_15px_rgba(168,85,247,0.3)]">
              <span className="text-[10px] font-mono text-purple-200 font-bold">pothole: 0.94</span>
              <span className="text-[9px] font-mono text-slate-400">IoU: 0.88</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-2 border-t border-purple-500/15">
            <span>Single-Class Detection</span>
            <span className="text-emerald-400">Production Deployed</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Sequential Video Intelligence',
      badge: 'OpenCV Sequential Decoding',
      description:
        'Upload road inspection videos, extract frames at configurable sample rates, and systematically organize visual evidence for municipal review.',
      highlight:
        'Sequential frame decoding prevents keyframe compression seek drift; assigns deterministic frame IDs and microsecond offsets.',
      icon: <Film className="w-5 h-5 text-indigo-400" />,
      tag: 'Video Pipeline',
      illustration: (
        <div className="relative h-44 w-full rounded-xl bg-[#090812] border border-purple-500/25 p-3 overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>FRAME STREAM: 30 FPS</span>
            <span className="text-indigo-300 font-semibold font-mono">1.0s STEP</span>
          </div>

          <div className="flex items-center justify-center gap-2 my-auto">
            {[1, 2, 3].map((f) => (
              <div
                key={f}
                className="w-20 h-16 rounded-lg bg-[#141224] border border-purple-500/20 p-1 flex flex-col justify-between"
              >
                <div className="h-7 w-full bg-[#1c1930] rounded flex items-center justify-center">
                  <Film className="w-3 h-3 text-purple-400" />
                </div>
                <span className="text-[9px] font-mono text-slate-400 text-center">F_000{f * 10}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-2 border-t border-purple-500/15">
            <span>Sequential Extraction</span>
            <span className="text-purple-300">Zero Seek Drift</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Geospatial Telemetry & Mapping',
      badge: 'GNSS Telemetry Sync',
      description:
        'Correlate detected road surface anomalies with vehicle GPS logs from GPX or CSV tracks, maintaining transparent sensor-fix distinctions.',
      highlight:
        'Strict DEC-09 compliance: labeled as Vehicle GPS Observation Location to prevent false ground-truth claims.',
      icon: <MapPin className="w-5 h-5 text-emerald-400" />,
      tag: 'Spatial Intelligence',
      illustration: (
        <div className="relative h-44 w-full rounded-xl bg-[#090812] border border-purple-500/25 p-3 overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>GNSS FIX: VEHICLE ANTENNA</span>
            <span className="text-emerald-400 font-semibold font-mono">±15.0m UNCERTAINTY</span>
          </div>

          <div className="relative my-auto flex items-center justify-center">
            <div className="w-28 h-28 rounded-full border border-dashed border-purple-400/50 bg-purple-500/10 flex items-center justify-center">
              <div className="w-3.5 h-3.5 rounded-full bg-purple-500 shadow-[0_0_10px_#a855f7]" />
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-2 border-t border-purple-500/15">
            <span>18.5204° N, 73.8567° E</span>
            <span className="text-purple-300">Pune Survey Path</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Human-Governed Municipal Escalation',
      badge: 'DEC-12 & 24h SLA',
      description:
        'Convert verified defect observations into structured municipal complaint dossiers with automated 24-hour statutory escalation tiers.',
      highlight:
        'Decision DEC-12 prohibits autonomous submission. Reviewers must approve or provide mandatory 5-character rejection justifications.',
      icon: <FileCheck2 className="w-5 h-5 text-purple-400" />,
      tag: 'Governance & SLA',
      illustration: (
        <div className="relative h-44 w-full rounded-xl bg-[#090812] border border-purple-500/25 p-3 overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>STATE: DRAFT → APPROVED</span>
            <span className="text-purple-300 font-semibold font-mono">24h SLA COUNTDOWN</span>
          </div>

          <div className="space-y-1.5 my-auto px-1">
            <div className="flex items-center justify-between text-[10px] bg-[#141224] p-1.5 rounded-lg border border-purple-500/20 font-mono">
              <span className="text-slate-300">Level 1: Junior Ward Engineer</span>
              <span className="text-emerald-400">0 - 24 Hours</span>
            </div>
            <div className="flex items-center justify-between text-[10px] bg-[#141224] p-1.5 rounded-lg border border-purple-500/20 font-mono">
              <span className="text-slate-300">Level 2: Assistant Commissioner</span>
              <span className="text-amber-400">24 - 48 Hours</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-2 border-t border-purple-500/15">
            <span>Statutory Compliance</span>
            <span className="text-purple-300">Citizen Charter 4A</span>
          </div>
        </div>
      ),
    },
  ];

  return (
    <section id="capabilities" className="py-24 bg-[#07070b] border-t border-purple-500/15 relative overflow-hidden">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-purple-600/5 rounded-full blur-[160px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-950/40 border border-purple-500/30 text-purple-300 text-xs font-mono mb-3 shadow-[0_0_12px_rgba(168,85,247,0.15)]">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Platform Core Capabilities</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Enterprise Architecture Built for Public Infrastructure
          </h2>
          <p className="text-base text-slate-400 mt-3 leading-relaxed">
            From dashcam streaming to spatial clustering and multi-tier municipal escalation, every layer is engineered for transparency and accountability.
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {capabilities.map((c) => (
            <div
              key={c.title}
              className="glass-panel-interactive rounded-2xl p-6 sm:p-8 flex flex-col justify-between border border-purple-500/20 bg-[#0e0d1d]/80 text-left group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl bg-purple-950/50 border border-purple-500/30 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.2)]">
                    {c.icon}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/30">
                    {c.tag}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white mb-2 tracking-tight group-hover:text-purple-200 transition-colors">
                  {c.title}
                </h3>
                
                <p className="text-xs text-slate-300 leading-relaxed mb-4">
                  {c.description}
                </p>

                {/* Technical Illustration */}
                <div className="my-5">{c.illustration}</div>

                <div className="p-3 bg-[#141224] rounded-xl border border-purple-500/15 text-xs text-slate-400 font-mono">
                  <span className="text-purple-300 font-semibold block mb-0.5">Implementation Status:</span>
                  {c.highlight}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Console Link CTA */}
        <div className="mt-14 text-center">
          <Link
            to="/overview"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#141224] hover:bg-[#1a172e] border border-purple-500/30 hover:border-purple-500/50 text-purple-200 hover:text-white text-xs font-semibold transition-all shadow-md"
          >
            <span>Explore All Capabilities in Live Operational Console</span>
            <ArrowRight className="w-3.5 h-3.5 text-purple-400" />
          </Link>
        </div>

      </div>
    </section>
  );
};
