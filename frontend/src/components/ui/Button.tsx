import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  style,
  ...props
}: ButtonProps) {
  const sizeClass =
    size === 'sm'
      ? 'h-8 px-2.5 text-xs gap-1.5'
      : size === 'lg'
        ? 'h-10 px-4 text-sm gap-2'
        : size === 'icon'
          ? 'h-8 w-8 p-0 justify-center'
          : 'h-9 px-3.5 text-sm gap-2';

  const variantStyle: React.CSSProperties =
    variant === 'primary'
      ? {
          backgroundColor: 'var(--accent)',
          color: '#ffffff',
          border: '1px solid transparent',
        }
      : variant === 'danger'
        ? {
            backgroundColor: 'var(--danger)',
            color: '#ffffff',
            border: '1px solid transparent',
          }
        : variant === 'ghost'
          ? {
              backgroundColor: 'transparent',
              color: 'var(--text-secondary)',
              border: '1px solid transparent',
            }
          : {
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            };

  return (
    <button
      type={props.type ?? 'button'}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-95 active:brightness-90',
        sizeClass,
        className,
      )}
      style={{ ...variantStyle, ...style }}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
