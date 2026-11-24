import React from 'react';
import { Inbox } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  actionText?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No records found',
  description = 'There are no active records in the database matching this query.',
  icon,
  actionText,
  onAction,
  className = '',
}) => {
  return (
    <div
      className={`border border-dashed border-purple-500/25 rounded-2xl p-10 text-center flex flex-col items-center justify-center bg-purple-950/10 backdrop-blur-xs relative overflow-hidden ${className}`}
    >
      <div className="p-3.5 bg-purple-900/30 text-purple-300 rounded-2xl mb-3 border border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.15)]">
        {icon || <Inbox className="w-8 h-8 text-purple-400" />}
      </div>
      <h3 className="text-sm md:text-base font-semibold text-slate-100">{title}</h3>
      <p className="text-xs text-slate-400 max-w-sm mt-1 leading-relaxed">{description}</p>
      {actionText && onAction && (
        <div className="mt-4">
          <Button variant="primary" size="sm" onClick={onAction}>
            {actionText}
          </Button>
        </div>
      )}
    </div>
  );
};
