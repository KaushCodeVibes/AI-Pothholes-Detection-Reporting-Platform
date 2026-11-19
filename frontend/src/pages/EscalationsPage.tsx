import React, { useState, useEffect, useCallback } from 'react';
import { escalationsApi } from '@/api/escalations';
import type { EscalationEvent, EscalationCheckResult } from '@/api/types';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Table, type Column } from '@/components/common/Table';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { 
  TrendingUp, 
  ShieldAlert, 
  CheckCircle2, 
  Play, 
  Mail, 
  RefreshCw
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const EscalationsPage: React.FC = () => {
  const [escalations, setEscalations] = useState<EscalationEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<EscalationCheckResult | null>(null);

  const fetchEscalations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await escalationsApi.list();
      setEscalations(data);
    } catch (err) {
      console.error('Failed to fetch escalations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEscalations();
  }, [fetchEscalations]);

  const handleTriggerCheck = async () => {
    setChecking(true);
    setCheckResult(null);
    try {
      const result = await escalationsApi.triggerCheck();
      setCheckResult(result);
      await fetchEscalations();
    } catch (err: any) {
      alert(`Escalation check failed: ${err?.message || 'Error occurred'}`);
    } finally {
      setChecking(false);
    }
  };

  const columns: Column<EscalationEvent>[] = [
    {
      header: 'Escalation ID',
      render: (e: EscalationEvent) => (
        <span className="font-mono text-xs font-semibold text-slate-800">
          {e.event_id.substring(0, 8)}...
        </span>
      ),
    },
    {
      header: 'Complaint Reference',
      render: (e: EscalationEvent) => (
        <Link 
          to="/complaints" 
          className="font-mono text-xs text-blue-600 hover:underline flex items-center gap-1"
        >
          {e.complaint_id.substring(0, 8)}...
        </Link>
      ),
    },
    {
      header: 'Escalation Tier',
      render: (e: EscalationEvent) => {
        const isCommissioner = (e.escalation_level || 1) >= 2;
        return (
          <div className="space-y-0.5">
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
              isCommissioner ? 'bg-purple-100 text-purple-800 border border-purple-200' : 'bg-amber-100 text-amber-800 border border-amber-200'
            }`}>
              Tier {e.escalation_level} Escalation
            </span>
            <span className="block text-[11px] text-slate-600 font-medium">
              {e.escalation_status || 'ESCALATED'}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Trigger Justification',
      render: (e: EscalationEvent) => (
        <div className="text-xs text-slate-700 max-w-xs">
          <span className="font-medium text-rose-700 block">24h SLA Exceeded</span>
          <span className="text-[11px] text-slate-500">{e.notes || 'Unacknowledged by Junior Engineer within mandatory 24-hour statutory window.'}</span>
        </div>
      ),
    },
    {
      header: 'Dispatch Telemetry',
      render: (e: EscalationEvent) => (
        <div className="text-xs space-y-0.5">
          <div className="flex items-center gap-1 text-slate-600 font-mono text-[11px]">
            <Mail className="w-3 h-3 text-slate-400" />
            <span>{e.escalated_to_officer_id || 'ward.engineer@pune.gov.in'}</span>
          </div>
          <span className="inline-block text-[10px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 font-mono">
            Mock Dispatch Verified
          </span>
        </div>
      ),
    },
    {
      header: 'Triggered At',
      render: (e: EscalationEvent) => (
        <span className="text-xs text-slate-500 font-mono">
          {new Date(e.triggered_at).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Simulation Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 leading-relaxed">
          <p className="font-semibold text-amber-950 mb-1">
            24-Hour Municipal SLA Engine & Notification Simulation
          </p>
          <p>
            Under PMC citizen charter guidelines, unacknowledged road grievances automatically trigger multi-tier escalation. In local development mode, notification dispatches (email/SMS) are safely mocked to prevent unsolicited live transmissions to public administration endpoints.
          </p>
        </div>
      </div>

      {/* Escalation Hierarchy Stepper Card */}
      <Card>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-slate-700" />
            <h3 className="text-sm font-semibold text-slate-800">Statutory 24-Hour Escalation Hierarchy</h3>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">PMC Citizen Charter Rule 4(A)</span>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Tier 1 • Primary</span>
              <span className="bg-slate-200 text-slate-700 font-mono text-[10px] px-2 py-0.5 rounded font-semibold">0 - 24 Hours</span>
            </div>
            <h4 className="text-sm font-bold text-slate-900">Junior Ward Engineer</h4>
            <p className="text-xs text-slate-500 mt-1">
              Field inspection, ground-truth verification of defect coordinates, and preliminary work order initiation.
            </p>
          </div>

          <div className="border border-amber-200 rounded-xl p-4 bg-amber-50/40 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Tier 2 • Escalated</span>
              <span className="bg-amber-200 text-amber-900 font-mono text-[10px] px-2 py-0.5 rounded font-semibold">24 - 48 Hours</span>
            </div>
            <h4 className="text-sm font-bold text-slate-900">Assistant Municipal Commissioner</h4>
            <p className="text-xs text-slate-600 mt-1">
              Automated escalation on unacknowledged complaints. Zone administrative review and contractor accountability reprimand.
            </p>
          </div>

          <div className="border border-purple-200 rounded-xl p-4 bg-purple-50/40 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-purple-800 uppercase tracking-wider">Tier 3 • Critical</span>
              <span className="bg-purple-200 text-purple-900 font-mono text-[10px] px-2 py-0.5 rounded font-semibold">&gt; 48 Hours</span>
            </div>
            <h4 className="text-sm font-bold text-slate-900">Additional Municipal Commissioner</h4>
            <p className="text-xs text-slate-600 mt-1">
              Central PMC Road Department review, public grievance dashboard flagging, and statutory audit logging.
            </p>
          </div>
        </div>
      </Card>

      {/* Manual SLA Trigger Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
        <div>
          <h4 className="text-sm font-bold text-slate-900">Evaluate 24-Hour Statutory Deadlines</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Query all active submitted complaints and generate escalation events for any unacknowledged dossiers past SLA.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="primary"
            size="sm"
            icon={<Play className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />}
            onClick={handleTriggerCheck}
            disabled={checking}
          >
            {checking ? 'Checking SLAs...' : 'Run SLA Check Now'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchEscalations}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Check Results Banner */}
      {checkResult && (
        <div className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs space-y-1 font-mono">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4" />
            <span>SLA Evaluation Complete</span>
          </div>
          <div>Overdue Dossiers Scanned: {checkResult.overdue_scanned}</div>
          <div>Officers Escalated: {checkResult.officer_escalated}</div>
          <div>Manual Review Flagged: {checkResult.manual_review_flagged}</div>
          <div className="text-slate-400 text-[11px] pt-1 border-t border-slate-800">
            Timestamp: {checkResult.timestamp}
          </div>
        </div>
      )}

      {/* Escalation Events Table */}
      <Card>
        <div className="p-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Escalation Audit Ledger</h3>
        </div>

        {loading ? (
          <LoadingState message="Loading escalation records..." />
        ) : escalations.length === 0 ? (
          <EmptyState
            icon={<TrendingUp className="w-8 h-8 text-slate-400" />}
            title="No escalations recorded"
            description="All complaints are within statutory response windows or awaiting submission."
          />
        ) : (
          <Table
            columns={columns}
            data={escalations}
            keyExtractor={(e) => e.event_id}
            limit={10}
            total={escalations.length}
          />
        )}
      </Card>
    </div>
  );
};
export default EscalationsPage;
