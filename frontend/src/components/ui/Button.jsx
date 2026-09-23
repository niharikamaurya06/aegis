import React from 'react';
import { Loader2 } from 'lucide-react';

export default function Button({
  children,
  onClick,
  variant = 'primary', // 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size = 'md', // 'sm' | 'md' | 'lg'
  disabled = false,
  loading = false,
  icon: Icon,
  className = '',
  type = 'button'
}) {
  const baseStyles = "inline-flex items-center justify-center font-medium rounded-lg transition-all focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]";
  
  const sizeStyles = {
    sm: "px-3 py-1.5 text-xs gap-1.5 min-h-[36px]",
    md: "px-4 py-2 text-xs gap-2 min-h-[44px]",
    lg: "px-5 py-2.5 text-sm gap-2 min-h-[48px]"
  };

  const variantStyles = {
    primary: "btn-primary text-white shadow-sm",
    secondary: "bg-[#151B2B] text-[#F8FAFC] hover:bg-[#1F2937] border border-[rgba(255,255,255,0.08)]",
    outline: "bg-transparent text-[#F8FAFC] hover:bg-[#111827] border border-[rgba(255,255,255,0.12)]",
    ghost: "bg-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#111827]",
    danger: "bg-[#F87171] hover:bg-[#EF4444] text-white shadow-sm"
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : Icon ? (
        <Icon className="w-4 h-4 text-current" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
