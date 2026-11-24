import React, { useEffect, useState } from 'react';
import { Header } from '../components/layout/Header';
import { PotholeMap } from '../components/map/PotholeMap';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { observationsApi } from '../api/observations';
import { locationsApi } from '../api/locations';
import type {
  ObservationSummary,
  ComplaintSeverity,
  MonitoringLocation,
  LocationCreateRequest,
} from '../api/types';
import { FilePlus2, CheckCircle2, MapPin } from 'lucide-react';

export const MapPage: React.FC = () => {
  const [observations, setObservations] = useState<ObservationSummary[]>([]);
  const [locations, setLocations] = useState<MonitoringLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Draft Complaint Modal State
  const [targetObs, setTargetObs] = useState<ObservationSummary | null>(null);
  const [complaintTitle, setComplaintTitle] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [complaintSeverity, setComplaintSeverity] = useState<ComplaintSeverity>('HIGH');
  const [isCreatingComplaint, setIsCreatingComplaint] = useState(false);
  const [complaintSuccess, setComplaintSuccess] = useState<string | null>(null);

  // Add Location Modal State
  const [isAddLocationOpen, setIsAddLocationOpen] = useState(false);
  const [isCreatingLocation, setIsCreatingLocation] = useState(false);
  const [locationFormError, setLocationFormError] = useState<string | null>(null);
  const [newLocId, setNewLocId] = useState('');
  const [newLocName, setNewLocName] = useState('');
  const [newLocLat, setNewLocLat] = useState('');
  const [newLocLon, setNewLocLon] = useState('');
  const [newLocOperator, setNewLocOperator] = useState('');
  const [newLocOpId, setNewLocOpId] = useState('');
  const [newLocOpEmail, setNewLocOpEmail] = useState('');
  const [newLocOpPhone, setNewLocOpPhone] = useState('');
  const [newLocJurisdiction, setNewLocJurisdiction] = useState('Pune Municipal Corporation');
  const [newLocDesc, setNewLocDesc] = useState('');

  const fetchData = async () => {
    try {
      setError(null);
      const [obsRes, locRes] = await Promise.all([
        observationsApi.listObservations({ limit: 200 }),
        locationsApi.listLocations(100, 0),
      ]);
      setObservations(obsRes.items);
      setLocations(locRes.items);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load geospatial data.';
      setError(msg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchData();
  };

  const handleOpenDraftComplaint = (obs: ObservationSummary) => {
    setTargetObs(obs);
    setComplaintTitle(`Hazardous Pothole Defect near ${obs.video_id}`);
    const lat =
      typeof obs.vehicle_observation_latitude === 'number'
        ? obs.vehicle_observation_latitude
        : obs.vehicle_observation?.latitude;
    const lon =
      typeof obs.vehicle_observation_longitude === 'number'
        ? obs.vehicle_observation_longitude
        : obs.vehicle_observation?.longitude;
    const coordStr = lat != null && lon != null ? `${lat.toFixed(5)}, ${lon.toFixed(5)}` : 'GPS Unsynchronized';
    setComplaintDesc(
      `Road cavity detected with ${(obs.max_confidence * 100).toFixed(
        1
      )}% confidence during video pass ${obs.video_id}. Vehicle observation fix: ${coordStr}.`
    );
    setComplaintSeverity(obs.max_confidence >= 0.85 ? 'HIGH' : 'MEDIUM');
    setComplaintSuccess(null);
  };

  const handleCreateComplaint = async () => {
    if (!targetObs || !complaintTitle.trim() || !complaintDesc.trim()) return;

    setIsCreatingComplaint(true);
    try {
      await observationsApi.createComplaint(targetObs.observation_id, {
        title: complaintTitle.trim(),
        description: complaintDesc.trim(),
        severity: complaintSeverity,
      });
      setComplaintSuccess(`Draft complaint successfully initiated for ${targetObs.observation_id}!`);
      setTimeout(() => {
        setTargetObs(null);
        fetchData();
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to draft complaint.';
      alert(msg);
    } finally {
      setIsCreatingComplaint(false);
    }
  };

  const resetLocationForm = () => {
    setNewLocId('');
    setNewLocName('');
    setNewLocLat('');
    setNewLocLon('');
    setNewLocOperator('');
    setNewLocOpId('');
    setNewLocOpEmail('');
    setNewLocOpPhone('');
    setNewLocJurisdiction('Pune Municipal Corporation');
    setNewLocDesc('');
    setLocationFormError(null);
  };

  const handleCreateLocation = async () => {
    setLocationFormError(null);

    // Validation
    if (!newLocId.trim()) {
      setLocationFormError('Location ID is required (e.g., LOC_PUNE_01).');
      return;
    }
    if (!newLocName.trim()) {
      setLocationFormError('Location name is required (e.g., Shivaji Nagar Sector 2).');
      return;
    }
    const latNum = parseFloat(newLocLat);
    const lonNum = parseFloat(newLocLon);
    if (isNaN(latNum) || latNum < -90 || latNum > 90) {
      setLocationFormError('Latitude must be a valid number between -90.0 and 90.0.');
      return;
    }
    if (isNaN(lonNum) || lonNum < -180 || lonNum > 180) {
      setLocationFormError('Longitude must be a valid number between -180.0 and 180.0.');
      return;
    }
    if (!newLocOperator.trim()) {
      setLocationFormError('Assigned operator name is required.');
      return;
    }

    const payload: LocationCreateRequest = {
      location_id: newLocId.trim().toUpperCase(),
      name: newLocName.trim(),
      latitude: latNum,
      longitude: lonNum,
      assigned_operator_name: newLocOperator.trim(),
      assigned_operator_id: newLocOpId.trim() || undefined,
      assigned_operator_email: newLocOpEmail.trim() || undefined,
      assigned_operator_phone: newLocOpPhone.trim() || undefined,
      jurisdiction: newLocJurisdiction.trim(),
      description: newLocDesc.trim() || undefined,
      is_active: true,
    };

    setIsCreatingLocation(true);
    try {
      await locationsApi.createLocation(payload);
      resetLocationForm();
      setIsAddLocationOpen(false);
      // Refresh locations list
      const updated = await locationsApi.listLocations(100, 0);
      setLocations(updated.items);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to register location.';
      setLocationFormError(msg);
    } finally {
      setIsCreatingLocation(false);
    }
  };

  const handleLocationDeleted = (deletedId: string) => {
    setLocations((prev) => prev.filter((l) => l.location_id !== deletedId));
  };

  return (
    <div className="min-h-full pb-6">
      <Header
        title="GIS Defect Spatial Intelligence & Monitoring Sectors"
        subtitle="Geospatial distribution of vehicle observations and jurisdictional monitoring sectors"
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      />

      <div className="p-6 max-w-7xl mx-auto">
        {error && (
          <div className="mb-4 p-3.5 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-200 text-xs shadow-lg">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="h-[calc(100vh-140px)] rounded-2xl border border-purple-500/25 glass-panel flex flex-col items-center justify-center text-purple-200 text-xs gap-3">
            <div className="w-8 h-8 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
            <span className="font-mono">Loading geospatial observation and sector layers...</span>
          </div>
        ) : (
          <PotholeMap
            observations={observations}
            locations={locations}
            onCreateComplaint={handleOpenDraftComplaint}
            onOpenAddLocationModal={() => {
              resetLocationForm();
              setIsAddLocationOpen(true);
            }}
            onLocationDeleted={handleLocationDeleted}
          />
        )}
      </div>

      {/* Modal 1: Initiate Complaint from Observation Marker */}
      <Modal
        isOpen={Boolean(targetObs)}
        onClose={() => setTargetObs(null)}
        title="Draft Municipal Defect Grievance"
        subtitle={`Linked to observation ${targetObs?.observation_id}`}
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setTargetObs(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleCreateComplaint}
              isLoading={isCreatingComplaint}
              icon={<FilePlus2 className="w-4 h-4" />}
            >
              Save Grievance Draft
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {complaintSuccess ? (
            <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-emerald-200 flex items-center gap-2 shadow-lg">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{complaintSuccess}</span>
            </div>
          ) : (
            <>
              <div>
                <label className="block font-semibold text-purple-200 mb-1.5">Complaint Title *</label>
                <input
                  type="text"
                  value={complaintTitle}
                  onChange={(e) => setComplaintTitle(e.target.value)}
                  className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-purple-200 mb-1.5">Defect Description *</label>
                <textarea
                  rows={3}
                  value={complaintDesc}
                  onChange={(e) => setComplaintDesc(e.target.value)}
                  className="w-full bg-[#121021] border border-purple-500/25 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-purple-200 mb-1.5">Severity Rating</label>
                <select
                  value={complaintSeverity}
                  onChange={(e) => setComplaintSeverity(e.target.value as ComplaintSeverity)}
                  className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none focus:border-purple-500"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div className="text-[11px] text-purple-300/80 bg-purple-950/30 p-3 rounded-xl border border-purple-500/20 leading-relaxed">
                Created complaints start in <strong className="text-white">DRAFT</strong> status and require administrative human review before official municipal dispatch.
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Modal 2: Add Predefined Monitoring Location (Manual Entry) */}
      <Modal
        isOpen={isAddLocationOpen}
        onClose={() => setIsAddLocationOpen(false)}
        title="Register Predefined Monitoring Location"
        subtitle="Create an official municipal monitoring sector with designated field operator"
        maxWidth="lg"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddLocationOpen(false)}
              disabled={isCreatingLocation}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleCreateLocation}
              isLoading={isCreatingLocation}
              icon={<MapPin className="w-4 h-4" />}
            >
              Register Sector
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {locationFormError && (
            <div className="p-3 bg-rose-950/50 border border-rose-500/30 rounded-xl text-rose-200 text-xs">
              {locationFormError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-purple-200 mb-1">Location Identifier *</label>
              <input
                type="text"
                placeholder="e.g. LOC_PUNE_KOTHRUD"
                value={newLocId}
                onChange={(e) => setNewLocId(e.target.value)}
                className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3 py-2 text-xs text-white uppercase font-mono focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-purple-200 mb-1">Sector / Road Name *</label>
              <input
                type="text"
                placeholder="e.g. Kothrud Paud Road Corridor"
                value={newLocName}
                onChange={(e) => setNewLocName(e.target.value)}
                className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-purple-200 mb-1">Latitude (WGS-84) *</label>
              <input
                type="number"
                step="0.000001"
                placeholder="e.g. 18.5074"
                value={newLocLat}
                onChange={(e) => setNewLocLat(e.target.value)}
                className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-purple-200 mb-1">Longitude (WGS-84) *</label>
              <input
                type="number"
                step="0.000001"
                placeholder="e.g. 73.8077"
                value={newLocLon}
                onChange={(e) => setNewLocLon(e.target.value)}
                className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="border-t border-purple-500/15 pt-3">
            <span className="font-bold text-purple-300 text-xs uppercase tracking-wider block mb-2.5">
              Assigned Field Operator & Municipal Jurisdiction
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-purple-200 mb-1">Operator Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Rajesh Deshmukh"
                  value={newLocOperator}
                  onChange={(e) => setNewLocOperator(e.target.value)}
                  className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-purple-200 mb-1">Operator Employee ID</label>
                <input
                  type="text"
                  placeholder="e.g. ENG-402"
                  value={newLocOpId}
                  onChange={(e) => setNewLocOpId(e.target.value)}
                  className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block font-semibold text-purple-200 mb-1">Officer Email</label>
                <input
                  type="email"
                  placeholder="e.g. rajesh.deshmukh@pmc.gov.in"
                  value={newLocOpEmail}
                  onChange={(e) => setNewLocOpEmail(e.target.value)}
                  className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-purple-200 mb-1">Officer Phone</label>
                <input
                  type="tel"
                  placeholder="e.g. +91 98220 12345"
                  value={newLocOpPhone}
                  onChange={(e) => setNewLocOpPhone(e.target.value)}
                  className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block font-semibold text-purple-200 mb-1">Municipal Jurisdiction</label>
              <input
                type="text"
                value={newLocJurisdiction}
                onChange={(e) => setNewLocJurisdiction(e.target.value)}
                className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="border-t border-purple-500/15 pt-3">
            <label className="block font-semibold text-purple-200 mb-1">Operational Description / Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Primary arterial road segment connecting Paud Phata to Chandani Chowk."
              value={newLocDesc}
              onChange={(e) => setNewLocDesc(e.target.value)}
              className="w-full bg-[#121021] border border-purple-500/25 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="text-[11px] text-purple-300/80 bg-purple-950/30 p-2.5 rounded-xl border border-purple-500/20 leading-relaxed">
            Registering a monitoring sector stores real database records in the system. Surveys linked to this sector will automatically inherit the assigned engineer and escalation routing.
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default MapPage;
