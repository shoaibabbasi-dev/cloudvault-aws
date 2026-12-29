import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/Logo';

export function NotFoundPage() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 text-center space-y-4"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <Logo size="sm" />
      <h1 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
        Page not found
      </h1>
      <p className="text-sm max-w-sm" style={{ color: 'var(--text-muted)' }}>
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link to="/">
        <Button variant="primary">Back to CloudVault</Button>
      </Link>
    </div>
  );
}
