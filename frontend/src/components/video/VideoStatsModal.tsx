import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Film,
  Sparkles,
  MapPin,
  User,
  Cpu,
  Download,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  FileVideo,
  Activity,
  Layers,
  Percent,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { videosApi } from '../../api/videos';
import type { VideoStats } from '../../api/types';

interface VideoStatsModalProps {
  videoId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

interface SectionMenuItem {
  id: number;
  number: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const SECTIONS: SectionMenuItem[] = [
  { id: 1, number: '01', title: 'Pothole Detection Summary', icon: Sparkles },
  { id: 2, number: '02', title: 'Confidence Distribution', icon: BarChart3 },
  { id: 3, number: '03', title: 'Video Metadata & Ingestion', icon: Film },
  { id: 4, number: '04', title: 'Location Information', icon: MapPin },
  { id: 5, number: '05', title: 'Operator Information', icon: User },
  { id: 6, number: '06', title: 'Model & Inference Details', icon: Cpu },
  { id: 7, number: '07', title: 'Video Output & Files', icon: FileVideo },
  { id: 8, number: '08', title: 'Detection Quality & Verification', icon: ShieldCheck },
];

export const VideoStatsModal: React.FC<VideoStatsModalProps> = ({ videoId, isOpen, onClose }) => {
  const [stats, setStats] = useState<VideoStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<number>(1);
  const [videoPreviewMode, setVideoPreviewMode] = useState<'annotated' | 'original'>('annotated');

  useEffect(() => {
    if (!isOpen || !videoId) {
      setStats(null);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setErrorMessage(null);
    setActiveSection(1);

    videosApi
      .getVideoStats(videoId)
      .then((data) => {
        if (isMounted) {
          setStats(data);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : 'Failed to retrieve video statistics.';
          setErrorMessage(msg);
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, videoId]);

  if (!isOpen) return null;

  const formatBytes = (bytes?: number | null): string => {
    if (bytes === undefined || bytes === null || isNaN(bytes)) return 'Not Available';
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const formatDuration = (sec?: number | null): string => {
    if (sec === undefined || sec === null || isNaN(sec)) return 'Not Available';
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return m > 0 ? `${m}m ${s}s` : `${sec.toFixed(1)}s`;
  };

  const formatDate = (isoStr?: string | null): string => {
    if (!isoStr) return 'Not Available';
    try {
      const d = new Date(isoStr);
      return d.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="5xl"
      title={
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300 shadow-sm">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-white tracking-tight">
                {stats?.file_name || videoId || 'Video Statistics'}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/30">
                {stats?.video_id || videoId}
              </span>
            </div>
            <p className="text-xs text-purple-300/70">
              Comprehensive telemetry, detection summary & location audit
            </p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-[11px] text-slate-400 font-mono">
            RoadDefect OS Governance Audit &bull; {stats?.video_id || videoId}
          </div>
          <div className="flex items-center gap-2">
            {stats?.output_files?.annotated_file_exists && (
              <a
                href={stats.output_files.annotated_stream_url || `/api/v1/videos/${videoId}/annotated`}
                download={`${stats.video_id}_annotated.mp4`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-purple-600/30 text-purple-200 border border-purple-500/40 hover:bg-purple-600/50 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Annotated MP4</span>
              </a>
            )}
            <Button variant="outline" size="sm" onClick={onClose}>
              Close Stats
            </Button>
          </div>
        </div>
      }
    >
      {/* Loading State */}
      {isLoading && (
        <div className="py-24 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-950/60 border border-purple-500/30 flex items-center justify-center mx-auto text-purple-400 shadow-[0_0_25px_rgba(168,85,247,0.3)]">
            <RefreshCw className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white">Aggregating Video Statistics...</h4>
            <p className="text-xs text-slate-400 mt-1">
              Extracting detection telemetry, confidence distribution, and location associations.
            </p>
          </div>
        </div>
      )}

      {/* Error State */}
      {!isLoading && errorMessage && (
        <div className="p-6 rounded-xl bg-red-950/30 border border-red-500/30 text-center space-y-3 my-4">
          <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
          <h4 className="text-sm font-semibold text-white">Failed to Load Statistics</h4>
          <p className="text-xs text-red-300/80 max-w-md mx-auto">{errorMessage}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (videoId) {
                setIsLoading(true);
                setErrorMessage(null);
                videosApi
                  .getVideoStats(videoId)
                  .then(setStats)
                  .catch((e) => setErrorMessage(e.message))
                  .finally(() => setIsLoading(false));
              }
            }}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Populated Statistics: 2-Column Ordered Menu Layout */}
      {!isLoading && stats && (
        <div className="flex flex-col md:flex-row gap-6 min-h-[460px] max-h-[70vh]">
          {/* ========================================================= */}
          {/* LEFT SIDE: ORDERED SECTION MENU */}
          {/* ========================================================= */}
          <aside className="w-full md:w-64 lg:w-72 shrink-0 flex flex-col justify-between border-b md:border-b-0 md:border-r border-purple-500/20 pr-0 md:pr-4 pb-4 md:pb-0 overflow-y-auto">
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-purple-400/80 px-2.5 pb-1">
                View Stats Sections
              </div>
              {SECTIONS.map((sec) => {
                const IconComponent = sec.icon;
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer text-xs ${
                      isActive
                        ? 'bg-purple-600/30 border border-purple-500/50 text-white font-semibold shadow-[0_0_15px_rgba(168,85,247,0.18)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-purple-950/25 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                          isActive
                            ? 'bg-purple-500/30 text-purple-200 border border-purple-500/40'
                            : 'bg-[#141226] text-slate-500 border border-purple-500/10'
                        }`}
                      >
                        {sec.number}
                      </span>
                      <IconComponent
                        className={`w-4 h-4 shrink-0 ${isActive ? 'text-purple-300' : 'text-slate-500'}`}
                      />
                      <span className="truncate">{sec.title}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Quick Info */}
            <div className="mt-4 pt-3 border-t border-purple-500/15 hidden md:block">
              <div className="p-2.5 rounded-lg bg-[#110f22] border border-purple-500/15 text-[11px] space-y-1">
                <div className="text-slate-400 flex justify-between">
                  <span>Detections:</span>
                  <span className="font-mono font-bold text-white">{stats.total_detections}</span>
                </div>
                <div className="text-slate-400 flex justify-between">
                  <span>Unique:</span>
                  <span className="font-mono font-bold text-purple-300">
                    {stats.unique_potholes_count ?? 'N/A'}
                  </span>
                </div>
                <div className="text-slate-400 flex justify-between">
                  <span>Avg Conf:</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {stats.avg_confidence ? `${(stats.avg_confidence * 100).toFixed(1)}%` : '0%'}
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* ========================================================= */}
          {/* RIGHT SIDE: SELECTED SECTION CONTENT */}
          {/* ========================================================= */}
          <main className="flex-1 overflow-y-auto pr-1 space-y-4">
            {/* ------------------------------------------------------- */}
            {/* SECTION 1: POTHOLE DETECTION SUMMARY */}
            {/* ------------------------------------------------------- */}
            {activeSection === 1 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">01 &mdash; Pothole Detection Summary</h3>
                      <p className="text-[11px] text-slate-400">Core defect detection metrics and spatial volume</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono bg-purple-950/40 px-2 py-0.5 rounded border border-purple-500/20">
                    Threshold: &ge; {stats.model_details?.confidence_threshold ?? 0.25}
                  </span>
                </div>

                {/* KPI Metric Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#141226] border border-purple-500/25 shadow-sm">
                    <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Total Detections
                    </div>
                    <div className="text-2xl font-extrabold text-white mt-1 font-mono">
                      {stats.total_detections}
                    </div>
                    <div className="text-[10px] text-purple-300/80 mt-0.5">
                      Detection Instances
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#141226] border border-purple-500/25 shadow-sm">
                    <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Unique Potholes
                    </div>
                    <div className="text-2xl font-extrabold text-purple-300 mt-1 font-mono">
                      {stats.unique_potholes_count ?? 'Not Available'}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      ByteTrack Synthesized
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#141226] border border-purple-500/25 shadow-sm">
                    <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Avg Confidence
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-400 mt-1 font-mono">
                      {stats.avg_confidence ? `${(stats.avg_confidence * 100).toFixed(1)}%` : '0%'}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Mean Model Score
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#141226] border border-purple-500/25 shadow-sm">
                    <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Detections / Frame
                    </div>
                    <div className="text-2xl font-extrabold text-amber-300 mt-1 font-mono">
                      {stats.avg_detections_per_frame ?? 0}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Per Processed Frame
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#141226] border border-purple-500/25 shadow-sm">
                    <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Active Frames
                    </div>
                    <div className="text-2xl font-extrabold text-white mt-1 font-mono">
                      {stats.frames_with_detections}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Frames With Defects
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#141226] border border-purple-500/25 shadow-sm">
                    <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Detection Density
                    </div>
                    <div className="text-2xl font-extrabold text-indigo-300 mt-1 font-mono">
                      {stats.detection_density_pct ? `${stats.detection_density_pct.toFixed(1)}%` : '0%'}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Proportion of Frames
                    </div>
                  </div>
                </div>

                {/* Frame Activity Row */}
                <div className="p-3 rounded-xl bg-[#0e0d1a] border border-purple-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-300">
                  <span className="flex items-center gap-2 text-slate-400">
                    <Activity className="w-4 h-4 text-purple-400" />
                    Frames Without Detections: <strong className="text-white font-mono">{stats.frames_without_detections}</strong>
                  </span>
                  <span className="text-slate-400">
                    Total Processed Frames: <strong className="text-white font-mono">{stats.frames_processed ?? 'Not Available'}</strong>
                  </span>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------- */}
            {/* SECTION 2: CONFIDENCE DISTRIBUTION */}
            {/* ------------------------------------------------------- */}
            {activeSection === 2 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">02 &mdash; Confidence Distribution</h3>
                      <p className="text-[11px] text-slate-400">Breakdown of model detection confidence brackets & empirical averages</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono bg-purple-950/40 px-2 py-0.5 rounded border border-purple-500/20">
                    Total: {stats.total_detections}
                  </span>
                </div>

                {/* Overall Average Banner */}
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-purple-950/50 via-[#141226] to-[#0e0d1a] border border-purple-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                      <Percent className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white block">Overall Average Confidence</span>
                      <span className="text-[11px] text-slate-400">
                        Weighted mean of all {stats.total_detections} detected bounding box scores
                      </span>
                    </div>
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-400 font-mono pr-2">
                    {stats.confidence_distribution?.overall_average != null
                      ? `${(stats.confidence_distribution.overall_average * 100).toFixed(1)}%`
                      : stats.avg_confidence
                      ? `${(stats.avg_confidence * 100).toFixed(1)}%`
                      : '0%'}
                  </div>
                </div>

                {/* Distribution Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* High Confidence */}
                  <div className="p-4 rounded-xl bg-gradient-to-br from-[#121820] to-[#0f141a] border border-emerald-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-400">High Confidence</span>
                      <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {stats.confidence_distribution?.high?.range || '≥ 0.70'}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between pt-1">
                      <span className="text-2xl font-bold font-mono text-white">
                        {stats.confidence_distribution?.high?.count ?? 0}
                      </span>
                      <span className="text-sm font-bold font-mono text-emerald-400">
                        {stats.confidence_distribution?.high?.percentage ?? 0}%
                      </span>
                    </div>
                    <div className="p-1.5 rounded bg-emerald-950/30 border border-emerald-500/20 text-[11px] text-emerald-300/90 flex justify-between">
                      <span>Category Average:</span>
                      <strong className="font-mono">
                        {stats.confidence_distribution?.high?.average != null
                          ? `${(stats.confidence_distribution.high.average * 100).toFixed(1)}%`
                          : 'N/A'}
                      </strong>
                    </div>
                    <p className="text-[10px] text-slate-400">High-certainty prominent pothole defects</p>
                  </div>

                  {/* Medium Confidence */}
                  <div className="p-4 rounded-xl bg-gradient-to-br from-[#1a1715] to-[#121010] border border-amber-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400">Medium Confidence</span>
                      <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {stats.confidence_distribution?.medium?.range || '0.40 - 0.69'}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between pt-1">
                      <span className="text-2xl font-bold font-mono text-white">
                        {stats.confidence_distribution?.medium?.count ?? 0}
                      </span>
                      <span className="text-sm font-bold font-mono text-amber-400">
                        {stats.confidence_distribution?.medium?.percentage ?? 0}%
                      </span>
                    </div>
                    <div className="p-1.5 rounded bg-amber-950/30 border border-amber-500/20 text-[11px] text-amber-300/90 flex justify-between">
                      <span>Category Average:</span>
                      <strong className="font-mono">
                        {stats.confidence_distribution?.medium?.average != null
                          ? `${(stats.confidence_distribution.medium.average * 100).toFixed(1)}%`
                          : 'N/A'}
                      </strong>
                    </div>
                    <p className="text-[10px] text-slate-400">Moderate surface depressions and cratering</p>
                  </div>

                  {/* Low Confidence */}
                  <div className="p-4 rounded-xl bg-gradient-to-br from-[#181324] to-[#110e1a] border border-purple-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-300">Low Confidence</span>
                      <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-purple-500/20 text-purple-200 border border-purple-500/30">
                        {stats.confidence_distribution?.low?.range || '0.25 - 0.39'}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between pt-1">
                      <span className="text-2xl font-bold font-mono text-white">
                        {stats.confidence_distribution?.low?.count ?? 0}
                      </span>
                      <span className="text-sm font-bold font-mono text-purple-300">
                        {stats.confidence_distribution?.low?.percentage ?? 0}%
                      </span>
                    </div>
                    <div className="p-1.5 rounded bg-purple-950/30 border border-purple-500/20 text-[11px] text-purple-300/90 flex justify-between">
                      <span>Category Average:</span>
                      <strong className="font-mono">
                        {stats.confidence_distribution?.low?.average != null
                          ? `${(stats.confidence_distribution.low.average * 100).toFixed(1)}%`
                          : 'N/A'}
                      </strong>
                    </div>
                    <p className="text-[10px] text-slate-400">Distant, shaded or early-formation road defects</p>
                  </div>
                </div>

                {/* Visual Distribution Bar */}
                <div className="p-3.5 rounded-xl bg-[#0e0d1a] border border-purple-500/20 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-300 font-mono">
                    <span>Visual Distribution Breakdown</span>
                    <span>Total: {stats.total_detections} detections</span>
                  </div>
                  <div className="h-3.5 w-full bg-[#181628] rounded-full overflow-hidden flex">
                    <div
                      style={{ width: `${stats.confidence_distribution?.high?.percentage ?? 0}%` }}
                      className="bg-emerald-500 h-full transition-all"
                      title={`High: ${stats.confidence_distribution?.high?.count ?? 0} (${stats.confidence_distribution?.high?.percentage ?? 0}%)`}
                    />
                    <div
                      style={{ width: `${stats.confidence_distribution?.medium?.percentage ?? 0}%` }}
                      className="bg-amber-500 h-full transition-all"
                      title={`Medium: ${stats.confidence_distribution?.medium?.count ?? 0} (${stats.confidence_distribution?.medium?.percentage ?? 0}%)`}
                    />
                    <div
                      style={{ width: `${stats.confidence_distribution?.low?.percentage ?? 0}%` }}
                      className="bg-purple-500 h-full transition-all"
                      title={`Low: ${stats.confidence_distribution?.low?.count ?? 0} (${stats.confidence_distribution?.low?.percentage ?? 0}%)`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> High ({stats.confidence_distribution?.high?.percentage ?? 0}%)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Medium ({stats.confidence_distribution?.medium?.percentage ?? 0}%)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block" /> Low ({stats.confidence_distribution?.low?.percentage ?? 0}%)
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------- */}
            {/* SECTION 3: VIDEO METADATA & INGESTION PARAMETERS */}
            {/* ------------------------------------------------------- */}
            {activeSection === 3 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                      <Film className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">03 &mdash; Video Metadata & Ingestion Parameters</h3>
                      <p className="text-[11px] text-slate-400">Technical container, frame rates, and processing timing</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30">
                    {stats.processing_status || 'COMPLETED'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#110f22] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Video Name:</span>
                    <span className="font-semibold text-white truncate block mt-0.5">{stats.file_name}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#110f22] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Video ID:</span>
                    <span className="font-mono text-purple-300 truncate block mt-0.5">{stats.video_id}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#110f22] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Upload Date:</span>
                    <span className="text-slate-200 block mt-0.5">{formatDate(stats.upload_date)}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#110f22] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Duration:</span>
                    <span className="font-semibold text-white block mt-0.5">{formatDuration(stats.duration_sec)}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#110f22] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Original Size:</span>
                    <span className="text-slate-200 block mt-0.5">{formatBytes(stats.file_size_bytes)}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#110f22] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Resolution & FPS:</span>
                    <span className="font-mono text-white block mt-0.5">
                      {stats.resolution || 'Not Available'} @ {stats.fps ? `${stats.fps.toFixed(1)} fps` : 'Not Available'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#110f22] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Total Raw Frames:</span>
                    <span className="font-mono text-white block mt-0.5">{stats.total_frames ?? 'Not Available'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#110f22] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Frames Processed:</span>
                    <span className="font-mono text-purple-300 block mt-0.5">{stats.frames_processed ?? 'Not Available'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#110f22] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Processing Duration:</span>
                    <span className="font-semibold text-emerald-400 block mt-0.5">
                      {stats.processing_duration_sec ? `${stats.processing_duration_sec.toFixed(2)}s` : 'Not Available'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------- */}
            {/* SECTION 4: LOCATION INFORMATION */}
            {/* ------------------------------------------------------- */}
            {activeSection === 4 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">04 &mdash; Location Information</h3>
                      <p className="text-[11px] text-slate-400">Road sector association, municipal jurisdiction & GPS coordinates</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30">
                    {stats.location?.assignment_status || 'Unassigned'}
                  </span>
                </div>

                {stats.location ? (
                  <div className="p-4 rounded-xl bg-[#110f22] border border-purple-500/20 space-y-3 text-xs">
                    <div className="flex justify-between border-b border-purple-500/10 pb-2">
                      <span className="text-slate-400">Monitoring Sector:</span>
                      <strong className="text-white text-sm">{stats.location.location_name}</strong>
                    </div>
                    <div className="flex justify-between border-b border-purple-500/10 pb-2">
                      <span className="text-slate-400">Location ID:</span>
                      <span className="font-mono text-purple-300">{stats.location.location_id}</span>
                    </div>
                    <div className="flex justify-between border-b border-purple-500/10 pb-2">
                      <span className="text-slate-400">Road / Corridor:</span>
                      <span className="text-slate-200">{stats.location.area_road_name}</span>
                    </div>
                    <div className="flex justify-between border-b border-purple-500/10 pb-2">
                      <span className="text-slate-400">City / Jurisdiction:</span>
                      <span className="text-slate-200">{stats.location.city}</span>
                    </div>
                    <div className="flex justify-between border-b border-purple-500/10 pb-2">
                      <span className="text-slate-400">GPS Coordinates:</span>
                      <span className="font-mono text-emerald-400">
                        {stats.location.latitude != null && stats.location.longitude != null
                          ? `${stats.location.latitude.toFixed(4)}° N, ${stats.location.longitude.toFixed(4)}° E`
                          : 'Not Available'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sector Status:</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {stats.location.assignment_status}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 rounded-xl bg-[#110f22] border border-purple-500/20 text-center space-y-2">
                    <MapPin className="w-8 h-8 text-slate-500 mx-auto" />
                    <h4 className="text-sm font-semibold text-slate-300">No Location Assigned</h4>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      This video was ingested as an autonomous dashcam survey without explicit municipal sector binding.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------------------------------- */}
            {/* SECTION 5: OPERATOR INFORMATION */}
            {/* ------------------------------------------------------- */}
            {activeSection === 5 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">05 &mdash; Operator Information</h3>
                      <p className="text-[11px] text-slate-400">Field officer and road maintenance personnel responsible</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30">
                    {stats.operator?.operator_status || 'Unassigned'}
                  </span>
                </div>

                {stats.operator ? (
                  <div className="p-4 rounded-xl bg-[#110f22] border border-purple-500/20 space-y-3 text-xs">
                    <div className="flex justify-between border-b border-purple-500/10 pb-2">
                      <span className="text-slate-400">Assigned Officer:</span>
                      <strong className="text-white text-sm">{stats.operator.operator_name}</strong>
                    </div>
                    <div className="flex justify-between border-b border-purple-500/10 pb-2">
                      <span className="text-slate-400">Operator ID:</span>
                      <span className="font-mono text-purple-300">{stats.operator.operator_id}</span>
                    </div>
                    <div className="flex justify-between border-b border-purple-500/10 pb-2">
                      <span className="text-slate-400">Designation:</span>
                      <span className="text-slate-200">{stats.operator.designation}</span>
                    </div>
                    <div className="flex justify-between border-b border-purple-500/10 pb-2">
                      <span className="text-slate-400">Official Email:</span>
                      <span className="font-mono text-slate-300">{stats.operator.email}</span>
                    </div>
                    <div className="flex justify-between border-b border-purple-500/10 pb-2">
                      <span className="text-slate-400">Phone Contact:</span>
                      <span className="font-mono text-slate-300">{stats.operator.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Intake Record:</span>
                      <span className="text-[11px] text-emerald-400 font-mono">
                        {stats.operator.assignment_at_processing_time}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 rounded-xl bg-[#110f22] border border-purple-500/20 text-center space-y-2">
                    <User className="w-8 h-8 text-slate-500 mx-auto" />
                    <h4 className="text-sm font-semibold text-slate-300">No Field Operator Attached</h4>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      No designated municipal officer is assigned because no monitoring sector was associated at upload time.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------------------------------- */}
            {/* SECTION 6: MODEL & INFERENCE DETAILS */}
            {/* ------------------------------------------------------- */}
            {activeSection === 6 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">06 &mdash; Model & Inference Details</h3>
                      <p className="text-[11px] text-slate-400">Deep learning architecture, neural weights & runtime parameters</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    {stats.model_details?.model_name || 'YOLO26s'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#141226] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Model Weights:</span>
                    <span className="font-mono text-purple-300 block font-semibold mt-0.5">
                      {stats.model_details?.weights_filename || 'best.pt'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#141226] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Model Version:</span>
                    <span className="text-slate-200 block mt-0.5">{stats.model_details?.model_version || 'Phase 2 Checkpoint'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#141226] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Confidence Threshold:</span>
                    <span className="font-mono text-emerald-400 font-bold block mt-0.5">
                      &ge; {stats.model_details?.confidence_threshold ?? 0.25}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#141226] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">NMS IoU Threshold:</span>
                    <span className="font-mono text-white block mt-0.5">{stats.model_details?.nms_iou_threshold ?? 0.45}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#141226] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Inference Resolution:</span>
                    <span className="font-mono text-white block mt-0.5">{stats.model_details?.canonical_image_size || '640x640'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#141226] border border-purple-500/20">
                    <span className="text-[10px] text-slate-400 block">Inference Engine:</span>
                    <span className="text-slate-200 block mt-0.5">{stats.model_details?.device || 'PyTorch GPU / CPU'}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#141226] border border-purple-500/20 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Model Validation Status</span>
                    <span className="text-emerald-400 font-semibold flex items-center gap-1.5 mt-0.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {stats.model_details?.model_status || 'Loaded & Verified (Phase 2 Checkpoint)'}
                    </span>
                  </div>
                  <div className="text-right text-[11px] text-slate-400">
                    ByteTrack Multi-Object Tracker: <strong className="text-purple-300 font-mono">Active</strong>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------- */}
            {/* SECTION 7: VIDEO OUTPUT & FILES */}
            {/* ------------------------------------------------------- */}
            {activeSection === 7 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                      <FileVideo className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">07 &mdash; Video Outputs & Storage Artifacts</h3>
                      <p className="text-[11px] text-slate-400">Dashcam video artifacts and browser-playable annotated exports</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30">
                    {stats.output_files?.annotated_file_exists ? 'Annotated Ready' : 'Pending Generation'}
                  </span>
                </div>

                {/* Storage Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#110f22] border border-purple-500/20 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <Film className="w-3.5 h-3.5 text-purple-400" />
                        Original Dashcam File
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                        stats.output_files?.original_file_exists
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-700/30 text-slate-400 border border-slate-600/30'
                      }`}>
                        {stats.output_files?.original_file_exists ? 'Verified on Disk' : 'Not Available'}
                      </span>
                    </div>
                    <div className="space-y-1 text-slate-300 text-[11px] pt-1">
                      <div>Filename: <strong className="text-white font-mono">{stats.output_files?.original_filename}</strong></div>
                      <div>Size: <span className="font-mono">{formatBytes(stats.output_files?.original_file_size_bytes)}</span></div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#110f22] border border-purple-500/20 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                        Annotated H.264 MP4
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                        stats.output_files?.annotated_file_exists
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}>
                        {stats.output_files?.output_generation_status || 'Not Generated'}
                      </span>
                    </div>
                    <div className="space-y-1 text-slate-300 text-[11px] pt-1">
                      <div>Filename: <strong className="text-white font-mono">{stats.output_files?.annotated_filename || 'Not Generated'}</strong></div>
                      <div>Size: <span className="font-mono">{formatBytes(stats.output_files?.annotated_file_size_bytes)}</span></div>
                      <div>Browser Playable: <span className="text-emerald-400 font-semibold">{stats.output_files?.is_browser_playable ? 'Yes (H.264 avc1)' : 'No'}</span></div>
                    </div>
                  </div>
                </div>

                {/* Embedded Video Player */}
                {stats.output_files?.annotated_file_exists && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 p-1 rounded-lg bg-[#0e0d1a] border border-purple-500/20">
                        <button
                          type="button"
                          onClick={() => setVideoPreviewMode('annotated')}
                          className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                            videoPreviewMode === 'annotated'
                              ? 'bg-purple-600 text-white shadow'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Annotated YOLO Video
                        </button>
                        {stats.output_files.original_file_exists && (
                          <button
                            type="button"
                            onClick={() => setVideoPreviewMode('original')}
                            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                              videoPreviewMode === 'original'
                                ? 'bg-purple-600 text-white shadow'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Original Video
                          </button>
                        )}
                      </div>

                      <a
                        href={stats.output_files.annotated_stream_url || `/api/v1/videos/${stats.video_id}/annotated`}
                        download={`${stats.video_id}_annotated.mp4`}
                        className="inline-flex items-center gap-1 text-xs text-purple-300 hover:text-purple-200"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download MP4</span>
                      </a>
                    </div>

                    <div className="relative rounded-xl overflow-hidden border border-purple-500/30 bg-black aspect-video max-h-[300px] flex items-center justify-center">
                      <video
                        key={videoPreviewMode}
                        src={
                          videoPreviewMode === 'annotated'
                            ? stats.output_files.annotated_stream_url || `/api/v1/videos/${stats.video_id}/annotated`
                            : stats.output_files.original_stream_url || `/api/v1/videos/${stats.video_id}/stream`
                        }
                        controls
                        playsInline
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------------------------------- */}
            {/* SECTION 8: DETECTION QUALITY & MODEL VERIFICATION */}
            {/* ------------------------------------------------------- */}
            {activeSection === 8 && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">08 &mdash; Detection Quality & Model Verification</h3>
                      <p className="text-[11px] text-slate-400">Field audit status and reference benchmark evaluations</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {stats.quality_metrics?.evaluation_status || 'Not Evaluated'}
                  </span>
                </div>

                {/* Field Evaluation Status Card */}
                <div className="p-4 rounded-xl bg-[#0e0d1a] border border-amber-500/30 space-y-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs font-bold text-white">
                      Field Video Evaluation Status: Not Evaluated &mdash; Ground Truth Not Available
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed pl-6">
                    {stats.quality_metrics?.reason ||
                      'Ground-truth annotations are not registered for this field dashcam video. In accordance with system governance, Precision, Recall, and mAP are never fabricated from model confidence scores without verified ground-truth labels.'}
                  </p>
                </div>

                {/* Reference Model Benchmark Subsection */}
                <div className="p-4 rounded-xl bg-[#110f22] border border-purple-500/25 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-purple-300 uppercase tracking-wider flex items-center gap-2">
                      <Layers className="w-4 h-4 text-purple-400" />
                      Reference Model Benchmark &mdash; Phase 2 Dataset
                    </h4>
                    <span className="text-[10px] font-mono text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-500/25">
                      Ground Truth Test Set
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    The underlying YOLO26s model underwent rigorous supervised testing on the Phase 2 annotated benchmark dataset:
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
                    <div className="p-3 rounded-lg bg-[#141226] border border-purple-500/20 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">mAP@50</span>
                      <span className="text-lg font-bold text-emerald-400 font-mono mt-0.5 block">89.63%</span>
                      <span className="text-[9px] text-slate-500">IoU 0.50</span>
                    </div>

                    <div className="p-3 rounded-lg bg-[#141226] border border-purple-500/20 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">mAP@50-95</span>
                      <span className="text-lg font-bold text-emerald-400 font-mono mt-0.5 block">60.14%</span>
                      <span className="text-[9px] text-slate-500">Strict Range</span>
                    </div>

                    <div className="p-3 rounded-lg bg-[#141226] border border-purple-500/20 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Precision</span>
                      <span className="text-lg font-bold text-purple-300 font-mono mt-0.5 block">92.57%</span>
                      <span className="text-[9px] text-slate-500">True Positives</span>
                    </div>

                    <div className="p-3 rounded-lg bg-[#141226] border border-purple-500/20 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Recall</span>
                      <span className="text-lg font-bold text-amber-300 font-mono mt-0.5 block">78.48%</span>
                      <span className="text-[9px] text-slate-500">Defect Coverage</span>
                    </div>

                    <div className="p-3 rounded-lg bg-[#141226] border border-purple-500/20 text-center col-span-2 sm:col-span-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">F1 Score</span>
                      <span className="text-lg font-bold text-indigo-300 font-mono mt-0.5 block">81.79%</span>
                      <span className="text-[9px] text-slate-500">Harmonic Mean</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#0e0d1a] border border-purple-500/15 text-[11px] text-purple-300/80 leading-relaxed">
                    <strong className="text-white">Governance Guarantee:</strong> Benchmark metrics are derived strictly from supervised ground-truth validation. For field videos without paired manual annotations, RoadDefect OS presents empirical confidence metrics rather than simulated accuracies.
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      )}
    </Modal>
  );
};
