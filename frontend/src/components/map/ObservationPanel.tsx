import React from 'react';
import { X, AlertCircle, FilePlus2, Compass } from 'lucide-react';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import type { ObservationSummary } from '../../api/types';

interface ObservationPanelProps {
  observation: ObservationSummary | null;
  onClose: () => void;
  onCreateComplaint: (obs: ObservationSummary) => void;
}

export const ObservationPanel: React.FC<ObservationPanelProps> = ({
  observation,
  onClose,
  onCreateComplaint,
}) => {
  if (!observation) return null;

  const hasGps =
    observation.vehicle_observation_latitude !== null &&
    observation.vehicle_observation_longitude !== null;

  return (
    <div className="absolute right-4 top-4 bottom-4 w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-20 flex flex-col overflow-hidden animate-in fade-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
        <div>
          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
            Defect Inspection
          </span>
          <h3 className="font-bold text-slate-900 text-sm">{observation.observation_id}</h3>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 rounded-lg p-1 transition-colors hover:bg-slate-200"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 p-5 overflow-y-auto space-y-4 text-xs">
        {/* Mandatory Location Disclaimer */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-900">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-950">Vehicle GPS Observation Location</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800">
                This coordinate marks the vehicle sensor fix during recording, not the surveyed ground-truth defect center.
              </p>
            </div>
          </div>
        </div>

        {/* Technical Attributes */}
        <div className="space-y-2.5 bg-slate-50 rounded-lg p-3.5 border border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Source Video</span>
            <span className="font-mono font-semibold text-slate-800">{observation.video_id}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Track ID</span>
            <span className="font-mono text-slate-700">Track #{observation.track_id}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Tracked Frames</span>
            <span className="font-semibold text-slate-800">{observation.detection_count} detections</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Max Detection Confidence</span>
            <span className="font-semibold text-emerald-700">
              {(observation.max_confidence * 100).toFixed(1)}%
            </span>
          </div>
        </div>

        {/* GPS Observation Data */}
        <div className="space-y-2">
          <h4 className="font-semibold text-slate-800 flex items-center gap-1.5 text-xs">
            <Compass className="w-3.5 h-3.5 text-blue-600" />
            Vehicle GPS Telemetry
          </h4>
          {hasGps ? (
            <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Latitude</span>
                <span className="font-mono font-semibold text-slate-800">
                  {observation.vehicle_observation_latitude?.toFixed(6)}° N
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Longitude</span>
                <span className="font-mono font-semibold text-slate-800">
                  {observation.vehicle_observation_longitude?.toFixed(6)}° E
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Provisional Uncertainty</span>
                <Badge variant="info" size="sm">
                  ±{observation.provisional_confidence_radius_m || 5.0}m radius
                </Badge>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs">
              <span className="font-semibold">Insufficient GPS:</span> This observation has no synchronized telemetry fix. Displayed in unmatchable catalogue.
            </div>
          )}
        </div>

        {/* Date Recorded */}
        <div className="text-[11px] text-slate-400">
          Created: {new Date(observation.created_at).toLocaleString()}
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          className="w-full"
          icon={<FilePlus2 className="w-4 h-4" />}
          onClick={() => onCreateComplaint(observation)}
        >
          Draft Municipal Grievance
        </Button>
      </div>
    </div>
  );
};

