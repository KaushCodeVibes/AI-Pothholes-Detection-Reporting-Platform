import React, { useState } from 'react';
import { AlertCircle, X, ShieldAlert } from 'lucide-react';

export const DevelopmentNotice: React.FC = () => {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <div className="bg-[#151226]/90 border-b border-purple-500/25 px-4 py-2.5 text-xs text-purple-200 flex items-center justify-between backdrop-blur-md shadow-lg">
      <div className="flex items-center gap-2.5 overflow-hidden">
        <ShieldAlert className="w-4 h-4 text-purple-400 shrink-0 drop-shadow-[0_0_6px_rgba(168,85,247,0.5)]" />
        <span className="truncate">
          <strong className="font-semibold text-white">Engineering Prototype Notice:</strong>{' '}
          Local demonstration mode. Model Baseline YOLO26s is deployed & active (Conf 0.70, IoU 0.60). Municipal SMTP & live citizen alerts are isolated for safety.
        </span>
      </div>
      <button
        onClick={() => setIsVisible(false)}
        className="text-purple-300/70 hover:text-white rounded-md p-1 ml-2 shrink-0 transition-colors hover:bg-purple-900/30 cursor-pointer"
        title="Dismiss notice"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const LocationDisclaimerBanner: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`bg-purple-950/20 border border-purple-500/25 rounded-xl p-3.5 text-xs text-purple-200 flex items-start gap-3 backdrop-blur-md shadow-md ${className}`}
    >
      <AlertCircle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5 drop-shadow-[0_0_5px_rgba(168,85,247,0.4)]" />
      <div>
        <p className="font-semibold text-white">Mandatory Location Governance Disclaimer:</p>
        <p className="mt-0.5 text-purple-300/80 leading-relaxed">
          Coordinates represent the <strong className="text-purple-200">Vehicle GPS Observation Location</strong> captured by the dashcam receiver at the time of detection. They do <strong className="text-purple-200">NOT</strong> represent verified road-surface defect coordinates. Confidence radii are provisional vehicle uncertainty bounds.
        </p>
      </div>
    </div>
  );
};
