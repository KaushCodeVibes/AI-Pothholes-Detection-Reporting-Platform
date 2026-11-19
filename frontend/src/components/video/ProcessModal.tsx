import React, { useState } from 'react';
import { Cpu, AlertCircle, Play, Info } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { videosApi } from '../../api/videos';
import type { VideoSummary, JobResponse } from '../../api/types';

interface ProcessModalProps {
  video: VideoSummary | null;
  isOpen: boolean;
  onClose: () => void;
  onJobStarted: (job: JobResponse) => void;
}

export const ProcessModal: React.FC<ProcessModalProps> = ({
  video,
  isOpen,
  onClose,
  onJobStarted,
}) => {
  const [samplingInterval, setSamplingInterval] = useState<number>(1.0);
  const [useMock, setUseMock] = useState<boolean>(true);
  const [gpsTrackPath, setGpsTrackPath] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!video) return null;

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const job = await videosApi.processVideo(video.video_id, {
        sampling_interval_sec: samplingInterval,
        use_mock: useMock,
        gps_track_path: gpsTrackPath.trim() || undefined,
      });
      onJobStarted(job);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to queue processing job.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Queue Video Processing Pipeline"
      subtitle={`Configure extraction & detection for ${video.video_id}`}
      maxWidth="lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            isLoading={isSubmitting}
            icon={<Play className="w-4 h-4" />}
          >
            Start Background Worker
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Sampling Interval */}
        <div>
          <label className="block font-semibold text-slate-800 mb-1">
            Frame Sampling Interval (Seconds)
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[0.5, 1.0, 2.0].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSamplingInterval(sec)}
                className={`py-2 px-3 rounded-lg border text-xs font-medium transition-all ${
                  samplingInterval === sec
                    ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {sec}s interval
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Default 1.0s extracts 1 frame per second of recorded video.
          </p>
        </div>

        {/* Inference Execution Mode */}
        <div>
          <label className="block font-semibold text-slate-800 mb-1">
            Inference Execution Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setUseMock(true)}
              className={`p-3 rounded-lg border text-left transition-all ${
                useMock
                  ? 'border-blue-600 bg-blue-50/70 text-blue-950 ring-1 ring-blue-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="font-semibold text-xs flex items-center gap-1.5 text-blue-900">
                <Cpu className="w-3.5 h-3.5" />
                Mock Simulation Mode
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                Deterministic mock detections. Exercises ByteTracker, deduplication, and DB persistence.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setUseMock(false)}
              className={`p-3 rounded-lg border text-left transition-all ${
                !useMock
                  ? 'border-purple-600 bg-purple-50/70 text-purple-950 ring-1 ring-purple-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="font-semibold text-xs flex items-center gap-1.5 text-purple-900">
                <AlertCircle className="w-3.5 h-3.5" />
                Real YOLO26s Weights
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                Requires trained best.pt from Phase 2. Halts in WAITING_FOR_MODEL if absent.
              </p>
            </button>
          </div>
        </div>

        {/* Transparent Notice on Weights */}
        {!useMock && (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-purple-900 flex items-start gap-2">
            <Info className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-purple-950 text-xs">Phase 2 Governance Policy:</p>
              <p className="text-[11px] text-purple-800 mt-0.5 leading-relaxed">
                If custom-trained weights (`best.pt`) are not found, the pipeline will safely pause in a <strong>WAITING_FOR_MODEL</strong> state at stage 4 (50% progress). Zero fake detections will be generated.
              </p>
            </div>
          </div>
        )}

        {/* Optional GPS Track Path */}
        <div>
          <label className="block font-semibold text-slate-800 mb-1">
            GPS Track File Path (Optional GPX or CSV)
          </label>
          <input
            type="text"
            value={gpsTrackPath}
            onChange={(e) => setGpsTrackPath(e.target.value)}
            placeholder="e.g. data/telemetry/fc_road_run.gpx"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            If omitted, frames will be recorded with status <code className="text-slate-600">NO_GPS_DATA</code>.
          </p>
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs">
            {errorMessage}
          </div>
        )}
      </div>
    </Modal>
  );
};
