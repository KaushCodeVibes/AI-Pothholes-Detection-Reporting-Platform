import React from 'react';

export type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple'
  | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  default:
    'bg-purple-950/30 text-purple-200 border-purple-500/20 shadow-[0_0_8px_rgba(168,85,247,0.1)]',
  success:
    'bg-emerald-950/40 text-emerald-300 border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.18)]',
  warning:
    'bg-amber-950/40 text-amber-300 border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.18)]',
  danger:
    'bg-rose-950/40 text-rose-300 border-rose-500/30 shadow-[0_0_10px_rgba(244,63,94,0.18)]',
  info:
    'bg-sky-950/40 text-sky-300 border-sky-500/30 shadow-[0_0_10px_rgba(14,165,233,0.18)]',
  purple:
    'bg-purple-900/40 text-purple-200 border-purple-400/40 shadow-[0_0_12px_rgba(168,85,247,0.25)]',
  neutral:
    'bg-slate-900/60 text-slate-300 border-slate-700/40',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  className = '',
}) => {
  const sizeStyle = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border backdrop-blur-xs tracking-tight ${variantStyles[variant]} ${sizeStyle} ${className}`}
    >
      {children}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  switch (status.toUpperCase()) {
    case 'COMPLETED':
    case 'ACKNOWLEDGED':
    case 'RESOLVED':
      return (
        <Badge variant="success">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 shadow-[0_0_6px_#34d399]" />
          {status}
        </Badge>
      );
    case 'PROCESSING':
    case 'SUBMITTED':
      return (
        <Badge variant="info">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mr-1.5 animate-pulse" />
          {status}
        </Badge>
      );
    case 'APPROVED':
      return (
        <Badge variant="purple">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 mr-1.5 shadow-[0_0_6px_#c084fc]" />
          {status}
        </Badge>
      );
    case 'QUEUED':
    case 'DRAFT':
    case 'PENDING_REVIEW':
      return (
        <Badge variant="default">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400/70 mr-1.5" />
          {status}
        </Badge>
      );
    case 'WAITING_FOR_MODEL':
      return (
        <Badge variant="purple" className="animate-pulse">
          ⏳ {status}
        </Badge>
      );
    case 'ESCALATED':
      return (
        <Badge variant="warning">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mr-1.5 animate-pulse" />
          {status}
        </Badge>
      );
    case 'ESCALATION_PENDING':
      return (
        <Badge variant="danger">
          ⚠️ {status}
        </Badge>
      );
    case 'FAILED':
    case 'REJECTED':
      return (
        <Badge variant="danger">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mr-1.5" />
          {status}
        </Badge>
      );
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};

export const SeverityBadge: React.FC<{ severity: string }> = ({ severity }) => {
  switch (severity.toUpperCase()) {
    case 'CRITICAL':
      return (
        <Badge variant="danger">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mr-1.5 animate-ping" />
          CRITICAL
        </Badge>
      );
    case 'HIGH':
      return (
        <Badge variant="warning">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mr-1.5" />
          HIGH
        </Badge>
      );
    case 'MEDIUM':
      return (
        <Badge variant="purple">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 mr-1.5" />
          MEDIUM
        </Badge>
      );
    case 'LOW':
    default:
      return (
        <Badge variant="neutral">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mr-1.5" />
          LOW
        </Badge>
      );
  }
};
