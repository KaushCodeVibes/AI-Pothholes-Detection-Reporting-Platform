import React, { useEffect, useState } from 'react';
import { Clock, ArrowRight, User } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/Badge';
import { complaintsApi } from '../../api/complaints';
import type { ComplaintAuditLog } from '../../api/types';

interface AuditHistoryModalProps {
  complaintId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export const AuditHistoryModal: React.FC<AuditHistoryModalProps> = ({
  complaintId,
  isOpen,
  onClose,
}) => {
  const [history, setHistory] = useState<ComplaintAuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && complaintId) {
      setIsLoading(true);
      setErrorMessage(null);
      complaintsApi
        .getComplaintHistory(complaintId)
        .then((data) => setHistory(data))
        .catch((err) => setErrorMessage(err.message || 'Failed to load audit history.'))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, complaintId]);

  if (!complaintId) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Complaint Audit Trail"
      subtitle={`Chronological state transitions for ${complaintId}`}
      maxWidth="lg"
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4 text-xs">
        {isLoading ? (
          <div className="py-8 text-center text-slate-500">Loading audit history...</div>
        ) : errorMessage ? (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800">
            {errorMessage}
          </div>
        ) : history.length === 0 ? (
          <div className="py-8 text-center text-slate-400">No audit records found.</div>
        ) : (
          <div className="relative border-l-2 border-slate-200 ml-3 pl-4 space-y-6">
            {history.map((item, idx) => (
              <div key={item.id || idx} className="relative group">
                {/* Dot */}
                <div className="absolute -left-[23px] top-0.5 w-3 h-3 rounded-full bg-blue-600 border-2 border-white shadow-xs"></div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 uppercase tracking-wider text-[11px]">
                      {item.action}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    {item.from_status ? (
                      <>
                        <StatusBadge status={item.from_status} />
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </>
                    ) : null}
                    <StatusBadge status={item.to_status} />
                  </div>

                  {item.details && (
                    <p className="text-[11px] text-slate-600 leading-normal bg-white p-2 rounded border border-slate-100">
                      {item.details}
                    </p>
                  )}

                  <div className="text-[10px] text-slate-400 flex items-center gap-1 pt-0.5">
                    <User className="w-3 h-3" />
                    <span>Actor: <strong className="text-slate-600">{item.actor}</strong></span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};

