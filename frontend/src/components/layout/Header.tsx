import React from 'react';
import { RefreshCw, Activity, HelpCircle } from 'lucide-react';
import { Button } from '../common/Button';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  actions?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  onRefresh,
  isRefreshing = false,
  actions,
}) => {
  return (
    <header className="bg-[#0b0a14]/85 backdrop-blur-xl border-b border-purple-500/15 px-6 py-4 flex items-center justify-between sticky top-0 z-20 shadow-md">
      <div>
        <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
          {title}
        </h2>
        {subtitle && <p className="text-xs text-purple-300/70 mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            isLoading={isRefreshing}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-purple-400' : ''}`} />}
          >
            Refresh
          </Button>
        )}
        {actions}
        <div className="h-6 w-px bg-purple-500/20 mx-1 hidden sm:block"></div>
        <div className="hidden sm:flex items-center gap-2 text-xs text-purple-200 bg-purple-950/30 border border-purple-500/20 px-3 py-1.5 rounded-xl shadow-inner">
          <Activity className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
          <span className="font-medium">Pune Municipal Corporation</span>
        </div>
        <a
          href="https://github.com/kaustubh3271/AI-Pothole-Detection-Platform"
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 text-purple-300/60 hover:text-white rounded-xl hover:bg-purple-900/30 transition-all border border-transparent hover:border-purple-500/20 cursor-pointer"
          title="System Documentation & Architecture"
        >
          <HelpCircle className="w-4 h-4" />
        </a>
      </div>
    </header>
  );
};
