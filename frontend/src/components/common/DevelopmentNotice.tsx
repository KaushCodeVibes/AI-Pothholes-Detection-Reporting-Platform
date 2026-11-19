import React, { useState } from 'react';
import { AlertCircle, X, ShieldAlert } from 'lucide-react';

export const DevelopmentNotice: React.FC = () => {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs text-amber-900 flex items-center justify-between shadow-2xs">
      <div className="flex items-center gap-2 overflow-hidden">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
        <span className="truncate">
          <strong className="font-semibold text-amber-950">Engineering Prototype Notice:</strong>{' '}
          Local demonstration mode. Backend authentication & active government SMTP servers are disabled for development safety. Phase 2 YOLO26s training is ongoing on college GPU.
        </span>
      </div>
      <button
        onClick={() => setIsVisible(false)}
        className="text-amber-700 hover:text-amber-900 rounded-sm p-0.5 ml-2 shrink-0 transition-colors"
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
      className={`bg-blue-50/80 border border-blue-200 rounded-lg p-3 text-xs text-blue-950 flex items-start gap-2.5 ${className}`}
    >
      <AlertCircle className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold text-blue-900">Mandatory Location Governance Disclaimer:</p>
        <p className="mt-0.5 text-blue-800 leading-relaxed">
          Coordinates represent the <strong>Vehicle GPS Observation Location</strong> captured by the dashcam receiver at the time of detection. They do <strong>NOT</strong> represent verified road-surface defect coordinates. Confidence radii are provisional vehicle uncertainty bounds.
        </p>
      </div>
    </div>
  );
};
