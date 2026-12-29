import { cn } from '../lib/cn';

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md';
}

export function Logo({ className, showWordmark = true, size = 'md' }: LogoProps) {
  const dim = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-[15px]' : 'text-base';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(dim, 'flex items-center justify-center rounded-md shrink-0')}
        style={{ backgroundColor: 'var(--accent)', color: '#ffffff' }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M7.5 17.5h9.25a3.75 3.75 0 0 0 .45-7.47A5.25 5.25 0 0 0 7.1 9.05 3.75 3.75 0 0 0 7.5 17.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <rect
            x="10.25"
            y="12.2"
            width="3.5"
            height="3"
            rx="0.7"
            fill="currentColor"
          />
        </svg>
      </div>
      {showWordmark && (
        <span
          className={cn(textSize, 'font-semibold tracking-tight')}
          style={{ color: 'var(--text-primary)' }}
        >
          CloudVault
        </span>
      )}
    </div>
  );
}
