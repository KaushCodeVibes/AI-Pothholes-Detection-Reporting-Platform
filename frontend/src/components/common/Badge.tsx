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
  default: 'bg-slate-100 text-slate-800 border-slate-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200',
  purple: 'bg-purple-50 text-purple-700 border-purple-200',
  neutral: 'bg-gray-100 text-gray-700 border-gray-200',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  className = '',
}) => {
  const sizeStyle = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';
  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${variantStyles[variant]} ${sizeStyle} ${className}`}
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
      return <Badge variant="success">{status}</Badge>;
    case 'PROCESSING':
    case 'SUBMITTED':
      return <Badge variant="info">{status}</Badge>;
    case 'APPROVED':
      return <Badge variant="info">{status}</Badge>;
    case 'QUEUED':
    case 'DRAFT':
    case 'PENDING_REVIEW':
      return <Badge variant="default">{status}</Badge>;
    case 'WAITING_FOR_MODEL':
      return (
        <Badge variant="purple" className="animate-pulse">
          ⏳ {status}
        </Badge>
      );
    case 'ESCALATED':
      return <Badge variant="warning">{status}</Badge>;
    case 'ESCALATION_PENDING':
      return <Badge variant="danger">⚠️ {status}</Badge>;
    case 'FAILED':
    case 'REJECTED':
      return <Badge variant="danger">{status}</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};

export const SeverityBadge: React.FC<{ severity: string }> = ({ severity }) => {
  switch (severity.toUpperCase()) {
    case 'CRITICAL':
      return <Badge variant="danger">CRITICAL</Badge>;
    case 'HIGH':
      return <Badge variant="warning">HIGH</Badge>;
    case 'MEDIUM':
      return <Badge variant="info">MEDIUM</Badge>;
    case 'LOW':
    default:
      return <Badge variant="neutral">LOW</Badge>;
  }
};
