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
          <div className="py-8 text-center text-purple-300 font-mono animate-pulse">Loading audit history...</div>
        ) : errorMessage ? (
          <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-200">
            {errorMessage}
          </div>
        ) : history.length === 0 ? (
          <div className="py-8 text-center text-slate-400">No audit records found.</div>
        ) : (
          <div className="relative border-l-2 border-purple-500/25 ml-3 pl-4 space-y-6">
            {history.map((item, idx) => (
              <div key={item.id || idx} className="relative group">
                {/* Dot */}
                <div className="absolute -left-[23px] top-1 w-3.5 h-3.5 rounded-full bg-purple-600 border-2 border-[#0f0e1c] shadow-[0_0_8px_#c084fc]" />

                <div className="bg-[#141224] border border-purple-500/20 rounded-xl p-3.5 space-y-2.5 shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white uppercase tracking-wider text-[11px] font-mono">
                      {item.action}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3 text-purple-400" />
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    {item.from_status ? (
                      <>
                        <StatusBadge status={item.from_status} />
                        <ArrowRight className="w-3.5 h-3.5 text-purple-400" />
                      </>
                    ) : null}
                    <StatusBadge status={item.to_status} />
                  </div>

                  {item.details && (
                    <p className="text-[11px] text-purple-200/90 leading-normal bg-[#0c0b16] p-2.5 rounded-lg border border-purple-500/15 font-mono">
                      {item.details}
                    </p>
                  )}

                  <div className="text-[10px] text-slate-400 flex items-center gap-1.5 pt-0.5">
                    <User className="w-3 h-3 text-purple-400" />
                    <span>Actor: <strong className="text-white font-mono">{item.actor}</strong></span>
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
