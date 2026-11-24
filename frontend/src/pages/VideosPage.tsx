import React, { useEffect, useState } from 'react';
import {
  UploadCloud,
  Play,
  Trash2,
  CheckCircle2,
  Film,
  Sparkles,
  Download,
  Clock,
  Layers,
  BarChart3,
} from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Button } from '../components/common/Button';
import { Table, type Column } from '../components/common/Table';
import { Modal } from '../components/common/Modal';
import { VideoUploader } from '../components/video/VideoUploader';
import { ProcessModal } from '../components/video/ProcessModal';
import { VideoStatsModal } from '../components/video/VideoStatsModal';
import { videosApi } from '../api/videos';
import type { VideoSummary, JobResponse, VideoDetail } from '../api/types';

export const VideosPage: React.FC = () => {
  const [videos, setVideos] = useState<VideoSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [limit] = useState(25);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals & Active Detection
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedProcessVideo, setSelectedProcessVideo] = useState<VideoSummary | null>(null);
  const [selectedStatsVideoId, setSelectedStatsVideoId] = useState<string | null>(null);
  const [videoToDelete, setVideoToDelete] = useState<VideoSummary | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const fetchVideos = async () => {
    try {
      setError(null);
      const res = await videosApi.listVideos(limit, offset);
      setVideos(res.items);
      setTotal(res.total);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve videos.';
      setError(msg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, [offset]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchVideos();
  };

  const handleDelete = async () => {
    if (!videoToDelete) return;
    try {
      await videosApi.deleteVideo(videoToDelete.video_id);
      setNotification(`Video ${videoToDelete.video_id} removed successfully.`);
      setVideoToDelete(null);
      fetchVideos();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete video.';
      alert(msg);
    }
  };

  const handleUploadSuccess = (newVid: VideoDetail) => {
    setIsUploadOpen(false);
    setNotification(`Video ${newVid.video_id} uploaded successfully! Opening detection studio...`);
    fetchVideos();
    // Immediately open detection studio for the newly uploaded video
    setSelectedProcessVideo(newVid);
  };

  const columns: Column<VideoSummary>[] = [
    {
      header: 'Video ID & File',
      accessor: 'video_id',
      render: (v) => (
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-purple-950/50 border border-purple-500/30 text-purple-400">
            <Film className="w-4 h-4 shrink-0" />
          </div>
          <div>
            <span className="font-mono font-bold text-white tracking-tight block text-xs">
              {v.video_id}
            </span>
            <span className="text-slate-400 font-mono text-[11px] truncate max-w-xs block">
              {v.file_name}
            </span>
          </div>
        </div>
      ),
    },
    {
      header: 'Resolution',
      render: (v) => (
        <span className="font-mono text-purple-200 text-xs">
          {v.width} × {v.height}
        </span>
      ),
    },
    {
      header: 'Duration',
      render: (v) => (
        <span className="font-mono text-slate-300 text-xs flex items-center gap-1">
          <Clock className="w-3 h-3 text-purple-400" />
          {v.duration_sec.toFixed(1)}s
        </span>
      ),
    },
    {
      header: 'Frames / FPS',
      render: (v) => (
        <span className="text-slate-300 text-xs">
          <strong className="text-white font-mono">{v.total_frames}</strong>{' '}
          <span className="text-purple-300/60 font-mono">({v.fps.toFixed(1)} fps)</span>
        </span>
      ),
    },
    {
      header: 'File Size',
      render: (v) => (
        <span className="text-slate-300 font-mono text-xs">
          {(v.file_size_bytes / (1024 * 1024)).toFixed(2)} MB
        </span>
      ),
    },
    {
      header: 'Detection Output',
      render: (v) =>
        v.has_annotated_video ? (
          <span className="inline-flex items-center gap-1.5 font-mono text-emerald-300 text-[11px] bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-500/30 shadow-sm">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Annotated MP4 Ready
          </span>
        ) : (
          <span className="text-slate-500 text-xs italic">Unprocessed</span>
        ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (v) => (
        <div className="flex items-center justify-end gap-2">
          {v.has_annotated_video ? (
            <>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setSelectedProcessVideo(v)}
                icon={<Play className="w-3.5 h-3.5" />}
                className="bg-purple-600 hover:bg-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.35)]"
              >
                Watch & Details
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedStatsVideoId(v.video_id)}
                icon={<BarChart3 className="w-3.5 h-3.5 text-purple-400" />}
                className="border-purple-500/40 hover:bg-purple-950/40 text-purple-200 hover:text-white"
              >
                VIEW STATS
              </Button>
              <a
                href={`/api/v1/videos/${v.video_id}/annotated`}
                download={`${v.video_id}_annotated.mp4`}
                className="p-1.5 rounded-lg bg-[#141224] hover:bg-purple-950/40 border border-purple-500/20 text-purple-300 hover:text-white transition-colors"
                title="Download Annotated Video"
              >
                <Download className="w-3.5 h-3.5" />
              </a>
            </>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setSelectedProcessVideo(v)}
              icon={<Play className="w-3.5 h-3.5" />}
              className="bg-purple-600 hover:bg-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.35)]"
            >
              Start Detection
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setVideoToDelete(v)}
            className="text-rose-400 hover:text-rose-300 hover:bg-rose-950/30"
            icon={<Trash2 className="w-3.5 h-3.5" />}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-full pb-16">
      <Header
        title="Uploaded Road Videos & Pothole Detection"
        subtitle="Upload road survey footage, run custom YOLO26s inference, and inspect annotated video output"
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsUploadOpen(true)}
            icon={<UploadCloud className="w-4 h-4" />}
            className="shadow-[0_0_20px_rgba(168,85,247,0.4)]"
          >
            Upload Road Video
          </Button>
        }
      />

      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        {notification && (
          <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-emerald-200 text-xs flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{notification}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-emerald-400 hover:text-emerald-200 font-bold ml-2 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {error && (
          <div className="p-3.5 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-200 text-xs shadow-lg">
            {error}
          </div>
        )}

        {/* HERO UPLOAD & DETECTION BANNER */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-[#17112b] via-[#120e24] to-[#0d0a19] border border-purple-500/30 shadow-[0_0_30px_rgba(168,85,247,0.15)] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-purple-500/20 text-purple-200 border border-purple-500/40 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>High-Recall YOLO26s Pothole Detection</span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Instant Road Survey Pothole Analysis
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Upload any dashcam or road video to run our custom-trained YOLO26s model. Dense frame scanning ensures small, shadowed, and transient potholes are reliably captured and bounded with confidence scores in a downloadable MP4 video.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3">
            <Button
              variant="primary"
              size="lg"
              onClick={() => setIsUploadOpen(true)}
              icon={<UploadCloud className="w-5 h-5" />}
              className="px-6 py-3.5 text-sm font-bold shadow-[0_0_25px_rgba(168,85,247,0.45)] bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500"
            >
              Upload Road Video
            </Button>
          </div>
        </div>

        {/* VIDEOS REPOSITORY TABLE */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                Video Repository & Detection Runs ({total})
              </h3>
              <p className="text-xs text-slate-400">
                Click "Start Detection" to run inference or "Watch & Details" to inspect annotated video playback.
              </p>
            </div>
          </div>

          <Table
            columns={columns}
            data={videos}
            keyExtractor={(v) => v.video_id}
            isLoading={isLoading}
            emptyText="No road videos uploaded yet. Use the upload button above to add a video."
            total={total}
            limit={limit}
            offset={offset}
            onPageChange={setOffset}
          />
        </div>
      </div>

      {/* Step 1: Upload Modal */}
      <Modal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        title="Upload Road Survey Video"
        subtitle="Select a road video file for YOLO pothole detection"
        maxWidth="lg"
      >
        <VideoUploader
          onUploadSuccess={handleUploadSuccess}
          onCancel={() => setIsUploadOpen(false)}
        />
      </Modal>

      {/* Steps 2, 3, 4: Detection Studio & Player Modal */}
      <ProcessModal
        video={selectedProcessVideo}
        isOpen={Boolean(selectedProcessVideo)}
        onClose={() => {
          setSelectedProcessVideo(null);
          fetchVideos();
        }}
        onJobStarted={(job: JobResponse) => {
          setNotification(`Pothole detection started for ${job.video_id}!`);
        }}
      />

      {/* View Stats: Comprehensive Video Statistics & Audit Modal */}
      <VideoStatsModal
        videoId={selectedStatsVideoId}
        isOpen={Boolean(selectedStatsVideoId)}
        onClose={() => setSelectedStatsVideoId(null)}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(videoToDelete)}
        onClose={() => setVideoToDelete(null)}
        title="Confirm Video Deletion"
        subtitle={`Remove video ${videoToDelete?.video_id}`}
        maxWidth="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setVideoToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-300 leading-relaxed">
          Are you sure you want to delete video <strong className="text-white font-mono">{videoToDelete?.video_id}</strong>? This action will permanently remove the source and annotated video files.
        </p>
      </Modal>
    </div>
  );
};
