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
          <span className="font-mono text-xs font-semibold text-slate-800 block">
            {obs.observation_id.substring(0, 8)}...
          </span>
          <span className="text-[11px] text-slate-500 font-mono">
            Track #{obs.track_id ?? 'N/A'} • {obs.detection_count} detections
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
              <div className="flex items-center gap-1.5 text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="font-mono text-[11px]">
                  {obs.vehicle_observation_latitude?.toFixed(5)}, {obs.vehicle_observation_longitude?.toFixed(5)}
                </span>
                <span className="text-[10px] text-slate-400">
                  (±{obs.provisional_confidence_radius_m?.toFixed(1) || '15.0'}m)
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-amber-600">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[11px] font-medium">GPS Missing / Unsynchronized</span>
              </div>
            )}
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Dashcam survey vehicle sensor estimate
            </span>
          </div>
        );
      },
    },
    {
      header: 'Confidence & Severity',
      render: (obs: ObservationSummary) => (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-800">
              {(obs.max_confidence * 100).toFixed(1)}%
            </span>
            <SeverityBadge severity={obs.max_confidence >= 0.85 ? 'HIGH' : 'MEDIUM'} />
          </div>
          <div className="w-20 bg-slate-100 rounded-full h-1 overflow-hidden">
            <div 
              className="bg-blue-600 h-full rounded-full" 
              style={{ width: `${Math.round(obs.max_confidence * 100)}%` }} 
            />
          </div>
        </div>
      ),
    },
    {
      header: 'Video ID',
      render: (obs: ObservationSummary) => (
        <span className="font-mono text-xs text-slate-600">
          {obs.video_id ? `${obs.video_id.substring(0, 8)}...` : 'N/A'}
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
          >
            Draft Grievance
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Governance & Location Disclaimer */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
        <Crosshair className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 leading-relaxed">
          <span className="font-semibold text-slate-900 block mb-0.5">
            Strict Location Governance & Measurement Protocol
          </span>
          Coordinates reflect the <strong>Vehicle GPS Observation Location</strong> recorded by the dashcam GNSS receiver at the moment of frame capture. They do not represent verified ground-truth defect coordinates. Ground verification by the municipal ward engineer is mandatory prior to work order issuance.
        </div>
      </div>

      {draftSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{draftSuccess}</span>
          <Link to="/complaints" className="ml-auto font-semibold underline text-emerald-900">
            View in Complaints
          </Link>
        </div>
      )}

      {/* Filter Controls Card */}
      <Card>
        <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            {/* Video Selector */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Source Video</label>
              <select
                value={selectedVideo}
                onChange={(e) => setSelectedVideo(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 px-2.5 py-1.5 focus:border-blue-500 focus:outline-none bg-white"
              >
                <option value="">All Videos ({videos.length})</option>
                {videos.map((v) => (
                  <option key={v.video_id} value={v.video_id}>
                    {v.file_name} ({v.video_id.substring(0, 6)}...)
                  </option>
                ))}
              </select>
            </div>

            {/* GPS Availability */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">GPS Telemetry</label>
              <select
                value={gpsFilter}
                onChange={(e) => setGpsFilter(e.target.value as any)}
                className="w-full text-xs rounded-lg border border-slate-300 px-2.5 py-1.5 focus:border-blue-500 focus:outline-none bg-white"
              >
                <option value="all">All Telemetry</option>
                <option value="with_gps">With GPS Coordinates</option>
                <option value="no_gps">Missing / Unsynchronized</option>
              </select>
            </div>

            {/* Confidence Slider */}
            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-500 mb-1">
                <span>Min Confidence</span>
                <span className="font-semibold text-slate-700">{Math.round(minConfidence * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.95"
                step="0.05"
                value={minConfidence}
                onChange={(e) => setMinConfidence(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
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
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-slate-500 font-medium">Total Filtered</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{filteredObservations.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-blue-600 font-medium">GPS Georeferenced</div>
          <div className="text-xl font-bold text-blue-700 mt-1">
            {filteredObservations.filter(o => o.vehicle_observation_latitude !== null && o.vehicle_observation_latitude !== undefined).length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-amber-600 font-medium">Missing / Unsynced GPS</div>
          <div className="text-xl font-bold text-amber-700 mt-1">
            {filteredObservations.filter(o => o.vehicle_observation_latitude === null || o.vehicle_observation_latitude === undefined).length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-rose-600 font-medium">High Confidence (&gt;85%)</div>
          <div className="text-xl font-bold text-rose-700 mt-1">
            {filteredObservations.filter(o => o.max_confidence >= 0.85).length}
          </div>
        </div>
      </div>

      {/* Observations Table */}
      <Card>
        {loading ? (
          <LoadingState message="Loading pothole observations..." />
        ) : filteredObservations.length === 0 ? (
          <EmptyState
            icon={<Eye className="w-8 h-8 text-slate-400" />}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-900">Observation Telemetry</h3>
              </div>
              <button 
                onClick={() => setSelectedObs(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block mb-0.5">Observation ID</span>
                  <span className="font-mono font-semibold text-slate-800 break-all">{selectedObs.observation_id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Peak Confidence</span>
                  <span className="font-semibold text-slate-800">
                    {(selectedObs.max_confidence * 100).toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Track ID</span>
                  <span className="font-mono text-slate-700">#{selectedObs.track_id ?? 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Detections in Track</span>
                  <span className="font-mono text-slate-700">{selectedObs.detection_count} frames</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Video ID</span>
                  <span className="font-mono text-slate-700 break-all">{selectedObs.video_id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Severity</span>
                  <SeverityBadge severity={selectedObs.max_confidence >= 0.85 ? 'HIGH' : 'MEDIUM'} />
                </div>
              </div>

              {/* Location telemetry box */}
              <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
                <span className="text-blue-900 font-semibold block mb-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  Vehicle GPS Observation Location
                </span>
                {selectedObs.vehicle_observation_latitude !== null && selectedObs.vehicle_observation_latitude !== undefined ? (
                  <div className="space-y-1 text-slate-700">
                    <div>
                      Latitude: <strong className="font-mono">{selectedObs.vehicle_observation_latitude.toFixed(6)}</strong>
                    </div>
                    <div>
                      Longitude: <strong className="font-mono">{selectedObs.vehicle_observation_longitude?.toFixed(6)}</strong>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Uncertainty radius: ±{selectedObs.provisional_confidence_radius_m || 15.0} meters
                    </div>
                  </div>
                ) : (
                  <div className="text-amber-700 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>No synchronized GPS telemetry found for this frame.</span>
                  </div>
                )}
                <p className="text-[10px] text-slate-500 mt-2 border-t border-blue-200 pt-1">
                  * Warning: Measurement represents survey vehicle location, not verified pothole coordinate.
                </p>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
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
