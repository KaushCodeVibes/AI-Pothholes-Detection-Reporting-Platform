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

  const lat = typeof observation.vehicle_observation_latitude === 'number'
    ? observation.vehicle_observation_latitude
    : (typeof observation.vehicle_observation?.latitude === 'number' ? observation.vehicle_observation.latitude : null);
  const lon = typeof observation.vehicle_observation_longitude === 'number'
    ? observation.vehicle_observation_longitude
    : (typeof observation.vehicle_observation?.longitude === 'number' ? observation.vehicle_observation.longitude : null);
  const hasGps = lat !== null && lon !== null && !isNaN(lat) && !isNaN(lon);

  return (
    <div className="absolute right-4 top-4 bottom-4 w-96 bg-[#0f0e1d]/95 backdrop-blur-2xl border border-purple-500/30 rounded-2xl shadow-[0_15px_40px_rgba(0,0,0,0.85),0_0_25px_rgba(168,85,247,0.2)] z-30 flex flex-col overflow-hidden animate-in fade-in slide-in-from-right duration-250 text-slate-100">
      {/* Header */}
      <div className="px-6 py-4.5 border-b border-purple-500/15 flex items-center justify-between bg-purple-950/25">
        <div>
          <span className="text-[10px] font-bold text-purple-300/80 uppercase tracking-widest font-mono">
            Defect Inspection Dossier
          </span>
          <h3 className="font-bold text-white text-sm font-mono mt-0.5">{observation.observation_id}</h3>
        </div>
        <button
          onClick={onClose}
          className="text-purple-300/60 hover:text-white rounded-lg p-1.5 transition-colors hover:bg-purple-900/30 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 p-5 overflow-y-auto space-y-4 text-xs">
        {/* Mandatory Location Disclaimer */}
        <div className="bg-purple-950/30 border border-purple-500/25 rounded-xl p-3.5 text-purple-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">Vehicle GPS Observation Location</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-purple-300/80">
                This coordinate marks the vehicle sensor fix during recording, not the surveyed ground-truth defect center.
              </p>
            </div>
          </div>
        </div>

        {/* Technical Attributes */}
        <div className="space-y-2.5 bg-[#141224] rounded-xl p-4 border border-purple-500/20">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-medium">Source Video</span>
            <span className="font-mono font-semibold text-purple-200">{observation.video_id}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-medium">Track ID</span>
            <span className="font-mono text-purple-300">Track #{observation.track_id}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-medium">Tracked Frames</span>
            <span className="font-mono font-semibold text-white">{observation.detection_count} detections</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-medium">Max Detection Confidence</span>
            <span className="font-bold text-purple-300 font-mono">
              {(observation.max_confidence * 100).toFixed(1)}%
            </span>
          </div>
        </div>

        {/* GPS Observation Data */}
        <div className="space-y-2">
          <h4 className="font-semibold text-purple-200 flex items-center gap-2 text-xs uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5 text-purple-400" />
            Vehicle GPS Telemetry
          </h4>
          {hasGps ? (
            <div className="bg-[#141224] border border-purple-500/20 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Latitude</span>
                <span className="font-mono font-semibold text-white">
                  {observation.vehicle_observation_latitude?.toFixed(6)}° N
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Longitude</span>
                <span className="font-mono font-semibold text-white">
                  {observation.vehicle_observation_longitude?.toFixed(6)}° E
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Provisional Uncertainty</span>
                <Badge variant="purple" size="sm">
                  ±{observation.provisional_confidence_radius_m || 5.0}m radius
                </Badge>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-200 text-xs">
              <span className="font-semibold">Insufficient GPS:</span> This observation has no synchronized telemetry fix. Displayed in unmatchable catalogue.
            </div>
          )}
        </div>

        {/* Date Recorded */}
        <div className="text-[11px] text-slate-400 font-mono">
          Created: {new Date(observation.created_at).toLocaleString()}
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-4 border-t border-purple-500/15 bg-purple-950/20 flex items-center gap-2">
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
