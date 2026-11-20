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
        'Analyze dashcam video frames using computer vision and custom-trained object detection models to localize road surface defects.',
      highlight:
        'Custom model weights training ongoing on workstation; deterministic mock adapter enabled for test pipelines.',
      icon: <Target className="w-5 h-5 text-teal-600" />,
      tag: 'Computer Vision',
      illustration: (
        <div className="relative h-44 w-full rounded-xl bg-slate-900 border border-slate-800 p-3 overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>DETECTOR: YOLO26s</span>
            <span className="text-teal-400 font-semibold">94.2% CONF</span>
          </div>

          <div className="relative my-auto flex items-center justify-center">
            <div className="w-36 h-20 border-2 border-teal-400/80 bg-teal-400/10 rounded-lg p-1.5 flex flex-col justify-between shadow-[0_0_15px_rgba(45,212,191,0.2)]">
              <span className="text-[10px] font-mono text-teal-300 font-bold">pothole: 0.94</span>
              <span className="text-[9px] font-mono text-slate-400">IoU: 0.88</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-2 border-t border-slate-800">
            <span>Single-Class Detection</span>
            <span className="text-amber-400">Phase 2 Weights Training</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Video Intelligence',
      badge: 'OpenCV Sequential Pipeline',
      description:
        'Upload road inspection videos, extract frames at configurable sample rates, and systematically organize visual evidence for review.',
      highlight:
        'Sequential frame decoding prevents keyframe compression seek drift; organizes deterministic frame IDs.',
      icon: <Film className="w-5 h-5 text-blue-600" />,
      tag: 'Media Ingestion',
      illustration: (
        <div className="relative h-44 w-full rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-600">
            <span>EXTRACTION: 2 FPS</span>
            <span className="text-blue-600 font-semibold">Step: 15 Frames</span>
          </div>

          {/* Frame Stack Visual */}
          <div className="flex items-center justify-center gap-2 py-2">
            {[1, 2, 3, 4].map((f) => (
              <div
                key={f}
                className="w-16 h-18 rounded-lg bg-white border border-slate-200 shadow-xs p-1.5 flex flex-col justify-between"
              >
                <div className="w-full h-8 bg-slate-100 rounded flex items-center justify-center">
                  <Film className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <span className="text-[9px] font-mono text-slate-500 text-center">
                  #{f * 15}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-2 border-t border-slate-200">
            <span>Stream Chunked Upload</span>
            <span className="text-blue-700">Zero Drift Verified</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Location Intelligence',
      badge: 'Telemetry Georeferencing',
      description:
        'Synchronize available vehicle GPS telemetry with video timestamps to organize geospatial observations across survey passes.',
      highlight:
        'Strict governance rule: Vehicle GPS coordinate does not equal exact physical pothole coordinate.',
      icon: <MapPin className="w-5 h-5 text-cyan-600" />,
      tag: 'Spatial GIS',
      illustration: (
        <div className="relative h-44 w-full rounded-xl bg-slate-900 border border-slate-800 p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>COORDINATE FIX</span>
            <span className="text-cyan-400 font-semibold">GNSS Synchronized</span>
          </div>

          <div className="relative my-auto flex items-center justify-center">
            {/* Circular Uncertainty Radius */}
            <div className="relative flex items-center justify-center">
              <div className="w-24 h-24 rounded-full border border-cyan-500/40 bg-cyan-500/10 animate-pulse flex items-center justify-center">
                <div className="w-12 h-12 rounded-full border border-cyan-400/60 bg-cyan-400/20 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-cyan-300" />
                </div>
              </div>
              <span className="absolute -bottom-1 text-[9px] font-mono text-cyan-300 bg-slate-950/90 px-1.5 rounded">
                ±15.0m Radius
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-2 border-t border-slate-800">
            <span>Sensor: Vehicle GNSS</span>
            <span className="text-amber-400">Observation Fix Only</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Accountable Reporting',
      badge: 'Mandatory Human Review Gate',
      description:
        'Create evidence-linked complaint drafts and enforce authorized human review workflows before municipal dispatch.',
      highlight:
        'Autonomous official dispatch is strictly forbidden; human review advances status from DRAFT to APPROVED.',
      icon: <FileCheck2 className="w-5 h-5 text-purple-600" />,
      tag: 'Governance',
      illustration: (
        <div className="relative h-44 w-full rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-600">
            <span>WORKFLOW GATE: DEC-12</span>
            <span className="text-purple-600 font-semibold">24h SLA Countdown</span>
          </div>

          {/* Stepper Status Pill */}
          <div className="my-auto space-y-1.5">
            <div className="flex items-center justify-between text-[11px] p-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-mono">
              <span>01 • DRAFT</span>
              <span className="font-semibold">Human Review</span>
            </div>
            <div className="flex items-center justify-between text-[11px] p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-mono">
              <span>02 • APPROVED</span>
              <span className="font-semibold">Ward Assigned</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-2 border-t border-slate-200">
            <span>Audit Trail Preserved</span>
            <span className="text-purple-700">Official Submission</span>
          </div>
        </div>
      ),
    },
  ];

  return (
    <section id="capabilities" className="py-24 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-mono mb-3">
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>Platform Capabilities</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#162435] tracking-tight">
            End-to-End Visual Infrastructure Intelligence
          </h2>
          <p className="text-base text-slate-600 mt-3 leading-relaxed">
            From raw dashcam streams to auditable municipal grievance dossiers, every stage 
            is engineered for reproducibility, spatial precision, and responsible human oversight.
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {capabilities.map((cap, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl border border-slate-200 p-7 shadow-xs hover:shadow-xl hover:border-slate-300 transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                {/* Header: Tag + Badge */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 group-hover:scale-105 transition-transform">
                      {cap.icon}
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 font-mono">
                      {cap.tag}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-slate-100 text-slate-700 border border-slate-200">
                    {cap.badge}
                  </span>
                </div>

                {/* Title & Description */}
                <h3 className="text-xl font-bold text-[#162435] tracking-tight">
                  {cap.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {cap.description}
                </p>
              </div>

              {/* Visual Illustration Block */}
              <div className="my-6">
                {cap.illustration}
              </div>

              {/* Bottom Callout */}
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-500 leading-relaxed italic">
                  <strong>Engineering Note:</strong> {cap.highlight}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Action Link to Dashboard */}
        <div className="mt-12 text-center">
          <Link
            to="/overview"
            className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-900 group"
          >
            <span>Explore all features in the operational dashboard</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

      </div>
    </section>
  );
};

export default Capabilities;
