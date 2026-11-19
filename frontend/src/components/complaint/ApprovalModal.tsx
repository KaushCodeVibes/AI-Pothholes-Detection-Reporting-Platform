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
        <div className="bg-sky-50 border border-sky-200 rounded-lg p-3 text-sky-950 flex items-start gap-2">
          <Shield className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed">
            Human verification is mandatory before municipal submission. Authorizing transitions this draft to <strong>APPROVED</strong> and unlocks official dispatch to the designated municipal department.
          </p>
        </div>

        {/* Approver Name */}
        <div>
          <label className="block font-semibold text-slate-800 mb-1">
            Authorizing Reviewer / Administrator Identity *
          </label>
          <input
            type="text"
            value={approvedBy}
            onChange={(e) => setApprovedBy(e.target.value)}
            placeholder="e.g. Administrator Sharma"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Jurisdiction */}
        <div>
          <label className="block font-semibold text-slate-800 mb-1">
            Administrative Jurisdiction
          </label>
          <select
            value={jurisdiction}
            onChange={(e) => handleJurisdictionChange(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
          >
            <option value="PUNE_MUNICIPAL_CORP">Pune Municipal Corporation (PMC - Verified Hierarchy)</option>
            <option value="PCMC_MUNICIPAL_CORP">Pimpri Chinchwad Municipal Corporation (PCMC)</option>
            <option value="UNVERIFIED_DISTRICT">Other / Unverified Jurisdiction (Requires Manual Escalation)</option>
          </select>
        </div>

        {/* Designated Officer Info */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2.5">
          <h4 className="font-semibold text-slate-800 flex items-center gap-1.5 text-xs">
            <UserCheck className="w-3.5 h-3.5 text-blue-600" />
            Assigned First-Line Municipal Officer (Level 1)
          </h4>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">Officer ID</label>
              <input
                type="text"
                value={officerId}
                onChange={(e) => setOfficerId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-0.5">Officer Title</label>
              <input
                type="text"
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-0.5">Official Dispatch Email</label>
            <input
              type="email"
              value={officerEmail}
              onChange={(e) => setOfficerEmail(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-800 font-mono"
            />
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
