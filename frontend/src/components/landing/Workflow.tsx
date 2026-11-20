import React from 'react';
import { 
  Upload, 
  Film, 
  Target, 
  Crosshair, 
  UserCheck, 
  ArrowRight,
  ShieldCheck,
  Compass
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface WorkflowStep {
  step: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  icon: React.ReactNode;
  technicalArtifact: string;
}

export const Workflow: React.FC = () => {
  const steps: WorkflowStep[] = [
    {
      step: '01',
      title: 'Upload Dashcam Video',
      shortDesc: 'Upload road inspection footage',
      fullDesc:
        'Dashcam recordings are ingested through streaming chunked file uploads, validating magic bytes and container decodability to prevent memory exhaustion.',
      icon: <Upload className="w-5 h-5 text-teal-600" />,
      technicalArtifact: 'POST /api/v1/videos (MP4/AVI/MOV)',
    },
    {
      step: '02',
      title: 'Frame Extraction',
      shortDesc: 'Extract frames with timestamps',
      fullDesc:
        'OpenCV sequentially decodes frames at a configured sampling rate (default 0.5s / 2 FPS), assigning deterministic IDs and preserving source microsecond timestamps.',
      icon: <Film className="w-5 h-5 text-blue-600" />,
      technicalArtifact: 'Extractor: sequential seek, zero drift',
    },
    {
      step: '03',
      title: 'AI-Assisted Detection',
      shortDesc: 'Detect potholes & extract visual evidence',
      fullDesc:
        'Single-stage YOLO26s detector scores candidate road surface defects, emitting bounding boxes [x1, y1, x2, y2] with confidence ratings.',
      icon: <Target className="w-5 h-5 text-emerald-600" />,
      technicalArtifact: 'YOLO26s inference adapter (or deterministic mock)',
    },
    {
      step: '04',
      title: 'Tracking & GPS Synchronization',
      shortDesc: 'Track across frames & associate GNSS telemetry',
      fullDesc:
        'ByteTrack spatial association stitches frame detections into continuous pothole tracks, while GPX/CSV telemetry interpolates vehicle GPS observation fixes.',
      icon: <Crosshair className="w-5 h-5 text-cyan-600" />,
      technicalArtifact: 'ByteTrack Hungarian + Haversine deduplication',
    },
    {
      step: '05',
      title: 'Human Review & Reporting',
      shortDesc: 'Review evidence and prepare complaint workflows',
      fullDesc:
        'The mandatory human review gate requires authorized operators to inspect detections, assign Pune Municipal Corporation ward engineers, and officially submit dossiers.',
      icon: <UserCheck className="w-5 h-5 text-purple-600" />,
      technicalArtifact: 'DEC-12 Human Approval Gate (24h SLA)',
    },
  ];

  return (
    <section id="workflow" className="py-24 bg-white border-y border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-mono mb-3">
            <Compass className="w-3.5 h-3.5 text-blue-600" />
            <span>Operational Workflow</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#162435] tracking-tight">
            How RoadDefect OS Operates
          </h2>
          <p className="text-base text-slate-600 mt-3 leading-relaxed">
            A step-by-step pipeline connecting vehicle dashcam footage to verified 
            municipal defect escalation and field verification.
          </p>
        </div>

        {/* 5-Step Connected Timeline */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 relative">
          
          {/* Desktop Connecting Line */}
          <div 
            className="hidden md:block absolute top-12 left-10 right-10 h-0.5 bg-gradient-to-r from-teal-400 via-blue-400 to-purple-400 z-0 opacity-40"
            aria-hidden="true"
          />

          {steps.map((s) => (
            <div
              key={s.step}
              className="relative z-10 flex flex-col bg-slate-50/70 border border-slate-200 rounded-2xl p-5 hover:bg-white hover:shadow-lg hover:border-slate-300 transition-all duration-300"
            >
              {/* Step Circle & Icon */}
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center font-mono font-bold text-xs text-slate-800">
                  {s.step}
                </div>
                <div className="p-2 rounded-lg bg-white border border-slate-200">
                  {s.icon}
                </div>
              </div>

              {/* Title & Short Desc */}
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                {s.title}
              </h3>
              <p className="text-xs font-semibold text-teal-700 mt-0.5 mb-2">
                {s.shortDesc}
              </p>

              {/* Full Description */}
              <p className="text-xs text-slate-600 leading-relaxed flex-1">
                {s.fullDesc}
              </p>

              {/* Technical Footnote */}
              <div className="mt-4 pt-3 border-t border-slate-200/80">
                <span className="text-[10px] font-mono text-slate-500 block truncate">
                  {s.technicalArtifact}
                </span>
              </div>
            </div>
          ))}

        </div>

        {/* Workflow Bottom Banner: Governance Gate Emphasis */}
        <div className="mt-14 p-6 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="flex items-start gap-3 max-w-2xl">
            <div className="p-2 rounded-xl bg-teal-500/20 text-teal-300 border border-teal-500/40 shrink-0">
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="text-left">
              <h4 className="text-sm font-bold text-white">
                Human-in-the-Loop Governance Protocol (DEC-12)
              </h4>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Autonomous filing to municipal systems is strictly prevented. Human review advances complaints from 
                <strong> DRAFT</strong> to <strong>APPROVED</strong>, activating the statutory 24-hour SLA timer.
              </p>
            </div>
          </div>

          <Link
            to="/overview"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950 hover:brightness-110 transition-all shrink-0 shadow-md"
          >
            <span>Launch Pipeline UI</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>
    </section>
  );
};

export default Workflow;
