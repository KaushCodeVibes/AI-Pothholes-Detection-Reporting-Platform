import React, { useState, useRef } from 'react';
import {
  Code2,
  Server,
  Target,
  Film,
  Crosshair,
  Database,
  Layers,
  Cpu
} from 'lucide-react';

interface BentoItem {
  id: string;
  title: string;
  category: string;
  status: 'Implemented' | 'Integrated' | 'Deployed';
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
    status: 'Deployed',
    statusType: 'purple',
    description:
      'Single-stage anchor-free convolutional architecture custom-tailored for real-time pothole geometry localization from dashcam footage.',
    details: [
      'Model: Ultralytics YOLO26s custom weights (best.pt)',
      'Thresholds: 0.70 Confidence, 0.60 NMS IoU',
      'Inference: Sub-100ms CPU execution with SHA-256 integrity check',
      'Dataset: 665 cleaned Pascal VOC images (1,739 bounding boxes)',
    ],
    icon: <Target className="w-6 h-6 text-purple-400" />,
    colSpan: 'col-span-1 md:col-span-2 lg:col-span-2',
    accentColor: 'from-purple-600/25 via-indigo-600/15 to-transparent',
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
      'Framework: FastAPI + Starlette + Uvicorn (HTTP 200 Live)',
      'Security: Magic-byte inspection & path traversal guards',
      'Location Protocol: Explicit vehicle GPS vs. defect separation',
      'Test Suite: 89 passing unit & integration tests (100% OK)',
    ],
    icon: <Server className="w-6 h-6 text-indigo-400" />,
    colSpan: 'col-span-1 md:col-span-1 lg:col-span-1',
    accentColor: 'from-indigo-600/25 via-purple-600/15 to-transparent',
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
    icon: <Crosshair className="w-6 h-6 text-purple-400" />,
    colSpan: 'col-span-1 md:col-span-1 lg:col-span-1',
    accentColor: 'from-purple-600/25 via-emerald-600/15 to-transparent',
  },
  {
    id: 'postgis',
    title: 'SQLite Dev + PostgreSQL / PostGIS Ready',
    category: 'Spatial Relational Database',
    status: 'Integrated',
    statusType: 'info',
    description:
      'Spatial database schema with dialect-aware SpatialPoint types, 8 normalized tables, and version-controlled Alembic migrations.',
    details: [
      'ORM: SQLAlchemy 2.x with declarative mappings',
      'Development Runtime: Local SQLite development database (pothole_dev.db)',
      'Production Engine: Docker PostGIS 16-3.4 compatible',
      'Data Model: Strict vehicle_observation_geom coordinates',
    ],
    icon: <Database className="w-6 h-6 text-indigo-400" />,
    colSpan: 'col-span-1 md:col-span-2 lg:col-span-1',
    accentColor: 'from-indigo-600/25 via-purple-600/15 to-transparent',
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
      'Fallback: Unsynchronized telemetry isolation (NO_GPS_DATA)',
      'Formats: MP4, AVI, MOV with chunked streaming',
    ],
    icon: <Film className="w-6 h-6 text-purple-400" />,
    colSpan: 'col-span-1 md:col-span-1 lg:col-span-1',
    accentColor: 'from-purple-600/25 via-indigo-600/15 to-transparent',
  },
  {
    id: 'celery',
    title: 'Celery + Worker Engine',
    category: 'Asynchronous Processing',
    status: 'Implemented',
    statusType: 'success',
    description:
      'Background worker executing the 6-stage video pipeline and managing the statutory 24-hour municipal escalation SLA lifecycle.',
    details: [
      'Orchestrator: Celery with Redis broker architecture',
      'Eager Mode: Synchronous local development testing verified',
      'Governance: Automated 24h statutory escalation ladder',
      'Audit Trail: Comprehensive notification dispatch logging',
    ],
    icon: <Layers className="w-6 h-6 text-purple-400" />,
    colSpan: 'col-span-1 md:col-span-1 lg:col-span-1',
    accentColor: 'from-purple-600/25 via-pink-600/15 to-transparent',
  },
  {
    id: 'react-frontend',
    title: 'React 19 + TypeScript Glassmorphism',
    category: 'Frontend Engineering',
    status: 'Implemented',
    statusType: 'success',
    description:
      'Government-grade dashboard styled with Tailwind CSS v4, dynamic React Router navigation, and Leaflet GIS mapping.',
    details: [
      'Stack: React 19 + TypeScript + Vite + Tailwind CSS v4',
      'Design: Black Charcoal + Neon Purple Glassmorphism System',
      'GIS Engine: Leaflet with high-tech custom SVG DivIcon markers',
      'Human Review: Mandatory approval gate dialogs (DEC-12)',
    ],
    icon: <Code2 className="w-6 h-6 text-purple-300" />,
    colSpan: 'col-span-1 md:col-span-2 lg:col-span-2',
    accentColor: 'from-purple-600/30 via-indigo-600/20 to-transparent',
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
    success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    info: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    purple: 'bg-purple-500/20 text-purple-200 border-purple-500/40 shadow-[0_0_8px_rgba(168,85,247,0.3)]',
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative rounded-2xl bg-[#0e0d1d]/85 border border-purple-500/20 p-6 transition-all duration-300 overflow-hidden group hover:border-purple-500/40 hover:shadow-2xl hover:shadow-purple-950/40 ${item.colSpan || ''}`}
    >
      {/* Interactive Cursor Spotlight Glow */}
      <div
        className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: isHovered
            ? `radial-gradient(350px circle at ${mousePos.x}px ${mousePos.y}px, rgba(168, 85, 247, 0.2), transparent 80%)`
            : 'none',
        }}
      />

      {/* Subtle Ambient Gradient Corner Glow */}
      <div
        className={`absolute top-0 right-0 w-64 h-64 bg-gradient-to-br ${item.accentColor} rounded-full blur-3xl pointer-events-none opacity-40 group-hover:opacity-70 transition-opacity duration-500`}
      />

      <div className="relative z-10 flex flex-col justify-between h-full space-y-4 text-left">
        {/* Top Header */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 rounded-xl bg-purple-950/60 border border-purple-500/30 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.2)]">
              {item.icon}
            </div>

            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${statusBadgeClasses[item.statusType]}`}
            >
              {item.status}
            </span>
          </div>

          <span className="text-[10px] font-mono uppercase tracking-widest text-purple-300/70 font-semibold block mb-1">
            {item.category}
          </span>

          <h3 className="text-lg font-bold text-white tracking-tight group-hover:text-purple-200 transition-colors">
            {item.title}
          </h3>

          <p className="text-xs text-slate-300 mt-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        {/* Feature List Details */}
        <div className="pt-3 border-t border-purple-500/15 space-y-1.5 font-mono text-[11px] text-slate-400">
          {item.details.map((detail, index) => (
            <div key={index} className="flex items-start gap-1.5">
              <span className="text-purple-400 shrink-0 select-none">›</span>
              <span className="truncate">{detail}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const TechBentoGrid: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto relative z-10">
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-950/40 border border-purple-500/30 text-purple-300 text-xs font-mono mb-3 shadow-[0_0_12px_rgba(168,85,247,0.15)]">
          <Cpu className="w-3.5 h-3.5 text-purple-400" />
          <span>Under the Hood</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Architectural Building Blocks
        </h2>
        <p className="text-base text-slate-400 mt-3 leading-relaxed">
          Explore the modular subsystems that power RoadDefect OS, with verified production checkpoints and strict public sector standards.
        </p>
      </div>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {techItems.map((item) => (
          <GlowCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
};
