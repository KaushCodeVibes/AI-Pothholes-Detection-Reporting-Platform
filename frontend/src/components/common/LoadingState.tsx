import React from 'react';

interface LoadingStateProps {
  message?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ message = 'Loading data...' }) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-slate-400">
      <div className="relative mb-3.5">
        <div className="w-10 h-10 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
        <div className="absolute inset-0 rounded-full blur-md bg-purple-500/20" />
      </div>
      <span className="text-xs font-medium text-purple-200 tracking-wide font-mono animate-pulse">
        {message}
      </span>
    </div>
  );
};
export default LoadingState;
