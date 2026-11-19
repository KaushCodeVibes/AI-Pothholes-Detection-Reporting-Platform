import React, { useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { AlertCircle, Filter } from 'lucide-react';
import type { ObservationSummary } from '../../api/types';
import { ObservationPanel } from './ObservationPanel';

// Fix Leaflet custom marker icon using SVG DivIcon for crisp enterprise look
const createPotholeIcon = (confidence: number, isSelected: boolean) => {
  const color = confidence >= 0.85 ? '#dc2626' : confidence >= 0.65 ? '#ea580c' : '#eab308';
  const size = isSelected ? 24 : 18;

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background-color: ${color};
        border: 2px solid #ffffff;
        border-radius: 50%;
        box-shadow: 0 2px 6px rgba(0,0,0,0.35);
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translate(-50%, -50%);
        ${isSelected ? 'outline: 3px solid #2563eb; outline-offset: 2px;' : ''}
      ">
        <div style="width: 6px; height: 6px; background-color: #ffffff; border-radius: 50%;"></div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

interface PotholeMapProps {
  observations: ObservationSummary[];
  onCreateComplaint: (obs: ObservationSummary) => void;
}

// Helper to auto-fit map bounds when observations change
const MapBoundsAdjuster: React.FC<{ observations: ObservationSummary[] }> = ({ observations }) => {
  const map = useMap();

  React.useEffect(() => {
    const validCoords = observations
      .filter((o) => o.vehicle_observation_latitude && o.vehicle_observation_longitude)
      .map((o) => [o.vehicle_observation_latitude!, o.vehicle_observation_longitude!] as [number, number]);

    if (validCoords.length > 0) {
      const bounds = L.latLngBounds(validCoords);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
  }, [observations, map]);

  return null;
};

export const PotholeMap: React.FC<PotholeMapProps> = ({ observations, onCreateComplaint }) => {
  const [selectedObs, setSelectedObs] = useState<ObservationSummary | null>(null);
  const [minConfidence, setMinConfidence] = useState<number>(0.0);
  const [selectedVideo, setSelectedVideo] = useState<string>('ALL');

  // Distinct video IDs for filtering
  const videoIds = useMemo(() => {
    const vSet = new Set<string>();
    observations.forEach((o) => {
      if (o.video_id) vSet.add(o.video_id);
    });
    return Array.from(vSet);
  }, [observations]);

  // Filter observations with valid GPS coordinates
  const filteredObservations = useMemo(() => {
    return observations.filter((o) => {
      const hasGps = o.vehicle_observation_latitude !== null && o.vehicle_observation_longitude !== null;
      if (!hasGps) return false;
      if (selectedVideo !== 'ALL' && o.video_id !== selectedVideo) return false;
      if (o.max_confidence < minConfidence) return false;
      return true;
    });
  }, [observations, selectedVideo, minConfidence]);

  const defaultCenter: [number, number] = [18.52043, 73.85674]; // Pune default coordinate

  return (
    <div className="relative w-full h-[calc(100vh-140px)] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-xs">
      {/* Top Filter Bar */}
      <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2 bg-white/95 backdrop-blur-xs px-3.5 py-2.5 rounded-xl border border-slate-200 shadow-md text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-slate-700 mr-2">
          <Filter className="w-3.5 h-3.5 text-blue-600" />
          <span>Filters:</span>
        </div>

        {/* Video selector */}
        <select
          value={selectedVideo}
          onChange={(e) => setSelectedVideo(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="ALL">All Videos ({observations.length})</option>
          {videoIds.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>

        {/* Confidence slider */}
        <div className="flex items-center gap-2 border-l border-slate-200 pl-3 ml-1">
          <span className="text-slate-500">Min Conf:</span>
          <input
            type="range"
            min="0"
            max="0.95"
            step="0.05"
            value={minConfidence}
            onChange={(e) => setMinConfidence(parseFloat(e.target.value))}
            className="w-20 accent-blue-600"
          />
          <span className="font-mono font-semibold text-slate-800 w-8">
            {Math.round(minConfidence * 100)}%
          </span>
        </div>

        <div className="border-l border-slate-200 pl-3 ml-1 text-slate-500">
          Showing <strong className="text-slate-900">{filteredObservations.length}</strong> GPS Fixes
        </div>
      </div>

      {/* Floating Location Governance Badge */}
      <div className="absolute bottom-4 left-4 z-20 bg-slate-900/90 text-white backdrop-blur-xs px-3.5 py-2 rounded-lg text-[11px] shadow-lg max-w-md border border-slate-700 flex items-start gap-2">
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-300">Vehicle GPS Observation Locations</span>
          <p className="text-[10px] text-slate-300 leading-tight mt-0.5">
            Markers show vehicle dashcam receiver coordinates at time of detection, not ground-truth defect centers.
          </p>
        </div>
      </div>

      {/* Leaflet Map */}
      <MapContainer
        center={defaultCenter}
        zoom={14}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapBoundsAdjuster observations={filteredObservations} />

        {filteredObservations.map((obs) => {
          const lat = obs.vehicle_observation_latitude!;
          const lon = obs.vehicle_observation_longitude!;
          const isSelected = selectedObs?.observation_id === obs.observation_id;
          const radiusM = obs.provisional_confidence_radius_m || 5.0;

          return (
            <React.Fragment key={obs.observation_id}>
              {/* Provisional Confidence Radius (Uncertainty circle) */}
              <Circle
                center={[lat, lon]}
                radius={radiusM}
                pathOptions={{
                  color: isSelected ? '#2563eb' : '#dc2626',
                  fillColor: isSelected ? '#3b82f6' : '#ef4444',
                  fillOpacity: 0.15,
                  weight: 1,
                  dashArray: '4, 4',
                }}
              />

              {/* Vehicle Observation Marker */}
              <Marker
                position={[lat, lon]}
                icon={createPotholeIcon(obs.max_confidence, isSelected)}
                eventHandlers={{
                  click: () => setSelectedObs(obs),
                }}
              >
                <Popup>
                  <div className="text-xs p-1">
                    <p className="font-bold text-slate-900">{obs.observation_id}</p>
                    <p className="text-[11px] text-slate-500">Video: {obs.video_id}</p>
                    <p className="text-[11px] font-semibold text-emerald-700">
                      Confidence: {(obs.max_confidence * 100).toFixed(1)}%
                    </p>
                    <p className="text-[10px] text-amber-700 mt-1 italic">
                      Vehicle fix ±{radiusM}m
                    </p>
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          );
        })}
      </MapContainer>

      {/* Selected Observation Detail Flyout */}
      <ObservationPanel
        observation={selectedObs}
        onClose={() => setSelectedObs(null)}
        onCreateComplaint={onCreateComplaint}
      />
    </div>
  );
};

