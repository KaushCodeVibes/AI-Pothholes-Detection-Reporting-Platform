import React, { useEffect, useState } from 'react';
import { Header } from '../components/layout/Header';
import { PotholeMap } from '../components/map/PotholeMap';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { observationsApi } from '../api/observations';
import type { ObservationSummary, ComplaintSeverity } from '../api/types';
import { FilePlus2, CheckCircle2 } from 'lucide-react';

export const MapPage: React.FC = () => {
  const [observations, setObservations] = useState<ObservationSummary[]>([]);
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

  const fetchObservations = async () => {
    try {
      setError(null);
      const res = await observationsApi.listObservations({ limit: 200 });
      setObservations(res.items);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load observations.';
      setError(msg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchObservations();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchObservations();
  };

  const handleOpenDraftComplaint = (obs: ObservationSummary) => {
    setTargetObs(obs);
    setComplaintTitle(`Hazardous Pothole Defect near ${obs.video_id}`);
    setComplaintDesc(
      `Road cavity detected with ${(obs.max_confidence * 100).toFixed(
        1
      )}% confidence during video pass ${obs.video_id}. Vehicle observation fix: ${obs.vehicle_observation_latitude?.toFixed(
        5
      )}, ${obs.vehicle_observation_longitude?.toFixed(5)}.`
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
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to draft complaint.';
      alert(msg);
    } finally {
      setIsCreatingComplaint(false);
    }
  };

  return (
    <div>
      <Header
        title="GIS Pothole Defect Map"
        subtitle="Geospatial distribution of vehicle-observed road surface anomalies"
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      />

      <div className="p-6">
        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="h-[calc(100vh-140px)] rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-500 text-xs">
            Loading geospatial observation layers...
          </div>
        ) : (
          <PotholeMap
            observations={observations}
            onCreateComplaint={handleOpenDraftComplaint}
          />
        )}
      </div>

      {/* Modal to initiate complaint from Map marker */}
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
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{complaintSuccess}</span>
            </div>
          ) : (
            <>
              <div>
                <label className="block font-semibold text-slate-800 mb-1">Complaint Title *</label>
                <input
                  type="text"
                  value={complaintTitle}
                  onChange={(e) => setComplaintTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Defect Description *</label>
                <textarea
                  rows={3}
                  value={complaintDesc}
                  onChange={(e) => setComplaintDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Severity Rating</label>
                <select
                  value={complaintSeverity}
                  onChange={(e) => setComplaintSeverity(e.target.value as ComplaintSeverity)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 font-medium"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-100">
                Created complaints start in <strong>DRAFT</strong> status and require administrative human review before official municipal dispatch.
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};

