import React from 'react';

interface CardProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  footer?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  action,
  children,
  className = '',
  footer,
}) => {
  return (
    <div
      className={`glass-panel rounded-xl overflow-hidden transition-all duration-200 ${className}`}
    >
      {(title || subtitle || action) && (
        <div className="px-5 py-4 border-b border-purple-500/10 flex items-center justify-between gap-4 bg-purple-950/10">
          <div>
            {title && (
              <h3 className="font-semibold text-slate-100 text-sm md:text-base tracking-tight">
                {title}
              </h3>
            )}
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
      {footer && (
        <div className="px-5 py-3 bg-purple-950/20 border-t border-purple-500/10 text-xs text-slate-400">
          {footer}
        </div>
      )}
    </div>
  );
};

export const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  trend?: string;
  className?: string;
}> = ({ title, value, subtitle, icon, badge, trend, className = '' }) => {
  return (
    <div
      className={`glass-panel-interactive rounded-xl p-5 flex flex-col justify-between relative overflow-hidden group ${className}`}
    >
      {/* Subtle background ambient glow corner */}
      <div className="absolute -top-12 -right-12 w-28 h-28 bg-purple-600/10 rounded-full blur-2xl pointer-events-none group-hover:bg-purple-600/20 transition-all duration-300" />

      <div className="flex items-start justify-between relative z-10">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-300/70">
            {title}
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tracking-tight font-mono">
              {value}
            </span>
            {badge && <span>{badge}</span>}
          </div>
        </div>
        {icon && (
          <div className="p-2.5 rounded-lg bg-purple-950/40 border border-purple-500/20 text-purple-300 shrink-0 shadow-[0_0_12px_rgba(168,85,247,0.12)] group-hover:border-purple-500/40 group-hover:text-purple-200 transition-colors">
            {icon}
          </div>
        )}
      </div>
      {(subtitle || trend) && (
        <div className="mt-3.5 pt-2.5 border-t border-purple-500/10 flex items-center justify-between text-xs text-slate-400 relative z-10">
          {subtitle && <span className="truncate">{subtitle}</span>}
          {trend && (
            <span className="font-medium text-purple-400 shrink-0 ml-2">{trend}</span>
          )}
        </div>
      )}
    </div>
  );
};
