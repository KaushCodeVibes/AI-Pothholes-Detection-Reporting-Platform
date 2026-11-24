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
      icon: <Upload className="w-5 h-5 text-purple-400" />,
      technicalArtifact: 'POST /api/v1/videos (MP4/AVI/MOV)',
    },
    {
      step: '02',
      title: 'Frame Extraction',
      shortDesc: 'Extract frames with timestamps',
      fullDesc:
        'OpenCV sequentially decodes frames at a configured sampling rate (default 1.0s / 1 FPS), assigning deterministic IDs and preserving source microsecond timestamps.',
      icon: <Film className="w-5 h-5 text-indigo-400" />,
      technicalArtifact: 'Extractor: sequential seek, zero drift',
    },
    {
      step: '03',
      title: 'AI Detection Inference',
      shortDesc: 'Detect potholes & extract visual evidence',
      fullDesc:
        'Baseline YOLO26s detector scores candidate road surface defects, emitting bounding boxes [x1, y1, x2, y2] with confidence ratings (Conf: 0.70, IoU: 0.60).',
      icon: <Target className="w-5 h-5 text-purple-400" />,
      technicalArtifact: 'YOLO26s custom inference adapter (best.pt)',
    },
    {
      step: '04',
      title: 'Tracking & Telemetry Sync',
      shortDesc: 'Track across frames & associate GNSS telemetry',
      fullDesc:
        'ByteTrack spatial association stitches frame detections into continuous pothole tracks, while GPX/CSV telemetry interpolates vehicle GPS observation fixes.',
      icon: <Crosshair className="w-5 h-5 text-emerald-400" />,
      technicalArtifact: 'ByteTrack Hungarian + Haversine deduplication',
    },
    {
      step: '05',
      title: 'Human Review & Escalation',
      shortDesc: 'Verify evidence and initiate municipal ticket',
      fullDesc:
        'Mandatory human review gates complaint submission. Once approved, the ticket is dispatched and the statutory 24-hour SLA clock begins ticking.',
      icon: <UserCheck className="w-5 h-5 text-purple-400" />,
      technicalArtifact: 'DEC-12 Human Review Gate + Citizen Charter 4A',
    },
  ];

  return (
    <section id="workflow" className="py-24 bg-[#0a0914] border-t border-purple-500/15 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-950/40 border border-purple-500/30 text-purple-300 text-xs font-mono mb-3 shadow-[0_0_12px_rgba(168,85,247,0.15)]">
            <Compass className="w-3.5 h-3.5 text-purple-400" />
            <span>5-Step Operational Pipeline</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            How RoadDefect OS Works
          </h2>
          <p className="text-base text-slate-400 mt-3 leading-relaxed">
            A deterministic, auditable pipeline ensuring every road defect is tracked from raw video capture to municipal resolution.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {steps.map((s) => (
            <div
              key={s.step}
              className="glass-panel-interactive rounded-2xl p-5 flex flex-col justify-between border border-purple-500/20 bg-[#0e0d1d]/80 text-left relative group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-purple-400/80">
                    STEP {s.step}
                  </span>
                  <div className="p-2 rounded-xl bg-purple-950/50 border border-purple-500/30 text-purple-300">
                    {s.icon}
                  </div>
                </div>

                <h3 className="text-sm font-bold text-white mb-1 tracking-tight group-hover:text-purple-200 transition-colors">
                  {s.title}
                </h3>
                
                <p className="text-[11px] text-purple-300/80 font-medium mb-2">
                  {s.shortDesc}
                </p>

                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  {s.fullDesc}
                </p>
              </div>

              <div className="pt-3 border-t border-purple-500/15 text-[10px] text-purple-300/70 font-mono">
                {s.technicalArtifact}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Banner */}
        <div className="mt-12 glass-panel rounded-2xl p-5 border border-purple-500/25 flex flex-col sm:flex-row items-center justify-between gap-4 bg-gradient-to-r from-purple-950/30 via-[#0e0d1d] to-indigo-950/30">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-purple-400 shrink-0" />
            <p className="text-xs text-slate-300">
              <strong className="text-white">Auditable Traceability:</strong> Every detection record maintains immutable foreign keys back to source video ID and microsecond frame offset.
            </p>
          </div>
          <Link
            to="/jobs"
            className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 shrink-0"
          >
            <span>View Background Worker Queue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>
    </section>
  );
};
