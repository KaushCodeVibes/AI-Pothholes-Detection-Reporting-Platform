import React, { useState } from 'react';
import { XCircle, AlertTriangle } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { complaintsApi } from '../../api/complaints';
import type { ComplaintSummary, ComplaintDetail } from '../../api/types';

interface RejectionModalProps {
  complaint: ComplaintSummary | null;
  isOpen: boolean;
  onClose: () => void;
  onRejected: (updated: ComplaintDetail) => void;
}

export const RejectionModal: React.FC<RejectionModalProps> = ({
  complaint,
  isOpen,
  onClose,
  onRejected,
}) => {
  const [rejectedBy, setRejectedBy] = useState('Administrative Reviewer');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!complaint) return null;

  const handleReject = async () => {
    if (!rejectedBy.trim()) {
      setErrorMessage('Rejecting authority identity is required.');
      return;
    }
    if (!reason.trim() || reason.trim().length < 5) {
      setErrorMessage('A mandatory rejection justification (minimum 5 characters) is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const updated = await complaintsApi.rejectComplaint(complaint.complaint_id, {
        rejected_by: rejectedBy.trim(),
        reason: reason.trim(),
      });
      onRejected(updated);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Rejection failed.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reject Defect Grievance"
      subtitle={`Permanently reject complaint ${complaint.complaint_id}`}
      maxWidth="md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleReject}
            isLoading={isSubmitting}
            icon={<XCircle className="w-4 h-4" />}
          >
            Confirm Rejection (REJECTED)
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="bg-rose-950/40 border border-rose-500/30 rounded-xl p-3.5 text-rose-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed">
            Rejection is an administrative decision recorded permanently in the complaint audit trail. A valid, documented reason is mandatory.
          </p>
        </div>

        <div>
          <label className="block font-semibold text-purple-200 mb-1.5">
            Rejecting Authority Identity *
          </label>
          <input
            type="text"
            value={rejectedBy}
            onChange={(e) => setRejectedBy(e.target.value)}
            placeholder="e.g. Supervisor Patil"
            className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
          />
        </div>

        <div>
          <label className="block font-semibold text-purple-200 mb-1.5">
            Mandatory Rejection Justification *
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Surface artifact was determined to be a manhole shadow, not a structural road cavity."
            className="w-full bg-[#121021] border border-purple-500/25 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
          />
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
