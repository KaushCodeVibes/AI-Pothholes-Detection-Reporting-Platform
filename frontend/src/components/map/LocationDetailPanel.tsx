import React, { useEffect, useState } from 'react';
import { X, MapPin, User, Mail, ShieldAlert, CheckCircle2, Clock, AlertTriangle, Trash2, Phone, Building } from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { locationsApi } from '../../api/locations';
import type { MonitoringLocation, LocationStats, ComplaintSummary } from '../../api/types';

interface LocationDetailPanelProps {
  location: MonitoringLocation | null;
  onClose: () => void;
  onLocationDeleted?: (locationId: string) => void;
}

export const LocationDetailPanel: React.FC<LocationDetailPanelProps> = ({
  location,
  onClose,
  onLocationDeleted,
}) => {
  const [stats, setStats] = useState<LocationStats | null>(location?.stats || null);
  const [complaints, setComplaints] = useState<ComplaintSummary[]>([]);
  const [isLoadingComplaints, setIsLoadingComplaints] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!location) {
      setStats(null);
      setComplaints([]);
      return;
    }

    setStats(location.stats || null);

    // Fetch live stats & complaints
    let isMounted = true;
    setIsLoadingComplaints(true);

    Promise.all([
      locationsApi.getLocationStats(location.location_id).catch(() => null),
      locationsApi.getLocationComplaints(location.location_id).catch(() => []),
    ])
      .then(([statsRes, complaintsRes]) => {
        if (!isMounted) return;
        if (statsRes) setStats(statsRes);
        if (complaintsRes) setComplaints(complaintsRes);
      })
      .finally(() => {
        if (isMounted) setIsLoadingComplaints(false);
      });

    return () => {
      isMounted = false;
    };
  }, [location]);

  if (!location) return null;

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete monitoring location "${location.name}" (${location.location_id})?`)) {
      return;
    }
    setIsDeleting(true);
    try {
      await locationsApi.deleteLocation(location.location_id);
      onLocationDeleted?.(location.location_id);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete location.';
      alert(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const statusTier = stats?.status || 'GREEN';

  const getStatusBadge = () => {
    switch (statusTier) {
      case 'RED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.3)]">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            CRITICAL SLA ESCALATED
          </span>
        );
      case 'ORANGE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.3)]">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            PENDING GRIEVANCES
          </span>
        );
      case 'GREEN':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.3)]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ALL CLEAR
          </span>
        );
    }
  };

  return (
    <div className="absolute right-4 top-4 bottom-4 w-[410px] bg-[#0d0c1c]/95 backdrop-blur-2xl border border-purple-500/30 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.9),0_0_30px_rgba(168,85,247,0.2)] z-30 flex flex-col overflow-hidden animate-in fade-in slide-in-from-right duration-250 text-slate-100">
      {/* Header */}
      <div className="px-5 py-4 border-b border-purple-500/15 flex items-start justify-between bg-purple-950/25">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold text-purple-300 uppercase tracking-widest font-mono">
              Predefined Monitoring Location
            </span>
          </div>
          <h3 className="font-bold text-white text-base leading-tight">{location.name}</h3>
          <p className="font-mono text-xs text-purple-300/80 mt-0.5">{location.location_id}</p>
        </div>
        <button
          onClick={onClose}
          className="text-purple-300/60 hover:text-white rounded-lg p-1.5 transition-colors hover:bg-purple-900/30 cursor-pointer shrink-0 mt-0.5"
          title="Close panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 p-5 overflow-y-auto space-y-4 text-xs">
        {/* Status Tier Indicator */}
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#131124] border border-purple-500/25">
          <span className="text-slate-300 font-medium text-xs">Jurisdictional Status:</span>
          {getStatusBadge()}
        </div>

        {/* Real-time Grievance Stats Cards */}
        <div className="grid grid-cols-4 gap-2">
          <div className="bg-[#141224] border border-purple-500/20 rounded-xl p-2.5 text-center">
            <span className="block text-[10px] text-slate-400 uppercase font-mono">Total</span>
            <span className="text-base font-bold text-white font-mono">{stats?.total_complaints ?? 0}</span>
          </div>
          <div className="bg-[#141224] border border-amber-500/30 rounded-xl p-2.5 text-center">
            <span className="block text-[10px] text-amber-300 uppercase font-mono">Pending</span>
            <span className="text-base font-bold text-amber-400 font-mono">{stats?.pending_complaints ?? 0}</span>
          </div>
          <div className="bg-[#141224] border border-purple-500/20 rounded-xl p-2.5 text-center">
            <span className="block text-[10px] text-purple-300 uppercase font-mono">Ack'd</span>
            <span className="text-base font-bold text-purple-300 font-mono">{stats?.acknowledged_complaints ?? 0}</span>
          </div>
          <div className="bg-[#141224] border border-rose-500/30 rounded-xl p-2.5 text-center">
            <span className="block text-[10px] text-rose-400 uppercase font-mono">Escalated</span>
            <span className="text-base font-bold text-rose-400 font-mono">{stats?.escalated_complaints ?? 0}</span>
          </div>
        </div>

        {/* Assigned Government Officer & Jurisdiction */}
        <div className="bg-[#141224] border border-purple-500/20 rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-purple-500/15">
            <span className="font-semibold text-purple-200 flex items-center gap-1.5 text-xs">
              <User className="w-3.5 h-3.5 text-purple-400" />
              Assigned Field Operator
            </span>
            <Badge variant="purple" size="sm">
              {location.assigned_operator_id || 'ID Pending'}
            </Badge>
          </div>

          <div className="space-y-1.5 text-slate-300 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Officer Name:</span>
              <span className="font-semibold text-white">{location.assigned_operator_name}</span>
            </div>
            {location.assigned_operator_email && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1">
                  <Mail className="w-3 h-3 text-purple-400" /> Email:
                </span>
                <span className="font-mono text-purple-300">{location.assigned_operator_email}</span>
              </div>
            )}
            {location.assigned_operator_phone && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1">
                  <Phone className="w-3 h-3 text-purple-400" /> Phone:
                </span>
                <span className="font-mono text-slate-200">{location.assigned_operator_phone}</span>
              </div>
            )}
            <div className="flex items-center justify-between pt-1 border-t border-purple-500/10">
              <span className="text-slate-400 flex items-center gap-1">
                <Building className="w-3 h-3 text-purple-400" /> Jurisdiction:
              </span>
              <span className="font-medium text-white">{location.jurisdiction}</span>
            </div>
          </div>
        </div>

        {/* Geographic Reference Coordinates */}
        <div className="bg-[#141224] border border-purple-500/20 rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-purple-200 flex items-center gap-1.5 text-xs">
              <MapPin className="w-3.5 h-3.5 text-purple-400" />
              Reference Sector GPS
            </span>
            <span className="text-[10px] text-slate-400 font-mono">WGS-84 Datum</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
            <div className="bg-[#0b0a17] p-2 rounded-lg border border-purple-500/15">
              <span className="text-[10px] text-slate-500 block">Latitude</span>
              <span className="text-white font-semibold">{location.latitude.toFixed(6)}°</span>
            </div>
            <div className="bg-[#0b0a17] p-2 rounded-lg border border-purple-500/15">
              <span className="text-[10px] text-slate-500 block">Longitude</span>
              <span className="text-white font-semibold">{location.longitude.toFixed(6)}°</span>
            </div>
          </div>
          {location.description && (
            <p className="text-[11px] text-slate-400 italic bg-[#0b0a17] p-2.5 rounded-lg border border-purple-500/10">
              {location.description}
            </p>
          )}
        </div>

        {/* Complaints Associated with this Location */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-purple-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-purple-400" />
              Associated Sector Grievances ({complaints.length})
            </h4>
          </div>

          {isLoadingComplaints ? (
            <div className="py-6 text-center text-slate-400 text-xs">
              <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-1.5" />
              Loading grievances...
            </div>
          ) : complaints.length === 0 ? (
            <div className="bg-[#141224] border border-purple-500/15 rounded-xl p-4 text-center text-slate-400 text-xs">
              No defect grievances currently registered in this sector.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {complaints.map((c) => (
                <div
                  key={c.complaint_id}
                  className="bg-[#141224] border border-purple-500/20 hover:border-purple-500/40 rounded-xl p-2.5 transition-all text-xs"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono font-semibold text-purple-200 text-[11px]">{c.complaint_id}</span>
                    <Badge
                      variant={
                        c.status === 'ESCALATED'
                          ? 'danger'
                          : c.status === 'ACKNOWLEDGED'
                          ? 'success'
                          : 'warning'
                      }
                      size="sm"
                    >
                      {c.status}
                    </Badge>
                  </div>
                  <p className="text-slate-300 text-[11px] truncate">{c.title}</p>
                  <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                    <span>Severity: <strong className="text-white">{c.severity}</strong></span>
                    <span>Level {c.current_escalation_level}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-purple-500/15 bg-purple-950/20 flex items-center justify-between">
        <Button
          variant="danger"
          size="sm"
          onClick={handleDelete}
          isLoading={isDeleting}
          icon={<Trash2 className="w-3.5 h-3.5" />}
        >
          Delete Location
        </Button>
        <Button variant="outline" size="sm" onClick={onClose}>
          Close Dossier
        </Button>
      </div>
    </div>
  );
};

export default LocationDetailPanel;
