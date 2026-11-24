import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  FileVideo,
  X,
  Play,
  MapPin,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../common/Button';
import { videosApi } from '../../api/videos';
import { locationsApi } from '../../api/locations';
import type { VideoDetail, MonitoringLocation } from '../../api/types';

interface VideoUploaderProps {
  onUploadSuccess: (video: VideoDetail) => void;
  onCancel?: () => void;
}

export const VideoUploader: React.FC<VideoUploaderProps> = ({ onUploadSuccess, onCancel }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [customVideoId, setCustomVideoId] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');
  const [locations, setLocations] = useState<MonitoringLocation[]>([]);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load locations optionally in background
  useEffect(() => {
    locationsApi
      .listLocations(100, 0)
      .then((res) => {
        setLocations(res.items);
      })
      .catch(() => {});
  }, []);

  // Cleanup object URL on unmount or file change
  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  const handleFileSelect = (file: File) => {
    const validExtensions = ['mp4', 'avi', 'mov', 'mkv'];
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (!ext || !validExtensions.includes(ext)) {
      setErrorMessage(`Invalid video container: .${ext}. Supported formats: MP4, AVI, MOV, MKV.`);
      return;
    }

    if (file.size > 500 * 1024 * 1024) {
      setErrorMessage('File size exceeds 500 MB limit.');
      return;
    }

    setErrorMessage(null);
    setSelectedFile(file);

    // Create local preview URL
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }
    const url = URL.createObjectURL(file);
    setVideoPreviewUrl(url);

    if (!customVideoId) {
      setCustomVideoId(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(0);
    setErrorMessage(null);

    try {
      const result = await videosApi.uploadVideo(
        selectedFile,
        customVideoId.trim() || undefined,
        selectedLocationId.trim() || undefined,
        (progressEvent) => {
          if (progressEvent.total) {
            const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(pct);
          }
        }
      );
      onUploadSuccess(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed. Please verify FastAPI backend status.';
      setErrorMessage(msg);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {errorMessage && (
        <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Step 1: File Selection Dropzone */}
      {!selectedFile ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 ${
            isDragOver
              ? 'border-purple-500 bg-purple-950/30'
              : 'border-purple-500/25 hover:border-purple-500/50 bg-[#121021]/60 hover:bg-[#151226]/80'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp4,.avi,.mov,.mkv"
            className="hidden"
            onChange={(e) => e.target.files && handleFileSelect(e.target.files[0])}
          />
          <div className="mx-auto w-12 h-12 bg-purple-950/60 rounded-2xl flex items-center justify-center border border-purple-500/30 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.2)] mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-white">
            Click to upload road video or drag & drop
          </p>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            MP4, AVI, MOV, or MKV road survey files up to 500 MB
          </p>
          <p className="text-[11px] text-purple-300/60 mt-2">
            Model: Custom YOLO26s with optimal sensitivity for maximum pothole detection
          </p>
        </div>
      ) : (
        <div className="border border-purple-500/25 rounded-2xl p-4 bg-[#121021] space-y-4 shadow-xl">
          {/* File Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-950/50 border border-purple-500/30 text-purple-300 rounded-xl">
                <FileVideo className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white truncate max-w-sm font-mono">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • {selectedFile.type || 'video/mp4'}
                </p>
              </div>
            </div>
            {!isUploading && (
              <button
                onClick={() => {
                  setSelectedFile(null);
                  if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
                  setVideoPreviewUrl(null);
                  setUploadProgress(0);
                }}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-purple-900/30 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Local Video Preview Player */}
          {videoPreviewUrl && (
            <div className="rounded-xl overflow-hidden border border-purple-500/20 bg-black aspect-video max-h-56 mx-auto flex items-center justify-center">
              <video
                src={videoPreviewUrl}
                controls
                className="w-full h-full object-contain"
              />
            </div>
          )}

          {/* Optional Sector Location */}
          {locations.length > 0 && (
            <div>
              <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-purple-400" />
                Monitoring Location Sector (Optional)
              </label>
              <select
                disabled={isUploading}
                value={selectedLocationId}
                onChange={(e) => setSelectedLocationId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0d0c18] border border-purple-500/25 text-white font-sans focus:outline-none focus:border-purple-400"
              >
                <option value="">Standalone Video Detection (No Sector Assigned)</option>
                {locations.map((loc) => (
                  <option key={loc.location_id} value={loc.location_id}>
                    {loc.name} ({loc.location_id})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Upload Progress Bar */}
          {isUploading && (
            <div className="space-y-1.5">
              <div className="w-full bg-[#141224] rounded-full h-2 overflow-hidden border border-purple-500/20">
                <div
                  className="bg-gradient-to-r from-purple-600 via-indigo-500 to-emerald-400 h-2 rounded-full transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-purple-300 font-mono">
                <span>Uploading video to storage...</span>
                <span>{uploadProgress}%</span>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-purple-500/15">
            {onCancel && (
              <Button variant="outline" size="sm" onClick={onCancel} disabled={isUploading}>
                Cancel
              </Button>
            )}
            <Button
              variant="primary"
              size="md"
              onClick={handleUpload}
              disabled={isUploading}
              icon={isUploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              className="shadow-[0_0_20px_rgba(168,85,247,0.4)]"
            >
              {isUploading ? 'Uploading Video...' : 'Upload & Proceed to Detection'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
