import React, { useState } from 'react';
import { CheckCircle2, UserCheck, Shield } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { complaintsApi } from '../../api/complaints';
import type { ComplaintSummary, ComplaintDetail } from '../../api/types';

interface ApprovalModalProps {
  complaint: ComplaintSummary | null;
  isOpen: boolean;
  onClose: () => void;
  onApproved: (updated: ComplaintDetail) => void;
}

export const ApprovalModal: React.FC<ApprovalModalProps> = ({
  complaint,
  isOpen,
  onClose,
  onApproved,
}) => {
  const [approvedBy, setApprovedBy] = useState('Senior Roads Inspector');
  const [jurisdiction, setJurisdiction] = useState('PUNE_MUNICIPAL_CORP');
  const [officerId, setOfficerId] = useState('OFF_PUNE_01');
  const [officerName, setOfficerName] = useState('Junior Road Engineer');
  const [officerEmail, setOfficerEmail] = useState('junior.engineer@pune.gov.in');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!complaint) return null;

  const handleJurisdictionChange = (jur: string) => {
    setJurisdiction(jur);
    if (jur === 'PUNE_MUNICIPAL_CORP') {
      setOfficerId('OFF_PUNE_01');
      setOfficerName('Junior Road Engineer');
      setOfficerEmail('junior.engineer@pune.gov.in');
    } else {
      setOfficerId('');
      setOfficerName('');
      setOfficerEmail('');
    }
  };

  const handleApprove = async () => {
    if (!approvedBy.trim()) {
      setErrorMessage('Approving authority identity is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const updated = await complaintsApi.approveComplaint(complaint.complaint_id, {
        approved_by: approvedBy.trim(),
        jurisdiction: jurisdiction || undefined,
        assigned_officer_id: officerId || undefined,
        assigned_officer_name: officerName || undefined,
        assigned_officer_email: officerEmail || undefined,
      });
      onApproved(updated);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Approval failed.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Administrative Grievance Review & Approval"
      subtitle={`Verify and approve defect complaint ${complaint.complaint_id}`}
      maxWidth="lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleApprove}
            isLoading={isSubmitting}
            icon={<CheckCircle2 className="w-4 h-4" />}
          >
            Authorize Complaint (APPROVED)
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Policy notice */}
        <div className="bg-purple-950/30 border border-purple-500/25 rounded-xl p-3.5 text-purple-200 flex items-start gap-2.5">
          <Shield className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed text-purple-300/80">
            Human verification is mandatory before municipal submission. Authorizing transitions this draft to <strong className="text-white">APPROVED</strong> and unlocks official dispatch to the designated municipal department.
          </p>
        </div>

        {/* Approver Name */}
        <div>
          <label className="block font-semibold text-purple-200 mb-1.5">
            Authorizing Reviewer / Administrator Identity *
          </label>
          <input
            type="text"
            value={approvedBy}
            onChange={(e) => setApprovedBy(e.target.value)}
            placeholder="e.g. Administrator Sharma"
            className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
          />
        </div>

        {/* Jurisdiction */}
        <div>
          <label className="block font-semibold text-purple-200 mb-1.5">
            Administrative Jurisdiction
          </label>
          <select
            value={jurisdiction}
            onChange={(e) => handleJurisdictionChange(e.target.value)}
            className="w-full bg-[#121021] border border-purple-500/25 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 font-medium"
          >
            <option value="PUNE_MUNICIPAL_CORP">Pune Municipal Corporation (PMC - Verified Hierarchy)</option>
            <option value="PCMC_MUNICIPAL_CORP">Pimpri Chinchwad Municipal Corporation (PCMC)</option>
            <option value="UNVERIFIED_DISTRICT">Other / Unverified Jurisdiction (Requires Manual Escalation)</option>
          </select>
        </div>

        {/* Designated Officer Info */}
        <div className="bg-[#141224] border border-purple-500/20 rounded-xl p-4 space-y-3">
          <h4 className="font-semibold text-white flex items-center gap-2 text-xs">
            <UserCheck className="w-3.5 h-3.5 text-purple-400" />
            Assigned First-Line Municipal Officer (Level 1)
          </h4>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1 font-mono">Officer ID</label>
              <input
                type="text"
                value={officerId}
                onChange={(e) => setOfficerId(e.target.value)}
                className="w-full bg-[#0d0c18] border border-purple-500/25 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1 font-mono">Officer Title</label>
              <input
                type="text"
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                className="w-full bg-[#0d0c18] border border-purple-500/25 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1 font-mono">Official Dispatch Email</label>
            <input
              type="email"
              value={officerEmail}
              onChange={(e) => setOfficerEmail(e.target.value)}
              className="w-full bg-[#0d0c18] border border-purple-500/25 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
            />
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
