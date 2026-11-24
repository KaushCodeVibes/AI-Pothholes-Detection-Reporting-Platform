import React, { useState, useEffect, useCallback } from 'react';
import { complaintsApi } from '@/api/complaints';
import type { ComplaintSummary, ComplaintStatus } from '@/api/types';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { StatusBadge, SeverityBadge } from '@/components/common/Badge';
import { Table, type Column } from '@/components/common/Table';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { ApprovalModal } from '@/components/complaint/ApprovalModal';
import { RejectionModal } from '@/components/complaint/RejectionModal';
import { SubmitModal } from '@/components/complaint/SubmitModal';
import { AuditHistoryModal } from '@/components/complaint/AuditHistoryModal';
import { 
  FileCheck2, 
  Clock, 
  CheckCircle2, 
  Send, 
  History, 
  ShieldCheck, 
  RefreshCw,
  MapPin
} from 'lucide-react';

export const ComplaintsPage: React.FC = () => {
  const [complaints, setComplaints] = useState<ComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [wardFilter, setWardFilter] = useState<string>('all');

  // Modals state
  const [approvingComplaint, setApprovingComplaint] = useState<ComplaintSummary | null>(null);
  const [rejectingComplaint, setRejectingComplaint] = useState<ComplaintSummary | null>(null);
  const [submittingComplaint, setSubmittingComplaint] = useState<ComplaintSummary | null>(null);
  const [historyComplaintId, setHistoryComplaintId] = useState<string | null>(null);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const data = await complaintsApi.list({
        status: statusFilter !== 'all' ? (statusFilter as ComplaintStatus) : undefined,
      });
      setComplaints(data);
    } catch (err) {
      console.error('Failed to fetch complaints:', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleAcknowledge = async (complaintId: string) => {
    if (!window.confirm('Simulate municipal officer acknowledgement for this complaint?')) return;
    try {
      await complaintsApi.acknowledge(complaintId, 'PORTAL_SIMULATION');
      await fetchComplaints();
    } catch (err: any) {
      alert(`Acknowledgement failed: ${err?.message || 'Error occurred'}`);
    }
  };

  const filteredComplaints = complaints.filter((c) => {
    if (wardFilter !== 'all' && (c.jurisdiction || 'Shivajinagar') !== wardFilter) return false;
    return true;
  });

  const columns: Column<ComplaintSummary>[] = [
    {
      header: 'Complaint Reference',
      render: (c: ComplaintSummary) => (
        <div>
          <span className="font-mono text-xs font-semibold text-purple-200 block">
            {c.complaint_id.substring(0, 8)}...
          </span>
          <span className="text-[11px] text-slate-300 font-medium truncate max-w-[200px] block mt-0.5" title={c.title}>
            {c.title}
          </span>
        </div>
      ),
    },
    {
      header: 'Governance Status',
      render: (c: ComplaintSummary) => (
        <div className="space-y-1">
          <StatusBadge status={c.status} />
          {c.status === 'SUBMITTED' && c.escalation_deadline_utc && (
            <div className="text-[10px] text-amber-300 flex items-center gap-1 font-mono">
              <Clock className="w-3 h-3 text-amber-400" />
              {(() => {
                const diffSec = Math.round((new Date(c.escalation_deadline_utc).getTime() - Date.now()) / 1000);
                if (diffSec <= 0) return 'Overdue / Escalating';
                if (diffSec < 3600) {
                  const m = Math.floor(diffSec / 60);
                  const s = diffSec % 60;
                  return `${m}m ${s}s remaining`;
                }
                return `Due: ${new Date(c.escalation_deadline_utc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
              })()}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Severity',
      render: (c: ComplaintSummary) => (
        <SeverityBadge severity={c.severity || 'MEDIUM'} />
      ),
    },
    {
      header: 'Sector / Ward',
      render: (c: ComplaintSummary) => (
        <div className="text-xs">
          <span className="font-medium text-white block">{c.jurisdiction || 'PMC Ward'}</span>
          {c.location_id ? (
            <span className="text-[11px] text-purple-300 font-mono flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-purple-400" />
              {c.location_id}
            </span>
          ) : (
            <span className="text-[11px] text-slate-500 font-mono">PMC Zone</span>
          )}
        </div>
      ),
    },
    {
      header: 'Designated Officer',
      render: (c: ComplaintSummary) => (
        <div className="text-xs">
          {c.assigned_officer_name ? (
            <>
              <span className="font-medium text-purple-200 block">{c.assigned_officer_name}</span>
              <span className="text-[11px] text-slate-400 font-mono">Junior Engineer</span>
            </>
          ) : (
            <span className="text-slate-400 italic font-mono text-[11px]">Unassigned (Review Pending)</span>
          )}
        </div>
      ),
    },
    {
      header: 'Workflow Actions',
      render: (c: ComplaintSummary) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          {c.status === 'DRAFT' && (
            <>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setApprovingComplaint(c)}
              >
                Approve
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setRejectingComplaint(c)}
              >
                Reject
              </Button>
            </>
          )}

          {c.status === 'APPROVED' && (
            <Button
              variant="primary"
              size="sm"
              icon={<Send className="w-3 h-3" />}
              onClick={() => setSubmittingComplaint(c)}
            >
              Submit to PMC
            </Button>
          )}

          {c.status === 'SUBMITTED' && (
            <Button
              variant="outline"
              size="sm"
              icon={<CheckCircle2 className="w-3 h-3 text-emerald-400" />}
              onClick={() => handleAcknowledge(c.complaint_id)}
            >
              Acknowledge
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            icon={<History className="w-3.5 h-3.5 text-purple-300" />}
            onClick={() => setHistoryComplaintId(c.complaint_id)}
            title="View Audit Trail"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto pb-12">
      {/* Governance Gate Policy Banner */}
      <div className="glass-panel rounded-2xl p-4.5 flex items-start gap-3.5 border border-purple-500/25 bg-gradient-to-r from-purple-950/25 to-[#0e0d1c] shadow-lg">
        <ShieldCheck className="w-5 h-5 text-purple-400 shrink-0 mt-0.5 animate-pulse" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <p className="font-bold text-white mb-1">
            Mandatory Human Review Gate Policy (Decision DEC-12)
          </p>
          <p>
            No complaint may be submitted automatically to municipal systems without explicit human review and approval. All AI detections enter as <span className="font-semibold text-purple-200">DRAFT</span>. Upon human verification of evidence and assignment to the competent ward engineer, status advances to <span className="font-semibold text-emerald-300">APPROVED</span>, enabling submission and activating the 24-hour SLA countdown.
          </p>
        </div>
      </div>

      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2 tracking-tight">
            <FileCheck2 className="w-5 h-5 text-purple-400" />
            Municipal Grievance Dossiers
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Pune Municipal Corporation (PMC) road defect escalation workflow and audit compliance.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-400' : ''}`} />}
          onClick={fetchComplaints}
        >
          Refresh Dossiers
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="glass-panel rounded-xl p-3.5 border border-purple-500/20">
          <div className="text-[11px] text-purple-300/70 font-semibold uppercase tracking-wider">Total Dossiers</div>
          <div className="text-xl font-bold text-white font-mono mt-1">{complaints.length}</div>
        </div>
        <div className="glass-panel rounded-xl p-3.5 border border-purple-500/20">
          <div className="text-[11px] text-amber-400 font-semibold uppercase tracking-wider">Draft (Review)</div>
          <div className="text-xl font-bold text-amber-300 font-mono mt-1">
            {complaints.filter(c => c.status === 'DRAFT').length}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-3.5 border border-purple-500/20">
          <div className="text-[11px] text-purple-300 font-semibold uppercase tracking-wider">Approved (Ready)</div>
          <div className="text-xl font-bold text-purple-200 font-mono mt-1">
            {complaints.filter(c => c.status === 'APPROVED').length}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-3.5 border border-purple-500/20">
          <div className="text-[11px] text-sky-400 font-semibold uppercase tracking-wider">Submitted (24h SLA)</div>
          <div className="text-xl font-bold text-sky-300 font-mono mt-1">
            {complaints.filter(c => c.status === 'SUBMITTED').length}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-3.5 border border-purple-500/20">
          <div className="text-[11px] text-emerald-400 font-semibold uppercase tracking-wider">Resolved</div>
          <div className="text-xl font-bold text-emerald-300 font-mono mt-1">
            {complaints.filter(c => c.status === 'ACKNOWLEDGED' || c.status === 'RESOLVED').length}
          </div>
        </div>
      </div>

      {/* Filters Card */}
      <Card>
        <div className="p-2 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-purple-300/80 uppercase tracking-wider">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs rounded-xl border border-purple-500/25 px-3 py-1.5 focus:border-purple-500 focus:outline-none bg-[#121021] text-white"
            >
              <option value="all">All Statuses</option>
              <option value="DRAFT">DRAFT (Needs Review)</option>
              <option value="APPROVED">APPROVED (Ready to Submit)</option>
              <option value="SUBMITTED">SUBMITTED (24h SLA)</option>
              <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-purple-300/80 uppercase tracking-wider">Ward:</span>
            <select
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
              className="text-xs rounded-xl border border-purple-500/25 px-3 py-1.5 focus:border-purple-500 focus:outline-none bg-[#121021] text-white"
            >
              <option value="all">All PMC Wards</option>
              <option value="Shivajinagar">Shivajinagar (Zone 3)</option>
              <option value="Kothrud">Kothrud (Zone 2)</option>
              <option value="Aundh-Baner">Aundh-Baner (Zone 1)</option>
              <option value="Hadapsar">Hadapsar (Zone 5)</option>
              <option value="Kasba-Vishrambaug">Kasba-Vishrambaug (Zone 4)</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Complaints Table */}
      <Card>
        {loading ? (
          <LoadingState message="Loading municipal complaints..." />
        ) : filteredComplaints.length === 0 ? (
          <EmptyState
            icon={<FileCheck2 className="w-8 h-8 text-purple-400" />}
            title="No complaints found"
            description="Observations can be drafted into complaints from the Pothole Map or Observations view."
          />
        ) : (
          <Table
            columns={columns}
            data={filteredComplaints}
            keyExtractor={(c) => c.complaint_id}
            limit={10}
            total={filteredComplaints.length}
          />
        )}
      </Card>

      {/* Approval Modal */}
      <ApprovalModal
        isOpen={Boolean(approvingComplaint)}
        onClose={() => setApprovingComplaint(null)}
        onApproved={async () => {
          setApprovingComplaint(null);
          await fetchComplaints();
        }}
        complaint={approvingComplaint}
      />

      {/* Rejection Modal */}
      <RejectionModal
        isOpen={Boolean(rejectingComplaint)}
        onClose={() => setRejectingComplaint(null)}
        onRejected={async () => {
          setRejectingComplaint(null);
          await fetchComplaints();
        }}
        complaint={rejectingComplaint}
      />

      {/* Submit Modal */}
      <SubmitModal
        isOpen={Boolean(submittingComplaint)}
        onClose={() => setSubmittingComplaint(null)}
        onSubmitted={async () => {
          setSubmittingComplaint(null);
          await fetchComplaints();
        }}
        complaint={submittingComplaint}
      />

      {/* Audit History Modal */}
      <AuditHistoryModal
        isOpen={Boolean(historyComplaintId)}
        onClose={() => setHistoryComplaintId(null)}
        complaintId={historyComplaintId}
      />
    </div>
  );
};

export default ComplaintsPage;
