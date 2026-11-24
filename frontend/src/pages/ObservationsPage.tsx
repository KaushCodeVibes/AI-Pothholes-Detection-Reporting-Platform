import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { observationsApi } from '@/api/observations';
import { videosApi } from '@/api/videos';
import type { ObservationSummary, VideoSummary } from '@/api/types';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { SeverityBadge } from '@/components/common/Badge';
import { Table, type Column } from '@/components/common/Table';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { 
  Eye, 
  MapPin, 
  Crosshair, 
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const ObservationsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialVideoId = searchParams.get('video_id') || '';

  const [observations, setObservations] = useState<ObservationSummary[]>([]);
  const [videos, setVideos] = useState<VideoSummary[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedVideo, setSelectedVideo] = useState<string>(initialVideoId);
  const [minConfidence, setMinConfidence] = useState<number>(0.25);
  const [gpsFilter, setGpsFilter] = useState<'all' | 'with_gps' | 'no_gps'>('all');

  // Modal / Detail state
  const [selectedObs, setSelectedObs] = useState<ObservationSummary | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [draftSuccess, setDraftSuccess] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [obsData, vidsData] = await Promise.all([
        observationsApi.list({
          video_id: selectedVideo || undefined,
          min_confidence: minConfidence,
        }),
        videosApi.list(),
      ]);
      setObservations(obsData);
      setVideos(vidsData);
    } catch (err) {
      console.error('Failed to fetch observations:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedVideo, minConfidence]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filter observations client-side for GPS
  const filteredObservations = observations.filter((obs) => {
    const hasGps = obs.vehicle_observation_latitude !== null && obs.vehicle_observation_latitude !== undefined;
    if (gpsFilter === 'with_gps' && !hasGps) return false;
    if (gpsFilter === 'no_gps' && hasGps) return false;
    return true;
  });

  const handleDraftComplaint = async (obs: ObservationSummary) => {
    setDrafting(true);
    setDraftSuccess(null);
    try {
      const hasGps = obs.vehicle_observation_latitude !== null && obs.vehicle_observation_latitude !== undefined;
      const coordsText = hasGps
        ? `${obs.vehicle_observation_latitude?.toFixed(6)}, ${obs.vehicle_observation_longitude?.toFixed(6)}`
        : 'GPS Unsynchronized';

      const result = await observationsApi.createComplaint(obs.observation_id, {
        title: `Pothole on survey path - Track #${obs.track_id}`,
        description: `Automated pothole detection from survey video ${obs.video_id}. Confidence: ${(obs.max_confidence * 100).toFixed(1)}%. Vehicle GPS: ${coordsText}.`,
        severity: obs.max_confidence >= 0.85 ? 'HIGH' : 'MEDIUM',
      });
      setDraftSuccess(`Grievance drafted successfully (ID: ${result.complaint_id.substring(0, 8)}...). Pending human review.`);
      setTimeout(() => setDraftSuccess(null), 6000);
    } catch (err: any) {
      alert(`Failed to draft grievance: ${err?.message || 'Error occurred'}`);
    } finally {
      setDrafting(false);
    }
  };

  const columns: Column<ObservationSummary>[] = [
    {
      header: 'Obs ID & Track',
      render: (obs: ObservationSummary) => (
        <div>
          <span className="font-mono text-xs font-semibold text-purple-200 block">
            {obs.observation_id.substring(0, 8)}...
          </span>
          <span className="text-[11px] text-slate-400 font-mono mt-0.5 block">
            Track #{obs.track_id ?? 'N/A'} • <strong className="text-white">{obs.detection_count}</strong> frames
          </span>
        </div>
      ),
    },
    {
      header: 'Vehicle Observation Location',
      render: (obs: ObservationSummary) => {
        const hasGps = obs.vehicle_observation_latitude !== null && obs.vehicle_observation_latitude !== undefined;
        return (
          <div className="text-xs">
            {hasGps ? (
              <div className="flex items-center gap-1.5 text-purple-200">
                <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span className="font-mono text-[11px]">
                  {obs.vehicle_observation_latitude?.toFixed(5)}, {obs.vehicle_observation_longitude?.toFixed(5)}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  (±{obs.provisional_confidence_radius_m?.toFixed(1) || '15.0'}m)
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-amber-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[11px] font-medium">GPS Missing / Unsynchronized</span>
              </div>
            )}
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Dashcam survey vehicle sensor fix
            </span>
          </div>
        );
      },
    },
    {
      header: 'Confidence & Severity',
      render: (obs: ObservationSummary) => (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white font-mono">
              {(obs.max_confidence * 100).toFixed(1)}%
            </span>
            <SeverityBadge severity={obs.max_confidence >= 0.85 ? 'HIGH' : 'MEDIUM'} />
          </div>
          <div className="w-24 bg-[#18162b] rounded-full h-1.5 overflow-hidden border border-purple-500/20">
            <div 
              className="bg-gradient-to-r from-purple-600 to-indigo-500 h-full rounded-full shadow-[0_0_6px_rgba(168,85,247,0.5)]" 
              style={{ width: `${Math.round(obs.max_confidence * 100)}%` }} 
            />
          </div>
        </div>
      ),
    },
    {
      header: 'Source Video',
      render: (obs: ObservationSummary) => (
        <span className="font-mono text-xs text-slate-300">
          {obs.video_id ? `${obs.video_id}` : 'N/A'}
        </span>
      ),
    },
    {
      header: 'Actions',
      render: (obs: ObservationSummary) => (
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setSelectedObs(obs)}
          >
            Inspect
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => handleDraftComplaint(obs)}
            disabled={drafting}
            className="text-purple-300 hover:text-white"
          >
            Draft Grievance
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto pb-12">
      {/* Governance & Location Disclaimer */}
      <div className="glass-panel rounded-2xl p-4.5 flex items-start gap-3.5 border border-purple-500/25 bg-gradient-to-r from-purple-950/25 to-[#0e0d1c] shadow-lg">
        <Crosshair className="w-5 h-5 text-purple-400 shrink-0 mt-0.5 animate-pulse" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <span className="font-bold text-white block mb-0.5">
            Strict Location Governance & Measurement Protocol
          </span>
          Coordinates reflect the <strong className="text-purple-200">Vehicle GPS Observation Location</strong> recorded by the dashcam receiver at the moment of frame capture. They do not represent surveyed ground-truth defect coordinates. Ground verification by the municipal engineer is mandatory prior to work orders.
        </div>
      </div>

      {draftSuccess && (
        <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 px-4 py-3 rounded-xl text-xs flex items-center gap-2.5 shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{draftSuccess}</span>
          <Link to="/complaints" className="ml-auto font-semibold underline text-emerald-300 hover:text-white">
            View in Complaints →
          </Link>
        </div>
      )}

      {/* Filter Controls Card */}
      <Card>
        <div className="p-2 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 flex-1">
            {/* Video Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-purple-300/80 uppercase tracking-wider mb-1.5">
                Source Video
              </label>
              <select
                value={selectedVideo}
                onChange={(e) => setSelectedVideo(e.target.value)}
                className="w-full text-xs rounded-xl border border-purple-500/25 px-3 py-2 focus:border-purple-500 focus:outline-none bg-[#121021] text-white font-mono"
              >
                <option value="">All Videos ({videos.length})</option>
                {videos.map((v) => (
                  <option key={v.video_id} value={v.video_id}>
                    {v.file_name} ({v.video_id.substring(0, 8)}...)
                  </option>
                ))}
              </select>
            </div>

            {/* GPS Availability */}
            <div>
              <label className="block text-[11px] font-semibold text-purple-300/80 uppercase tracking-wider mb-1.5">
                GPS Telemetry
              </label>
              <select
                value={gpsFilter}
                onChange={(e) => setGpsFilter(e.target.value as any)}
                className="w-full text-xs rounded-xl border border-purple-500/25 px-3 py-2 focus:border-purple-500 focus:outline-none bg-[#121021] text-white"
              >
                <option value="all">All Telemetry</option>
                <option value="with_gps">With GPS Coordinates</option>
                <option value="no_gps">Missing / Unsynchronized</option>
              </select>
            </div>

            {/* Confidence Slider */}
            <div>
              <div className="flex justify-between text-[11px] font-semibold text-purple-300/80 uppercase tracking-wider mb-1.5">
                <span>Min Confidence</span>
                <span className="font-bold text-white font-mono">{Math.round(minConfidence * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.95"
                step="0.05"
                value={minConfidence}
                onChange={(e) => setMinConfidence(parseFloat(e.target.value))}
                className="w-full h-2 bg-[#18162b] rounded-lg appearance-none cursor-pointer accent-purple-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center pt-2 md:pt-0">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              disabled={loading}
            >
              Apply Filters
            </Button>
          </div>
        </div>
      </Card>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
          <div className="text-[11px] text-purple-300/70 font-semibold uppercase tracking-wider">Total Filtered</div>
          <div className="text-2xl font-bold text-white font-mono mt-1">{filteredObservations.length}</div>
        </div>
        <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
          <div className="text-[11px] text-emerald-400 font-semibold uppercase tracking-wider">GPS Georeferenced</div>
          <div className="text-2xl font-bold text-emerald-300 font-mono mt-1">
            {filteredObservations.filter(o => o.vehicle_observation_latitude !== null && o.vehicle_observation_latitude !== undefined).length}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
          <div className="text-[11px] text-amber-400 font-semibold uppercase tracking-wider">Missing / Unsynced GPS</div>
          <div className="text-2xl font-bold text-amber-300 font-mono mt-1">
            {filteredObservations.filter(o => o.vehicle_observation_latitude === null || o.vehicle_observation_latitude === undefined).length}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-4 border border-purple-500/20">
          <div className="text-[11px] text-purple-400 font-semibold uppercase tracking-wider">High Confidence (&gt;85%)</div>
          <div className="text-2xl font-bold text-purple-300 font-mono mt-1">
            {filteredObservations.filter(o => o.max_confidence >= 0.85).length}
          </div>
        </div>
      </div>

      {/* Observations Table */}
      <Card>
        {loading ? (
          <LoadingState message="Loading synthesized pothole tracks..." />
        ) : filteredObservations.length === 0 ? (
          <EmptyState
            icon={<Eye className="w-8 h-8 text-purple-400" />}
            title="No observations match current filters"
            description="Try lowering the confidence threshold or processing more video surveys."
          />
        ) : (
          <Table
            columns={columns}
            data={filteredObservations}
            keyExtractor={(obs) => obs.observation_id}
            limit={10}
            total={filteredObservations.length}
          />
        )}
      </Card>

      {/* Observation Detail Modal */}
      {selectedObs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0f0e1c] rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8),0_0_30px_rgba(168,85,247,0.25)] max-w-lg w-full overflow-hidden border border-purple-500/30 text-slate-100">
            <div className="px-6 py-4.5 border-b border-purple-500/15 bg-purple-950/25 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Crosshair className="w-4 h-4 text-purple-400 animate-pulse" />
                <h3 className="text-sm font-bold text-white tracking-tight">Observation Telemetry</h3>
              </div>
              <button 
                onClick={() => setSelectedObs(null)}
                className="text-purple-300/60 hover:text-white text-xl leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3.5 bg-[#141224] p-3.5 rounded-xl border border-purple-500/20">
                <div>
                  <span className="text-slate-400 block mb-1 font-mono text-[11px]">Observation ID</span>
                  <span className="font-mono font-semibold text-purple-200 break-all">{selectedObs.observation_id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1 font-mono text-[11px]">Peak Confidence</span>
                  <span className="font-mono font-bold text-white">
                    {(selectedObs.max_confidence * 100).toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1 font-mono text-[11px]">Track ID</span>
                  <span className="font-mono text-purple-300">#{selectedObs.track_id ?? 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1 font-mono text-[11px]">Detections in Track</span>
                  <span className="font-mono text-white">{selectedObs.detection_count} frames</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1 font-mono text-[11px]">Video ID</span>
                  <span className="font-mono text-slate-300 break-all">{selectedObs.video_id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1 font-mono text-[11px]">Severity</span>
                  <SeverityBadge severity={selectedObs.max_confidence >= 0.85 ? 'HIGH' : 'MEDIUM'} />
                </div>
              </div>

              {/* Location telemetry box */}
              <div className="bg-purple-950/30 border border-purple-500/25 p-4 rounded-xl">
                <span className="text-white font-semibold block mb-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-purple-400" />
                  Vehicle GPS Observation Location
                </span>
                {selectedObs.vehicle_observation_latitude !== null && selectedObs.vehicle_observation_latitude !== undefined ? (
                  <div className="space-y-1.5 text-slate-300 font-mono">
                    <div>
                      Latitude: <strong className="text-white">{selectedObs.vehicle_observation_latitude.toFixed(6)}</strong>
                    </div>
                    <div>
                      Longitude: <strong className="text-white">{selectedObs.vehicle_observation_longitude?.toFixed(6)}</strong>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Uncertainty radius: ±{selectedObs.provisional_confidence_radius_m || 15.0} meters
                    </div>
                  </div>
                ) : (
                  <div className="text-amber-400 flex items-center gap-2 font-mono">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>No synchronized GPS telemetry found for this frame.</span>
                  </div>
                )}
                <p className="text-[10px] text-slate-400 mt-2.5 border-t border-purple-500/20 pt-2">
                  * Warning: Measurement represents survey vehicle location, not verified defect coordinate.
                </p>
              </div>
            </div>

            <div className="px-6 py-4 bg-purple-950/20 border-t border-purple-500/15 flex justify-between items-center">
              <Button 
                variant="primary" 
                size="sm"
                onClick={() => {
                  handleDraftComplaint(selectedObs);
                  setSelectedObs(null);
                }}
              >
                Draft Municipal Grievance
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSelectedObs(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ObservationsPage;
