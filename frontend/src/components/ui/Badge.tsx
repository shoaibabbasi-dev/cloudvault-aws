import React from 'react';
import { cn } from '../../lib/cn';

type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant = 'neutral', className }: BadgeProps) {
  const styles: Record<BadgeVariant, React.CSSProperties> = {
    neutral: {
      backgroundColor: 'var(--bg-subtle)',
      color: 'var(--text-secondary)',
      border: '1px solid var(--border)',
    },
    accent: {
      backgroundColor: 'var(--accent-subtle)',
      color: 'var(--accent)',
      border: '1px solid var(--accent-border)',
    },
    success: {
      backgroundColor: 'var(--success-bg)',
      color: 'var(--success)',
      border: '1px solid var(--success-border)',
    },
    warning: {
      backgroundColor: 'var(--warning-bg)',
      color: 'var(--warning)',
      border: '1px solid var(--warning-border)',
    },
    danger: {
      backgroundColor: 'var(--danger-bg)',
      color: 'var(--danger)',
      border: '1px solid var(--danger-border)',
    },
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        className,
      )}
      style={styles[variant]}
    >
      {children}
    </span>
  );
}
