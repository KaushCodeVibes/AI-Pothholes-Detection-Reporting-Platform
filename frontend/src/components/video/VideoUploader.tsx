import React, { useState, useRef } from 'react';
import { UploadCloud, CheckCircle2, AlertTriangle, FileVideo, X } from 'lucide-react';
import { Button } from '../common/Button';
import { videosApi } from '../../api/videos';
import type { VideoDetail } from '../../api/types';

interface VideoUploaderProps {
  onUploadSuccess: (video: VideoDetail) => void;
  onCancel?: () => void;
}

export const VideoUploader: React.FC<VideoUploaderProps> = ({ onUploadSuccess, onCancel }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customVideoId, setCustomVideoId] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    // Basic validation
    const validExtensions = ['mp4', 'avi', 'mov', 'mkv'];
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (!ext || !validExtensions.includes(ext)) {
      setErrorMessage(`Invalid video container: .${ext}. Supported formats: MP4, AVI, MOV, MKV.`);
      return;
    }

    if (file.size > 500 * 1024 * 1024) {
      setErrorMessage('File size exceeds the 500 MB limit permitted by backend upload policies.');
      return;
    }

    setErrorMessage(null);
    setSelectedFile(file);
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
    <div className="space-y-4">
      {/* Drop Zone */}
      {!selectedFile ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
            isDragOver
              ? 'border-blue-500 bg-blue-50/50'
              : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp4,.avi,.mov,.mkv"
            className="hidden"
            onChange={(e) => e.target.files && handleFileSelect(e.target.files[0])}
          />
          <div className="mx-auto w-12 h-12 bg-white rounded-full flex items-center justify-center border border-slate-200 text-blue-600 shadow-2xs mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-800">
            Click to upload dashcam video or drag & drop
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Standard MP4, AVI, MOV, or MKV containers up to 500 MB
          </p>
          <p className="text-[11px] text-slate-400 mt-2">
            Videos are verified for container headers before storage
          </p>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 border border-blue-100 text-blue-700 rounded-lg">
                <FileVideo className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 truncate max-w-xs">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-slate-500">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • {selectedFile.type || 'video/mp4'}
                </p>
              </div>
            </div>
            {!isUploading && (
              <button
                onClick={() => {
                  setSelectedFile(null);
                  setUploadProgress(0);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Optional Video ID Override */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Custom Video Identifier (Optional)
            </label>
            <input
              type="text"
              disabled={isUploading}
              value={customVideoId}
              onChange={(e) => setCustomVideoId(e.target.value)}
              placeholder="e.g. vid_fc_road_pass1"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Upload Progress Bar */}
          {isUploading && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-blue-700">Streaming to storage...</span>
                <span className="font-mono text-slate-700">{uploadProgress}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                <div
                  className="bg-blue-600 h-2 transition-all duration-200 ease-out"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-2 pt-2">
        {onCancel && (
          <Button variant="outline" size="sm" onClick={onCancel} disabled={isUploading}>
            Cancel
          </Button>
        )}
        <Button
          variant="primary"
          size="sm"
          disabled={!selectedFile || isUploading}
          isLoading={isUploading}
          onClick={handleUpload}
          icon={<CheckCircle2 className="w-4 h-4" />}
        >
          {isUploading ? 'Uploading Video...' : 'Upload Video to Storage'}
        </Button>
      </div>
    </div>
  );
};
