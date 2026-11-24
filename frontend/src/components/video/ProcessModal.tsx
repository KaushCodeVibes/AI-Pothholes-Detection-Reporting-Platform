import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Download,
  Film,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { videosApi } from '../../api/videos';
import { jobsApi } from '../../api/jobs';
import type { VideoSummary, JobResponse } from '../../api/types';

interface ProcessModalProps {
  video: VideoSummary | null;
  isOpen: boolean;
  onClose: () => void;
  onJobStarted?: (job: JobResponse) => void;
}

export const ProcessModal: React.FC<ProcessModalProps> = ({
  video,
  isOpen,
  onClose,
  onJobStarted,
}) => {
  // Execution state
  const [activeJob, setActiveJob] = useState<JobResponse | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Video view mode: 'annotated' or 'original'
  const [videoViewMode, setVideoViewMode] = useState<'annotated' | 'original'>('annotated');

  // Sensitivity selection (default: 0.25 for maximum pothole recall)
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.25);
  const [showSensitivity, setShowSensitivity] = useState(false);

  // Live preview telemetry
  const [previewTimestamp, setPreviewTimestamp] = useState<number>(Date.now());
  const [previewError, setPreviewError] = useState(false);
  const pollIntervalRef = useRef<any>(null);

  // Reset or inspect existing job when modal opens
  useEffect(() => {
    if (!isOpen || !video) {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      setActiveJob(null);
      setErrorMessage(null);
      setVideoViewMode('annotated');
      return;
    }

    // Check if an existing job is in progress or completed for this video
    jobsApi
      .listJobs(undefined, 10, 0)
      .then((res) => {
        const matchingJob = res.items.find((j) => j.video_id === video.video_id);
        if (matchingJob) {
          setActiveJob(matchingJob);
        }
      })
      .catch(() => {});

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [isOpen, video]);

  // Polling loop for active background job
  useEffect(() => {
    if (!activeJob || activeJob.job_status === 'COMPLETED' || activeJob.job_status === 'FAILED') {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      return;
    }

    pollIntervalRef.current = setInterval(async () => {
      try {
        const updated = await jobsApi.getJob(activeJob.job_id);
        setActiveJob(updated);
        setPreviewTimestamp(Date.now());
        setPreviewError(false);
      } catch (err) {
        console.warn('Polling error for job:', err);
      }
    }, 700);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [activeJob?.job_id, activeJob?.job_status]);

  if (!video) return null;

  // Check if annotated video already exists
  const hasAnnotatedVideo = video.has_annotated_video || activeJob?.job_status === 'COMPLETED';

  // Handle START POTHOLE DETECTION trigger
  const handleStartDetection = async () => {
    setIsStarting(true);
    setErrorMessage(null);

    try {
      const job = await videosApi.processVideo(
        video.video_id,
        {
          use_mock: false, // Production YOLO26s model
          conf_threshold: confidenceThreshold,
          location_id: video.location_id || undefined, // Standalone support: location not required
        },
        true // Execute asynchronously in background thread
      );

      setActiveJob(job);
      if (onJobStarted) {
        onJobStarted(job);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to start detection process.';
      setErrorMessage(msg);
    } finally {
      setIsStarting(false);
    }
  };

  const isRunning = activeJob?.job_status === 'PROCESSING' || activeJob?.job_status === 'QUEUED';
  const isCompleted = activeJob?.job_status === 'COMPLETED';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isCompleted
          ? 'Pothole Detection & Annotation Complete'
          : isRunning
          ? 'Processing Video with YOLO26s...'
          : 'Pothole Detection Studio'
      }
      subtitle={`Source Video: ${video.video_id} (${video.file_name})`}
      maxWidth={isRunning || isCompleted ? 'xl' : 'lg'}
    >
      <div className="space-y-4 text-xs">
        {errorMessage && (
          <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 2: START DETECTION (When not running or completed) */}
        {/* ========================================================= */}
        {!isRunning && !isCompleted && !hasAnnotatedVideo && (
          <div className="space-y-4">
            {/* Video Overview Info Card */}
            <div className="p-4 rounded-xl bg-[#141224] border border-purple-500/20 grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-300">
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Duration</span>
                <span className="text-white font-mono font-semibold">{video.duration_sec.toFixed(1)}s</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Total Frames</span>
                <span className="text-white font-mono font-semibold">
                  {video.total_frames} ({video.fps.toFixed(1)} fps)
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Resolution</span>
                <span className="text-purple-300 font-mono font-semibold">
                  {video.width} × {video.height}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">File Size</span>
                <span className="text-slate-300 font-mono">
                  {(video.file_size_bytes / (1024 * 1024)).toFixed(1)} MB
                </span>
              </div>
            </div>

            {/* Model & Detection Specification Card */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-purple-950/40 border border-purple-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-purple-600/30 border border-purple-500/40 text-purple-300">
                    <Sparkles className="w-5 h-5 text-purple-300" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">Custom YOLO26s Pothole Model</h4>
                    <p className="text-[11px] text-purple-300/80">
                      High-recall inference configured to detect all visible road potholes
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 text-purple-200 border border-purple-500/30">
                  weights/best.pt
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono">
                <div className="p-2.5 rounded-lg bg-[#141224]/80 border border-purple-500/15">
                  <span className="text-slate-400 block text-[10px]">Confidence Threshold:</span>
                  <strong className="text-emerald-400 text-xs">≥ {confidenceThreshold}</strong>
                  <span className="text-[9px] text-slate-400 block">High Sensitivity</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#141224]/80 border border-purple-500/15">
                  <span className="text-slate-400 block text-[10px]">Frame Strategy:</span>
                  <strong className="text-purple-300 text-xs">Dense Frame Scan</strong>
                  <span className="text-[9px] text-slate-400 block">No Potholes Skipped</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#141224]/80 border border-purple-500/15">
                  <span className="text-slate-400 block text-[10px]">Output Codec:</span>
                  <strong className="text-amber-300 text-xs">H.264 MP4</strong>
                  <span className="text-[9px] text-slate-400 block">Browser Hardware Decoded</span>
                </div>
              </div>

              {/* Optional Sensitivity Tuning */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowSensitivity(!showSensitivity)}
                  className="text-[11px] text-purple-300 hover:text-purple-200 flex items-center gap-1 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Adjust Detection Sensitivity (Optional)</span>
                </button>
                {showSensitivity && (
                  <div className="mt-2 p-2.5 rounded-lg bg-[#110f22] border border-purple-500/20 flex items-center gap-2">
                    <span className="text-slate-400 text-[10px]">Confidence:</span>
                    {[0.20, 0.25, 0.35, 0.50].map((th) => (
                      <button
                        key={th}
                        type="button"
                        onClick={() => setConfidenceThreshold(th)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                          confidenceThreshold === th
                            ? 'bg-purple-600/40 text-purple-100 border-purple-500'
                            : 'bg-[#141224] text-slate-400 border-purple-500/20 hover:text-white'
                        }`}
                      >
                        {th} {th === 0.25 ? '(Recommended)' : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Primary START POTHOLE DETECTION Button */}
            <div className="pt-3 flex items-center justify-between border-t border-purple-500/20">
              <Button variant="outline" size="sm" onClick={onClose} disabled={isStarting}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="lg"
                onClick={handleStartDetection}
                disabled={isStarting}
                icon={isStarting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                className="px-6 py-3 text-sm font-bold shadow-[0_0_25px_rgba(168,85,247,0.5)] bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500"
              >
                {isStarting ? 'Initiating Inference...' : 'START POTHOLE DETECTION'}
              </Button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 3: PROCESSING (Live Inference & Visual Stream) */}
        {/* ========================================================= */}
        {isRunning && (
          <div className="space-y-4">
            {/* Real Status Banner */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-purple-950/40 border border-purple-500/30">
              <div className="flex items-center gap-3">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500"></span>
                </span>
                <div>
                  <div className="font-bold text-white text-xs flex items-center gap-2">
                    Running YOLO26s Pothole Inference
                    <span className="text-[10px] font-mono text-purple-300 bg-purple-900/50 px-2 py-0.5 rounded border border-purple-500/30">
                      {activeJob?.job_id}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Stage: <strong className="text-purple-300">{activeJob?.processing_stage}</strong>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-2xl font-bold font-mono text-purple-200">
                  {Math.round(activeJob?.progress_percentage ?? 0)}%
                </div>
                <div className="text-[10px] text-slate-400">Processing Progress</div>
              </div>
            </div>

            {/* LIVE YOLO DETECTION PREVIEW WINDOW */}
            <div className="relative rounded-2xl overflow-hidden border border-purple-500/30 bg-[#090812] shadow-[0_0_30px_rgba(168,85,247,0.2)] aspect-video flex items-center justify-center group">
              {activeJob?.preview_image_url && !previewError ? (
                <img
                  key={previewTimestamp}
                  src={`/api/v1/jobs/${activeJob.job_id}/preview?t=${previewTimestamp}`}
                  alt="Live YOLO Detection Frame"
                  onError={() => setPreviewError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center p-8 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-purple-950/50 border border-purple-500/30 flex items-center justify-center mx-auto text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.3)]">
                    <Sparkles className="w-6 h-6 animate-pulse" />
                  </div>
                  <div className="text-slate-300 font-semibold">Scanning Road Frames with YOLO26s...</div>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                    Live bounding box overlays and detection confidences will update continuously as frames are processed.
                  </p>
                </div>
              )}

              {/* Overlaid Real Badges */}
              <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-900/90 text-purple-100 border border-purple-400/40 backdrop-blur-md flex items-center gap-1.5 shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE YOLO26s OUTPUT
                </span>
                {activeJob?.latest_confidence && (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-black/80 text-emerald-400 border border-emerald-500/40 backdrop-blur-md shadow-lg">
                    Latest Conf: {(activeJob.latest_confidence * 100).toFixed(1)}%
                  </span>
                )}
              </div>

              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                <span className="px-3 py-1 rounded-xl text-[11px] font-mono font-bold bg-black/85 text-amber-300 border border-amber-500/30 backdrop-blur-md shadow-lg">
                  Potholes Detected: {activeJob?.detections_count ?? 0}
                </span>

                <span className="px-3 py-1 rounded-xl text-[11px] font-mono font-semibold bg-black/85 text-slate-200 border border-purple-500/30 backdrop-blur-md shadow-lg">
                  Frames: {activeJob?.processed_frames ?? 0} / {activeJob?.total_frames ?? video.total_frames}
                </span>
              </div>
            </div>

            {/* Actual Progress Bar */}
            <div className="space-y-1.5">
              <div className="w-full bg-[#141224] rounded-full h-2.5 overflow-hidden border border-purple-500/20">
                <div
                  className="bg-gradient-to-r from-purple-600 via-indigo-500 to-emerald-400 h-2.5 rounded-full transition-all duration-300 shadow-[0_0_12px_rgba(168,85,247,0.5)]"
                  style={{ width: `${Math.max(5, Math.min(100, activeJob?.progress_percentage ?? 0))}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Stage: {activeJob?.processing_stage}</span>
                <span>{activeJob?.progress_percentage?.toFixed(1) ?? '0'}% complete</span>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 4: OUTPUT (Annotated Video Player & Download) */}
        {/* ========================================================= */}
        {(isCompleted || hasAnnotatedVideo) && !isRunning && (
          <div className="space-y-4">
            {/* Success Summary Header */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/40 via-purple-950/40 to-emerald-950/40 border border-emerald-500/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Pothole Detection & Annotation Complete</h3>
                  <p className="text-xs text-emerald-300/80">
                    Video annotated with actual YOLO bounding boxes and confidence labels.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block uppercase tracking-wider">Total Potholes</span>
                  <span className="text-xl font-bold font-mono text-emerald-300">
                    {activeJob?.detections_count ?? 'Detected'}
                  </span>
                </div>
                <a
                  href={`/api/v1/videos/${video.video_id}/annotated`}
                  download={`${video.video_id}_annotated.mp4`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors shadow-[0_0_15px_rgba(168,85,247,0.4)]"
                >
                  <Download className="w-4 h-4" />
                  Download Annotated Video (.mp4)
                </a>
              </div>
            </div>

            {/* Video View Mode Toggle: Annotated vs Original */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 p-1 bg-[#121021] border border-purple-500/20 rounded-xl w-fit">
                <button
                  type="button"
                  onClick={() => setVideoViewMode('annotated')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    videoViewMode === 'annotated'
                      ? 'bg-purple-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                  <span>Annotated Output Video (With Bounding Boxes)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVideoViewMode('original')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    videoViewMode === 'original'
                      ? 'bg-purple-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Film className="w-3.5 h-3.5 text-slate-300" />
                  <span>Original Uploaded Video</span>
                </button>
              </div>

              <span className="text-[11px] font-mono text-slate-400">
                Playing: <strong className="text-white">{videoViewMode === 'annotated' ? 'Annotated H.264 Video' : 'Original Source Video'}</strong>
              </span>
            </div>

            {/* Embedded Native HTML5 Video Player */}
            <div className="relative rounded-2xl overflow-hidden border border-purple-500/30 bg-black aspect-video shadow-[0_0_30px_rgba(168,85,247,0.25)]">
              {videoViewMode === 'annotated' ? (
                <video
                  key="annotated-player"
                  controls
                  autoPlay
                  loop
                  playsInline
                  src={`/api/v1/videos/${video.video_id}/annotated`}
                  className="w-full h-full object-contain"
                >
                  Your browser does not support the video tag.
                </video>
              ) : (
                <video
                  key="original-player"
                  controls
                  autoPlay
                  loop
                  playsInline
                  src={`/api/v1/videos/${video.video_id}/stream`}
                  className="w-full h-full object-contain"
                >
                  Your browser does not support the video tag.
                </video>
              )}
            </div>

            {/* Footer with Re-run & Close */}
            <div className="pt-2 flex items-center justify-between border-t border-purple-500/20">
              <button
                type="button"
                onClick={() => {
                  setActiveJob(null);
                  handleStartDetection();
                }}
                className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1.5 underline cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Re-run Pothole Detection
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={`/api/v1/videos/${video.video_id}/annotated`}
                  download={`${video.video_id}_annotated.mp4`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141224] hover:bg-purple-950/40 border border-purple-500/20 text-purple-200 text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download MP4
                </a>
                <Button variant="outline" size="sm" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
