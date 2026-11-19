import React, { useState } from 'react';
import { Send, Clock, ShieldAlert } from 'lucide-react';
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!complaint) return null;

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const updated = await complaintsApi.submitComplaint(complaint.complaint_id);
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
        {/* Explanation of 24h SLA countdown */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-blue-950 flex items-start gap-2.5">
          <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-blue-950">24-Hour SLA Acknowledgement Countdown</p>
            <p className="text-[11px] text-blue-800 mt-0.5 leading-relaxed">
              Official submission permanently locks the complaint in <strong>SUBMITTED</strong> status and initializes the strict 24-hour SLA timer:
            </p>
            <p className="mt-1 font-mono text-[11px] font-bold text-blue-900 bg-white/70 px-2 py-1 rounded inline-block">
              Deadline: submitted_at + 24.0 hours (UTC)
            </p>
          </div>
        </div>

        {/* Development Environment Disclosure */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-900 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed">
            <strong>Notification Simulation:</strong> In this development mode, the dispatch will be handled by the <code>MockNotificationProvider</code>. No actual emails will be transmitted to municipal personnel.
          </p>
        </div>

        {/* Complaint Summary Details */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-500">Complaint Title:</span>
            <span className="font-semibold text-slate-800 truncate max-w-[200px]">{complaint.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Jurisdiction:</span>
            <span className="font-medium text-slate-800">{complaint.jurisdiction || 'Unassigned'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Target Officer:</span>
            <span className="font-medium text-slate-800">{complaint.assigned_officer_name || 'Unassigned'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Defect Observation:</span>
            <span className="font-mono text-slate-700">{complaint.observation_id}</span>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs">
            {errorMessage}
          </div>
        )}
      </div>
    </Modal>
  );
};

