import React, { useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  MapPin,
  Layers,
  PlusCircle,
} from 'lucide-react';
import type { ObservationSummary, MonitoringLocation } from '../../api/types';
import { ObservationPanel } from './ObservationPanel';
import { LocationDetailPanel } from './LocationDetailPanel';
import { Button } from '../common/Button';

// High-tech neon map marker icon for Pothole Defect Observations
const createPotholeIcon = (confidence: number, isSelected: boolean) => {
  const color = confidence >= 0.85 ? '#f43f5e' : confidence >= 0.65 ? '#a855f7' : '#eab308';
  const size = isSelected ? 26 : 20;

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background-color: ${color};
        border: 2px solid #ffffff;
        border-radius: 50%;
        box-shadow: 0 0 15px ${color}, 0 2px 8px rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translate(-50%, -50%);
        ${isSelected ? 'outline: 3px solid #c084fc; outline-offset: 3px;' : ''}
      ">
        <div style="width: 6px; height: 6px; background-color: #ffffff; border-radius: 50%;"></div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

// High-tech marker pin icon for Predefined Monitoring Locations
const createLocationPinIcon = (status: 'GREEN' | 'ORANGE' | 'RED', isSelected: boolean) => {
  const color = status === 'RED' ? '#ef4444' : status === 'ORANGE' ? '#f59e0b' : '#10b981';
  const size = isSelected ? 34 : 28;

  return L.divIcon({
    className: 'custom-location-pin',
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background: radial-gradient(circle, ${color} 35%, #090813 90%);
        border: 2px solid ${color};
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 0 18px ${color}, 0 4px 12px rgba(0,0,0,0.85);
        display: flex;
        align-items: center;
        justify-content: center;
        ${isSelected ? 'outline: 3px solid #ffffff; outline-offset: 3px;' : ''}
      ">
        <div style="
          width: 8px;
          height: 8px;
          background-color: #ffffff;
          border-radius: 50%;
          transform: rotate(45deg);
        "></div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
  });
};

interface PotholeMapProps {
  observations: ObservationSummary[];
  locations?: MonitoringLocation[];
  onCreateComplaint: (obs: ObservationSummary) => void;
  onOpenAddLocationModal?: () => void;
  onLocationDeleted?: (locationId: string) => void;
}

// Helper to extract verified numeric GPS coordinates safely
const getValidCoordinates = (obs: ObservationSummary | null | undefined): [number, number] | null => {
  if (!obs) return null;
  const lat =
    typeof obs.vehicle_observation_latitude === 'number'
      ? obs.vehicle_observation_latitude
      : typeof obs.vehicle_observation?.latitude === 'number'
      ? obs.vehicle_observation.latitude
      : null;
  const lon =
    typeof obs.vehicle_observation_longitude === 'number'
      ? obs.vehicle_observation_longitude
      : typeof obs.vehicle_observation?.longitude === 'number'
      ? obs.vehicle_observation.longitude
      : null;

  if (lat !== null && lon !== null && !isNaN(lat) && !isNaN(lon)) {
    return [lat, lon];
  }
  return null;
};

// Helper to auto-fit map bounds when observations or locations change
const MapBoundsAdjuster: React.FC<{
  observations: ObservationSummary[];
  locations: MonitoringLocation[];
  showObservations: boolean;
  showLocations: boolean;
}> = ({ observations, locations, showObservations, showLocations }) => {
  const map = useMap();

  React.useEffect(() => {
    const coords: [number, number][] = [];

    if (showLocations) {
      locations.forEach((l) => {
        if (typeof l.latitude === 'number' && typeof l.longitude === 'number') {
          coords.push([l.latitude, l.longitude]);
        }
      });
    }

    if (showObservations) {
      observations.forEach((o) => {
        const c = getValidCoordinates(o);
        if (c) coords.push(c);
      });
    }

    if (coords.length > 0) {
      try {
        const bounds = L.latLngBounds(coords);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
      } catch {
        // Fallback gracefully without throwing
      }
    }
  }, [observations, locations, showObservations, showLocations, map]);

  return null;
};

export const PotholeMap: React.FC<PotholeMapProps> = ({
  observations,
  locations = [],
  onCreateComplaint,
  onOpenAddLocationModal,
  onLocationDeleted,
}) => {
  const [selectedObs, setSelectedObs] = useState<ObservationSummary | null>(null);
  const [selectedLoc, setSelectedLoc] = useState<MonitoringLocation | null>(null);

  // Layer Visibility Toggles
  const [showLocations, setShowLocations] = useState(true);
  const [showObservations, setShowObservations] = useState(true);

  // Filters
  const [minConfidence, setMinConfidence] = useState<number>(0.0);
  const [selectedVideo, setSelectedVideo] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [locationSearch, setLocationSearch] = useState<string>('');

  // Distinct video IDs for filtering
  const videoIds = useMemo(() => {
    const vSet = new Set<string>();
    observations.forEach((o) => {
      if (o.video_id) vSet.add(o.video_id);
    });
    return Array.from(vSet);
  }, [observations]);

  // Filtered observations
  const filteredObservations = useMemo(() => {
    if (!showObservations) return [];
    return observations.filter((o) => {
      const coords = getValidCoordinates(o);
      if (!coords) return false;
      if (selectedVideo !== 'ALL' && o.video_id !== selectedVideo) return false;
      if (o.max_confidence < minConfidence) return false;
      return true;
    });
  }, [observations, showObservations, selectedVideo, minConfidence]);

  // Filtered locations
  const filteredLocations = useMemo(() => {
    if (!showLocations) return [];
    return locations.filter((l) => {
      if (statusFilter !== 'ALL') {
        const tier = l.stats?.status || 'GREEN';
        if (tier !== statusFilter) return false;
      }
      if (locationSearch.trim()) {
        const query = locationSearch.toLowerCase();
        const matchName = l.name.toLowerCase().includes(query);
        const matchId = l.location_id.toLowerCase().includes(query);
        const matchOp = l.assigned_operator_name.toLowerCase().includes(query);
        if (!matchName && !matchId && !matchOp) return false;
      }
      return true;
    });
  }, [locations, showLocations, statusFilter, locationSearch]);

  const defaultCenter: [number, number] = [18.52043, 73.85674]; // Pune default coordinate

  const handleSelectObservation = (obs: ObservationSummary) => {
    setSelectedLoc(null);
    setSelectedObs(obs);
  };

  const handleSelectLocation = (loc: MonitoringLocation) => {
    setSelectedObs(null);
    setSelectedLoc(loc);
  };

  return (
    <div className="relative w-full h-[calc(100vh-140px)] rounded-2xl overflow-hidden border border-purple-500/25 bg-[#090813] shadow-2xl">
      {/* Top Filter & Layer Bar */}
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2.5 bg-[#0e0d1c]/90 backdrop-blur-xl px-4 py-2.5 rounded-2xl border border-purple-500/30 shadow-[0_10px_30px_rgba(0,0,0,0.8),0_0_20px_rgba(168,85,247,0.15)] text-xs text-white">
        <div className="flex flex-wrap items-center gap-2">
          {/* Layer toggles */}
          <div className="flex items-center gap-1.5 bg-[#141224] p-1 rounded-xl border border-purple-500/20">
            <button
              onClick={() => setShowLocations(!showLocations)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                showLocations
                  ? 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.4)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Locations ({locations.length})</span>
            </button>
            <button
              onClick={() => setShowObservations(!showObservations)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                showObservations
                  ? 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.4)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Defect Points ({observations.length})</span>
            </button>
          </div>

          {/* Location search input */}
          {showLocations && (
            <input
              type="text"
              placeholder="Search locations..."
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              className="bg-[#161426] border border-purple-500/25 rounded-xl px-3 py-1 text-purple-200 text-xs focus:outline-none focus:border-purple-500 w-36"
            />
          )}

          {/* Status filter for locations */}
          {showLocations && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#161426] border border-purple-500/25 rounded-xl px-2.5 py-1 text-purple-200 font-mono text-xs focus:outline-none focus:border-purple-500"
            >
              <option value="ALL">All Status Tiers</option>
              <option value="GREEN">Green (All Clear)</option>
              <option value="ORANGE">Orange (Pending)</option>
              <option value="RED">Red (Escalated)</option>
            </select>
          )}

          {/* Video selector for observations */}
          {showObservations && (
            <select
              value={selectedVideo}
              onChange={(e) => setSelectedVideo(e.target.value)}
              className="bg-[#161426] border border-purple-500/25 rounded-xl px-2.5 py-1 text-purple-200 font-mono text-xs focus:outline-none focus:border-purple-500"
            >
              <option value="ALL">All Videos ({observations.length})</option>
              {videoIds.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          )}

          {/* Confidence slider for observations */}
          {showObservations && (
            <div className="flex items-center gap-1.5 border-l border-purple-500/20 pl-2">
              <span className="text-slate-400 text-[11px]">Conf:</span>
              <input
                type="range"
                min="0"
                max="0.95"
                step="0.05"
                value={minConfidence}
                onChange={(e) => setMinConfidence(parseFloat(e.target.value))}
                className="w-16 accent-purple-500 cursor-pointer"
              />
              <span className="font-mono font-bold text-white text-[11px]">
                {Math.round(minConfidence * 100)}%
              </span>
            </div>
          )}
        </div>

        {/* Action button to add manual location */}
        {onOpenAddLocationModal && (
          <Button
            variant="primary"
            size="sm"
            onClick={onOpenAddLocationModal}
            icon={<PlusCircle className="w-3.5 h-3.5" />}
          >
            Add Location
          </Button>
        )}
      </div>

      {/* Empty State Banner if 0 Locations Configured */}
      {locations.length === 0 && (
        <div className="absolute top-18 left-4 right-4 z-20 bg-[#0e0d1c]/90 backdrop-blur-xl border border-purple-500/30 rounded-2xl p-3 px-4 shadow-xl flex items-center justify-between text-xs text-white">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-purple-400 shrink-0" />
            <span className="text-purple-200">
              No predefined monitoring locations configured yet. Add your municipal sectors to enable automated jurisdictional routing and SLA escalation.
            </span>
          </div>
          {onOpenAddLocationModal && (
            <button
              onClick={onOpenAddLocationModal}
              className="text-xs font-semibold text-purple-400 hover:text-purple-300 underline underline-offset-2 ml-4 shrink-0 cursor-pointer"
            >
              + Create First Sector
            </button>
          )}
        </div>
      )}

      {/* Floating Legend / Governance Badge */}
      <div className="absolute bottom-4 left-4 z-20 bg-[#0e0d1c]/90 text-white backdrop-blur-xl px-4 py-3 rounded-2xl text-[11px] shadow-2xl max-w-sm border border-purple-500/25 space-y-2">
        <div className="flex items-center justify-between pb-1.5 border-b border-purple-500/20 font-bold text-purple-200">
          <span>Map Intelligence Legend</span>
          <span className="text-[10px] font-mono text-purple-400">OSM Tiles</span>
        </div>
        <div className="space-y-1.5 text-[10px]">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500 border border-white shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            <span className="text-slate-300">Monitoring Sector: All Clear (0 pending)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-amber-500 border border-white shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
            <span className="text-slate-300">Monitoring Sector: Pending Grievance</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-rose-500 border border-white shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
            <span className="text-slate-300">Monitoring Sector: Escalated Grievance</span>
          </div>
          <div className="flex items-center gap-2 pt-1 border-t border-purple-500/10">
            <div className="w-2.5 h-2.5 rounded-full bg-purple-500 border border-white shadow-[0_0_8px_rgba(168,85,247,0.8)]" />
            <span className="text-slate-400">Pothole Defect Observation (Dashcam Fix)</span>
          </div>
        </div>
      </div>

      {/* Leaflet Map with Dark Tile Filter */}
      <div className="w-full h-full dark-leaflet-tiles">
        <MapContainer
          center={defaultCenter}
          zoom={13}
          scrollWheelZoom={true}
          className="w-full h-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapBoundsAdjuster
            observations={filteredObservations}
            locations={filteredLocations}
            showObservations={showObservations}
            showLocations={showLocations}
          />

          {/* 1. Predefined Monitoring Locations Layer */}
          {showLocations &&
            filteredLocations.map((loc) => {
              const statusTier = loc.stats?.status || 'GREEN';
              const isSelected = selectedLoc?.location_id === loc.location_id;

              return (
                <Marker
                  key={loc.location_id}
                  position={[loc.latitude, loc.longitude]}
                  icon={createLocationPinIcon(statusTier, isSelected)}
                  eventHandlers={{
                    click: () => handleSelectLocation(loc),
                  }}
                >
                  <Popup>
                    <div className="text-xs p-1 space-y-1 min-w-[170px]">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-white">{loc.name}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                            statusTier === 'RED'
                              ? 'bg-rose-500/20 text-rose-300'
                              : statusTier === 'ORANGE'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {statusTier}
                        </span>
                      </div>
                      <p className="font-mono text-purple-300 text-[10px]">{loc.location_id}</p>
                      <p className="text-slate-300 text-[11px]">Officer: {loc.assigned_operator_name}</p>
                      <p className="text-slate-400 text-[10px]">{loc.jurisdiction}</p>
                      <div className="pt-1 border-t border-purple-500/20 flex justify-between text-[10px] text-slate-300">
                        <span>Complaints: {loc.stats?.total_complaints ?? 0}</span>
                        <span className="text-purple-300 font-semibold cursor-pointer">Click to inspect &rarr;</span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

          {/* 2. Vehicle Defect Observations Layer */}
          {showObservations &&
            filteredObservations.map((obs) => {
              const coords = getValidCoordinates(obs);
              if (!coords) return null;
              const [lat, lon] = coords;
              const isSelected = selectedObs?.observation_id === obs.observation_id;
              const radiusM = obs.provisional_confidence_radius_m || 5.0;

              return (
                <React.Fragment key={obs.observation_id}>
                  {/* Provisional Confidence Radius */}
                  <Circle
                    center={[lat, lon]}
                    radius={radiusM}
                    pathOptions={{
                      color: isSelected ? '#c084fc' : '#a855f7',
                      fillColor: isSelected ? '#9333ea' : '#7c3aed',
                      fillOpacity: 0.18,
                      weight: 1.5,
                      dashArray: '4, 4',
                    }}
                  />

                  {/* Vehicle Observation Marker */}
                  <Marker
                    position={[lat, lon]}
                    icon={createPotholeIcon(obs.max_confidence, isSelected)}
                    eventHandlers={{
                      click: () => handleSelectObservation(obs),
                    }}
                  >
                    <Popup>
                      <div className="text-xs p-1 space-y-1">
                        <p className="font-bold text-white font-mono">{obs.observation_id}</p>
                        <p className="text-[11px] text-slate-300 font-mono">Video: {obs.video_id}</p>
                        <p className="text-[11px] font-bold text-purple-300 font-mono">
                          Confidence: {(obs.max_confidence * 100).toFixed(1)}%
                        </p>
                        <p className="text-[10px] text-amber-300 mt-1 italic">
                          Vehicle fix ±{radiusM}m
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                </React.Fragment>
              );
            })}
        </MapContainer>
      </div>

      {/* Selected Observation Detail Flyout */}
      <ObservationPanel
        observation={selectedObs}
        onClose={() => setSelectedObs(null)}
        onCreateComplaint={onCreateComplaint}
      />

      {/* Selected Monitoring Location Detail Flyout */}
      <LocationDetailPanel
        location={selectedLoc}
        onClose={() => setSelectedLoc(null)}
        onLocationDeleted={(deletedId) => {
          setSelectedLoc(null);
          onLocationDeleted?.(deletedId);
        }}
      />
    </div>
  );
};

export default PotholeMap;
