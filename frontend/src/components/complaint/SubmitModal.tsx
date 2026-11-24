import React, { useState } from 'react';
import { Send, Clock, ShieldAlert, Sparkles } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { complaintsApi } from '../../api/complaints';
import type { ComplaintSummary, ComplaintDetail } from '../../api/types';

interface SubmitModalProps {
  complaint: ComplaintSummary | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmitted: (updated: ComplaintDetail) => void;
}

export const SubmitModal: React.FC<SubmitModalProps> = ({
  complaint,
  isOpen,
  onClose,
  onSubmitted,
}) => {
  const [workflowMode, setWorkflowMode] = useState<'DEMO_5MIN' | 'STATUTORY_24H'>('DEMO_5MIN');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!complaint) return null;

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const timeoutMinutes = workflowMode === 'DEMO_5MIN' ? 5 : 24 * 60;
      const updated = await complaintsApi.submitComplaint(complaint.complaint_id, timeoutMinutes);
      onSubmitted(updated);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Official dispatch failed.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Official Municipal Submission"
      subtitle={`Authorize dispatch of grievance ${complaint.complaint_id}`}
      maxWidth="md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            isLoading={isSubmitting}
            icon={<Send className="w-4 h-4" />}
          >
            Confirm & Dispatch Complaint
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Escalation Workflow Mode Selection */}
        <div>
          <label className="block font-semibold text-purple-200 mb-2">
            Select Escalation SLA Protocol:
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setWorkflowMode('DEMO_5MIN')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                workflowMode === 'DEMO_5MIN'
                  ? 'border-purple-500 bg-purple-600/20 text-white shadow-[0_0_15px_rgba(168,85,247,0.3)] ring-1 ring-purple-500'
                  : 'border-purple-500/20 bg-[#141224] text-slate-300 hover:bg-purple-950/30'
              }`}
            >
              <div className="font-semibold text-xs flex items-center gap-1.5 text-purple-300">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                5-Minute Demo Response (Active)
              </div>
              <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                Finalized demo workflow: 5-minute persistent response deadline before automatic senior operator escalation.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setWorkflowMode('STATUTORY_24H')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                workflowMode === 'STATUTORY_24H'
                  ? 'border-purple-500 bg-purple-600/20 text-white shadow-[0_0_15px_rgba(168,85,247,0.3)] ring-1 ring-purple-500'
                  : 'border-purple-500/20 bg-[#141224] text-slate-300 hover:bg-purple-950/30'
              }`}
            >
              <div className="font-semibold text-xs flex items-center gap-1.5 text-slate-300">
                <Clock className="w-3.5 h-3.5 text-purple-400" />
                24-Hour Statutory SLA
              </div>
              <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                Standard municipal regulatory framework for production multi-day tracking.
              </p>
            </button>
          </div>
        </div>

        {/* Workflow Timer Details */}
        <div className="bg-purple-950/30 border border-purple-500/25 rounded-xl p-3.5 text-purple-200 flex items-start gap-3">
          <Clock className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-white">
              {workflowMode === 'DEMO_5MIN'
                ? '5-Minute Persistent Response Deadline'
                : '24-Hour Municipal SLA Deadline'}
            </p>
            <p className="text-[11px] text-purple-300/80 mt-0.5 leading-relaxed">
              {workflowMode === 'DEMO_5MIN'
                ? 'Assigned operator is notified immediately upon dispatch. If the operator does not acknowledge within 5 minutes, the grievance is automatically escalated to the senior engineer.'
                : 'Dispatches complaint under formal 24-hour statutory municipal timeline.'}
            </p>
            <p className="mt-1.5 font-mono text-[11px] font-bold text-purple-200 bg-[#141224] border border-purple-500/30 px-2.5 py-1 rounded-lg inline-block">
              {workflowMode === 'DEMO_5MIN'
                ? 'Deadline: submitted_at + 5.0 minutes (UTC)'
                : 'Deadline: submitted_at + 24.0 hours (UTC)'}
            </p>
          </div>
        </div>

        {/* Development Environment Disclosure */}
        <div className="bg-[#151226] border border-purple-500/20 rounded-xl p-3 text-purple-300/80 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed">
            <strong className="text-white">Notification Simulation:</strong> Dispatch will be handled by the <code>MockNotificationProvider</code>. No actual emails will be transmitted to external servers.
          </p>
        </div>

        {/* Complaint Summary Details */}
        <div className="bg-[#141224] border border-purple-500/20 rounded-xl p-3.5 space-y-2">
          <div className="flex justify-between">
            <span className="text-slate-400">Complaint Title:</span>
            <span className="font-semibold text-white truncate max-w-[200px]">{complaint.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Jurisdiction:</span>
            <span className="font-medium text-purple-200">{complaint.jurisdiction || 'Unassigned'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Target Officer:</span>
            <span className="font-medium text-white">{complaint.assigned_officer_name || 'Designated Field Engineer'}</span>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-200 text-xs">
            {errorMessage}
          </div>
        )}
      </div>
    </Modal>
  );
};
