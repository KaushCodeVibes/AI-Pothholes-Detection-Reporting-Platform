import React, { useState, useRef } from 'react';
import {
  Code2,
  Server,
  Target,
  Film,
  Crosshair,
  Database,
  Layers,
  CheckCircle2,
  Clock,
  Cpu
} from 'lucide-react';

interface BentoItem {
  id: string;
  title: string;
  category: string;
  status: 'Implemented' | 'Training in Progress' | 'Integrated' | 'Pending Live DB';
  statusType: 'success' | 'warning' | 'info' | 'purple';
  description: string;
  details: string[];
  icon: React.ReactNode;
  colSpan?: string;
  accentColor: string;
}

const techItems: BentoItem[] = [
  {
    id: 'yolo26s',
    title: 'YOLO26s Detection Engine',
    category: 'Computer Vision & Deep Learning',
    status: 'Training in Progress',
    statusType: 'warning',
    description:
      'Single-stage anchor-free convolutional architecture custom-tailored for real-time pothole geometry localization from dashcam footage.',
    details: [
      'Model: Ultralytics YOLO26s (Pothole class 0)',
      'Training Host: College HP Workstation (Phase 2)',
      'Interim Adapter: Deterministic Mock / Heuristic Detector',
      'Dataset: 665 cleaned Pascal VOC images (1,739 bounding boxes)',
    ],
    icon: <Target className="w-6 h-6 text-cyan-400" />,
    colSpan: 'col-span-1 md:col-span-2 lg:col-span-2',
    accentColor: 'from-cyan-500/20 via-teal-500/10 to-transparent',
  },
  {
    id: 'fastapi',
    title: 'FastAPI Core REST API',
    category: 'Backend Microservices',
    status: 'Implemented',
    statusType: 'success',
    description:
      'High-throughput asynchronous Python 3.13 backend providing versioned REST endpoints under /api/v1/ with Pydantic v2 schemas.',
    details: [
      'Framework: FastAPI + Starlette + Uvicorn',
      'Security: Magic-byte inspection & path traversal guards',
      'Location Protocol: Explicit vehicle GPS vs. defect separation',
      'Testing: 85 passing unit & integration tests',
    ],
    icon: <Server className="w-6 h-6 text-teal-400" />,
    colSpan: 'col-span-1 md:col-span-1 lg:col-span-1',
    accentColor: 'from-teal-500/20 via-emerald-500/10 to-transparent',
  },
  {
    id: 'bytetrack',
    title: 'ByteTrack Multi-Object Tracking',
    category: 'Spatial Association',
    status: 'Implemented',
    statusType: 'success',
    description:
      'Pure-Python ByteTrack tracker linking frame-by-frame detections into continuous pothole track trajectories without C++ dependencies.',
    details: [
      'Matching Algorithm: SciPy linear sum assignment (Hungarian)',
      'Association: High/low confidence dual-threshold matching',
      'Track Synthesis: Best-frame selection & bbox timeline',
      'Deduplication: Haversine candidate duplicate grouping',
    ],
    icon: <Crosshair className="w-6 h-6 text-emerald-400" />,
    colSpan: 'col-span-1 md:col-span-1 lg:col-span-1',
    accentColor: 'from-emerald-500/20 via-teal-500/10 to-transparent',
  },
  {
    id: 'postgis',
    title: 'PostgreSQL 16 + PostGIS 3.4',
    category: 'Spatial Relational Database',
    status: 'Integrated',
    statusType: 'info',
    description:
      'Spatial database schema with dialect-aware SpatialPoint types, 8 normalized tables, and version-controlled Alembic migrations.',
    details: [
      'ORM: SQLAlchemy 2.x with declarative mappings',
      'Fallback: SQLite string geometry for local test suite',
      'Production Engine: Docker PostGIS 16-3.4 ready',
      'Data Model: Strict vehicle_observation_geom columns',
    ],
    icon: <Database className="w-6 h-6 text-blue-400" />,
    colSpan: 'col-span-1 md:col-span-2 lg:col-span-1',
    accentColor: 'from-blue-500/20 via-cyan-500/10 to-transparent',
  },
  {
    id: 'opencv',
    title: 'OpenCV Video & GPS Pipeline',
    category: 'Ingestion & Extraction',
    status: 'Implemented',
    statusType: 'success',
    description:
      'Sequential dashcam video ingestion with configurable frame extraction intervals and circular heading GPS interpolation.',
    details: [
      'Ingestion: Sequential OpenCV seek (prevents keyframe drift)',
      'GPS Parsing: Zero-dependency GPX & CSV timestamp matching',
      'Fallback: Unsynchronized telemetry isolation',
      'Formats: MP4, AVI, MOV with chunked streaming',
    ],
    icon: <Film className="w-6 h-6 text-cyan-400" />,
    colSpan: 'col-span-1 md:col-span-1 lg:col-span-1',
    accentColor: 'from-cyan-500/20 via-blue-500/10 to-transparent',
  },
  {
    id: 'celery',
    title: 'Celery + Redis Worker Engine',
    category: 'Asynchronous Processing',
    status: 'Implemented',
    statusType: 'success',
    description:
      'Background worker executing the 6-stage video pipeline and managing the statutory 24-hour municipal escalation SLA lifecycle.',
    details: [
      'Orchestrator: Celery 5.7+ with Redis broker',
      'Eager Mode: Zero-daemon development testing verified',
      'Governance: Automated 24h statutory escalation ladder',
      'Audit Trail: Comprehensive notification dispatch logging',
    ],
    icon: <Layers className="w-6 h-6 text-purple-400" />,
    colSpan: 'col-span-1 md:col-span-1 lg:col-span-1',
    accentColor: 'from-purple-500/20 via-indigo-500/10 to-transparent',
  },
  {
    id: 'react-frontend',
    title: 'React 19 + TypeScript Dashboard',
    category: 'Frontend Engineering',
    status: 'Implemented',
    statusType: 'success',
    description:
      'Enterprise government-grade dashboard styled with Tailwind CSS v4, dynamic React Router navigation, and Leaflet GIS mapping.',
    details: [
      'Stack: React 19 + TypeScript + Vite + Tailwind CSS v4',
      'GIS Engine: Leaflet with custom SVG DivIcon markers',
      'Analytics: Recharts responsive bar and donut pie charts',
      'Human Review: Mandatory approval gate dialogs (DEC-12)',
    ],
    icon: <Code2 className="w-6 h-6 text-teal-300" />,
    colSpan: 'col-span-1 md:col-span-2 lg:col-span-2',
    accentColor: 'from-teal-500/20 via-cyan-500/10 to-transparent',
  },
];

interface GlowCardProps {
  item: BentoItem;
}

const GlowCard: React.FC<GlowCardProps> = ({ item }) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const statusBadgeClasses = {
    success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    info: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    purple: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative rounded-2xl bg-[#0F1D2D]/90 border border-slate-800 p-6 transition-all duration-300 overflow-hidden group hover:border-slate-700 hover:shadow-xl ${item.colSpan || ''}`}
    >
      {/* Interactive Cursor Spotlight Glow */}
      <div
        className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: isHovered
            ? `radial-gradient(350px circle at ${mousePos.x}px ${mousePos.y}px, rgba(34, 211, 238, 0.15), transparent 80%)`
            : 'none',
        }}
      />

      {/* Subtle Ambient Gradient Corner Glow */}
      <div
        className={`absolute -top-12 -right-12 w-40 h-40 bg-gradient-to-br ${item.accentColor} rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-500`}
      />

      <div className="relative z-10 flex flex-col justify-between h-full">
        <div>
          {/* Top Bar: Icon + Category + Status */}
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="p-2.5 rounded-xl bg-[#13283A] border border-slate-700/60 shadow-inner">
              {item.icon}
            </div>

            <div className="flex flex-col items-end gap-1">
              <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                {item.category}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border font-mono ${
                  statusBadgeClasses[item.statusType]
                }`}
              >
                {item.status === 'Training in Progress' ? (
                  <Clock className="w-3 h-3 animate-pulse" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                {item.status}
              </span>
            </div>
          </div>

          {/* Title & Description */}
          <h3 className="text-lg font-bold text-white tracking-tight group-hover:text-cyan-300 transition-colors">
            {item.title}
          </h3>
          <p className="text-xs text-slate-400 mt-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        {/* Technical Specification Chips */}
        <div className="mt-5 pt-4 border-t border-slate-800/80">
          <ul className="space-y-1.5">
            {item.details.map((detail, idx) => (
              <li
                key={idx}
                className="text-[11px] text-slate-300 flex items-center gap-2 font-mono"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400/80 shrink-0" />
                <span className="truncate">{detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export const TechBentoGrid: React.FC = () => {
  return (
    <div className="w-full max-w-7xl mx-auto">
      {/* Grid Header */}
      <div className="text-center max-w-2xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-mono mb-3">
          <Cpu className="w-3.5 h-3.5" />
          <span>Full-Stack Architecture Matrix</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Engineered for Real-World Computer Vision & Spatial Integrity
        </h2>
        <p className="text-sm text-slate-400 mt-3 leading-relaxed">
          Every component in RoadDefect OS is selected for verifiable engineering rigor, 
          transparent lifecycle status, and strict location governance.
        </p>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {techItems.map((item) => (
          <GlowCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
};

export default TechBentoGrid;
