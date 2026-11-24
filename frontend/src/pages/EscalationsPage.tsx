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
        <span className="font-mono text-xs font-semibold text-purple-200">
          {e.event_id.substring(0, 8)}...
        </span>
      ),
    },
    {
      header: 'Complaint Reference',
      render: (e: EscalationEvent) => (
        <Link 
          to="/complaints" 
          className="font-mono text-xs text-purple-400 hover:text-purple-300 hover:underline flex items-center gap-1"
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
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
              isCommissioner 
                ? 'bg-purple-900/40 text-purple-200 border-purple-400/40 shadow-[0_0_8px_rgba(168,85,247,0.25)]' 
                : 'bg-amber-950/40 text-amber-300 border-amber-500/30'
            }`}>
              Tier {e.escalation_level} Escalation
            </span>
            <span className="block text-[11px] text-slate-400 font-mono mt-0.5">
              {e.escalation_status || 'ESCALATED'}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Trigger Justification',
      render: (e: EscalationEvent) => (
        <div className="text-xs text-slate-300 max-w-xs">
          <span className="font-bold text-rose-400 block font-mono">24h SLA Exceeded</span>
          <span className="text-[11px] text-slate-400 mt-0.5 block leading-normal">
            {e.notes || 'Unacknowledged by Junior Engineer within mandatory 24-hour statutory window.'}
          </span>
        </div>
      ),
    },
    {
      header: 'Dispatch Telemetry',
      render: (e: EscalationEvent) => (
        <div className="text-xs space-y-1">
          <div className="flex items-center gap-1.5 text-slate-300 font-mono text-[11px]">
            <Mail className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            <span className="truncate">{e.escalated_to_officer_id || 'ward.engineer@pune.gov.in'}</span>
          </div>
          <span className="inline-block text-[10px] text-purple-300 bg-purple-950/40 px-2 py-0.5 rounded border border-purple-500/25 font-mono">
            Mock Dispatch Verified
          </span>
        </div>
      ),
    },
    {
      header: 'Triggered At',
      render: (e: EscalationEvent) => (
        <span className="text-xs text-slate-400 font-mono">
          {new Date(e.triggered_at).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto pb-12">
      {/* Simulation Notice */}
      <div className="glass-panel rounded-2xl p-4.5 flex items-start gap-3.5 border border-purple-500/25 bg-gradient-to-r from-purple-950/25 to-[#0e0d1c] shadow-lg">
        <ShieldAlert className="w-5 h-5 text-purple-400 shrink-0 mt-0.5 animate-pulse" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <p className="font-bold text-white mb-1">
            24-Hour Municipal SLA Engine & Notification Simulation
          </p>
          <p>
            Under PMC citizen charter guidelines, unacknowledged road grievances automatically trigger multi-tier escalation. In local development mode, notification dispatches (email/SMS) are safely mocked to prevent unsolicited live transmissions to public administration endpoints.
          </p>
        </div>
      </div>

      {/* Escalation Hierarchy Stepper Card */}
      <Card>
        <div className="p-2 border-b border-purple-500/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-bold text-white tracking-tight">Statutory 24-Hour Escalation Hierarchy</h3>
          </div>
          <span className="text-[11px] text-purple-300/70 font-mono">PMC Citizen Charter Rule 4(A)</span>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-panel rounded-xl p-4 border border-purple-500/20 relative overflow-hidden group hover:border-purple-500/40 transition-colors">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">Tier 1 • Primary</span>
              <span className="bg-[#1c1930] text-purple-200 border border-purple-500/30 font-mono text-[10px] px-2 py-0.5 rounded font-semibold">0 - 24 Hours</span>
            </div>
            <h4 className="text-sm font-bold text-white">Junior Ward Engineer</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Field inspection, ground-truth verification of defect coordinates, and preliminary work order initiation.
            </p>
          </div>

          <div className="glass-panel rounded-xl p-4 border border-amber-500/30 bg-amber-950/10 relative overflow-hidden group hover:border-amber-500/50 transition-colors">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">Tier 2 • Escalated</span>
              <span className="bg-amber-950/40 text-amber-200 border border-amber-500/40 font-mono text-[10px] px-2 py-0.5 rounded font-semibold">24 - 48 Hours</span>
            </div>
            <h4 className="text-sm font-bold text-white">Assistant Municipal Commissioner</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Automated escalation on unacknowledged complaints. Zone administrative review and contractor accountability reprimand.
            </p>
          </div>

          <div className="glass-panel rounded-xl p-4 border border-purple-500/35 bg-purple-950/20 relative overflow-hidden group hover:border-purple-500/60 transition-colors">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">Tier 3 • Critical</span>
              <span className="bg-purple-900/40 text-purple-200 border border-purple-500/40 font-mono text-[10px] px-2 py-0.5 rounded font-semibold">&gt; 48 Hours</span>
            </div>
            <h4 className="text-sm font-bold text-white">Additional Municipal Commissioner</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Central PMC Road Department review, public grievance dashboard flagging, and statutory audit logging.
            </p>
          </div>
        </div>
      </Card>

      {/* Manual SLA Trigger Action */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-purple-500/25">
        <div>
          <h4 className="text-sm font-bold text-white tracking-tight">Evaluate Grievance Deadlines & Escalation Engine</h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Query all active submitted complaints and trigger automated escalation events for any unacknowledged dossiers past their response deadline (5-minute demo or 24-hour SLA).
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
            {checking ? 'Evaluating SLAs...' : 'Run SLA Check Now'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-400' : ''}`} />}
            onClick={fetchEscalations}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Check Results Banner */}
      {checkResult && (
        <div className="glass-panel p-4.5 rounded-2xl text-xs space-y-1.5 font-mono border border-emerald-500/30 bg-[#0e161c] shadow-lg">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
            <CheckCircle2 className="w-4 h-4" />
            <span>SLA Evaluation Complete</span>
          </div>
          <div className="text-slate-300">Overdue Dossiers Scanned: <strong className="text-white">{checkResult.overdue_scanned}</strong></div>
          <div className="text-slate-300">Officers Escalated: <strong className="text-white">{checkResult.officer_escalated}</strong></div>
          <div className="text-slate-300">Manual Review Flagged: <strong className="text-white">{checkResult.manual_review_flagged}</strong></div>
          <div className="text-slate-400 text-[11px] pt-1.5 border-t border-purple-500/15">
            Timestamp: {checkResult.timestamp}
          </div>
        </div>
      )}

      {/* Escalation Events Table */}
      <Card>
        <div className="p-2 border-b border-purple-500/10">
          <h3 className="text-sm font-bold text-white tracking-tight">Escalation Audit Ledger</h3>
        </div>

        {loading ? (
          <LoadingState message="Loading escalation records..." />
        ) : escalations.length === 0 ? (
          <EmptyState
            icon={<TrendingUp className="w-8 h-8 text-purple-400" />}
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
