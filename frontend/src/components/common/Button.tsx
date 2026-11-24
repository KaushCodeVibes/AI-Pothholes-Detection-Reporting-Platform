import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  icon?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-purple-600 via-purple-500 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-[0_0_18px_rgba(168,85,247,0.3)] hover:shadow-[0_0_24px_rgba(168,85,247,0.45)] border border-purple-400/30 focus:ring-purple-500 active:scale-[0.98]',
  secondary:
    'bg-[#1a1728] hover:bg-[#25213b] text-purple-200 border border-purple-500/25 shadow-sm hover:border-purple-500/40 focus:ring-purple-500 active:scale-[0.98]',
  danger:
    'bg-rose-600/90 hover:bg-rose-600 text-white shadow-[0_0_16px_rgba(244,63,94,0.3)] border border-rose-500/40 focus:ring-rose-500 active:scale-[0.98]',
  outline:
    'bg-purple-950/20 hover:bg-purple-900/35 text-purple-200 border border-purple-500/30 hover:border-purple-500/50 shadow-sm focus:ring-purple-500 active:scale-[0.98]',
  ghost:
    'bg-transparent hover:bg-purple-950/30 text-slate-300 hover:text-purple-200 border border-transparent focus:ring-purple-500',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-2.5 py-1.5 text-xs rounded-lg font-medium',
  md: 'px-3.5 py-2 text-sm rounded-lg font-medium',
  lg: 'px-4.5 py-2.5 text-base rounded-xl font-medium',
};

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon,
  disabled,
  className = '',
  ...props
}) => {
  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-offset-[#08080c] disabled:opacity-50 disabled:cursor-not-allowed ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <svg
          className="animate-spin -ml-0.5 h-4 w-4 text-current"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          ></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
      ) : icon ? (
        <span className="shrink-0">{icon}</span>
      ) : null}
      {children}
    </button>
  );
};
