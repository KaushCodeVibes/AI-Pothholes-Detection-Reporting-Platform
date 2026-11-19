import React, { useEffect, useState } from 'react';
import { UploadCloud, Play, Trash2, CheckCircle2, Film } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Button } from '../components/common/Button';
import { Table, type Column } from '../components/common/Table';
import { Modal } from '../components/common/Modal';
import { VideoUploader } from '../components/video/VideoUploader';
import { ProcessModal } from '../components/video/ProcessModal';
import { videosApi } from '../api/videos';
import type { VideoSummary, JobResponse } from '../api/types';

export const VideosPage: React.FC = () => {
  const [videos, setVideos] = useState<VideoSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [limit] = useState(25);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedProcessVideo, setSelectedProcessVideo] = useState<VideoSummary | null>(null);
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
      setNotification(`Video ${videoToDelete.video_id} and storage files successfully removed.`);
      setVideoToDelete(null);
      fetchVideos();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete video.';
      alert(msg);
    }
  };

  const columns: Column<VideoSummary>[] = [
    {
      header: 'Video ID',
      accessor: 'video_id',
      render: (v) => (
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="font-mono font-semibold text-slate-900">{v.video_id}</span>
        </div>
      ),
    },
    {
      header: 'File Name',
      accessor: 'file_name',
      render: (v) => <span className="text-slate-600 truncate max-w-xs">{v.file_name}</span>,
    },
    {
      header: 'Resolution',
      render: (v) => <span className="font-mono text-slate-700">{v.width} × {v.height}</span>,
    },
    {
      header: 'Duration',
      render: (v) => <span className="font-mono">{v.duration_sec.toFixed(1)}s</span>,
    },
    {
      header: 'Frames / FPS',
      render: (v) => (
        <span className="text-slate-600">
          {v.total_frames} frames <span className="text-slate-400">({v.fps.toFixed(1)} fps)</span>
        </span>
      ),
    },
    {
      header: 'Size',
      render: (v) => (
        <span className="text-slate-600">
          {(v.file_size_bytes / (1024 * 1024)).toFixed(2)} MB
        </span>
      ),
    },
    {
      header: 'Uploaded',
      render: (v) => (
        <span className="text-xs text-slate-500">{new Date(v.created_at).toLocaleDateString()}</span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (v) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setSelectedProcessVideo(v)}
            icon={<Play className="w-3.5 h-3.5" />}
          >
            Process
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setVideoToDelete(v)}
            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
            icon={<Trash2 className="w-3.5 h-3.5" />}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <Header
        title="Video Management"
        subtitle="Upload dashcam video files and trigger asynchronous detection workflows"
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsUploadOpen(true)}
            icon={<UploadCloud className="w-4 h-4" />}
          >
            Upload Dashcam Video
          </Button>
        }
      />

      <div className="p-6 space-y-4">
        {notification && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{notification}</span>
            </div>
            <button onClick={() => setNotification(null)} className="text-emerald-700 font-bold">
              ×
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs">
            {error}
          </div>
        )}

        <Table
          columns={columns}
          data={videos}
          keyExtractor={(v) => v.video_id}
          isLoading={isLoading}
          emptyText="No dashcam videos uploaded yet. Use the upload button above to add a video."
          total={total}
          limit={limit}
          offset={offset}
          onPageChange={setOffset}
        />
      </div>

      {/* Upload Modal */}
      <Modal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        title="Upload Dashcam Video"
        subtitle="Transfer road recording to object storage"
        maxWidth="lg"
      >
        <VideoUploader
          onUploadSuccess={(newVid) => {
            setIsUploadOpen(false);
            setNotification(`Video ${newVid.video_id} uploaded successfully!`);
            fetchVideos();
          }}
          onCancel={() => setIsUploadOpen(false)}
        />
      </Modal>

      {/* Process Video Modal */}
      <ProcessModal
        video={selectedProcessVideo}
        isOpen={Boolean(selectedProcessVideo)}
        onClose={() => setSelectedProcessVideo(null)}
        onJobStarted={(job: JobResponse) => {
          setNotification(`Background job ${job.job_id} successfully queued for video ${job.video_id}!`);
        }}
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
        <p className="text-xs text-slate-600">
          Are you sure you want to delete video <strong>{videoToDelete?.video_id}</strong>? This action will permanently purge the video file from object storage and cascade delete all associated frames, detections, and tracks.
        </p>
      </Modal>
    </div>
  );
};

