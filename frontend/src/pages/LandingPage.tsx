import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Share2,
  FolderKanban,
  ArrowRight,
  Cloud,
  Sun,
  Moon,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { Button } from '../components/ui/Button';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Top navigation */}
      <header
        className="sticky top-0 z-20 h-15 flex items-center"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="w-full max-w-[1140px] mx-auto px-5 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="h-8 w-8 rounded-md flex items-center justify-center cursor-pointer"
              style={{
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--bg-surface)',
              }}
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            {user ? (
              <Link to="/dashboard">
                <Button variant="primary" size="sm">
                  Open dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Get started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="w-full max-w-[1140px] mx-auto px-5 pt-16 pb-14 lg:pt-24 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div
                className="inline-flex items-center gap-2 rounded-md px-2.5 py-1 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--accent-subtle)',
                  color: 'var(--accent)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                <Cloud className="h-3.5 w-3.5" />
                Built on AWS S3 &amp; PostgreSQL
              </div>

              <h1
                className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight leading-[1.15]"
                style={{ color: 'var(--text-primary)' }}
              >
                Private cloud file storage, engineered for clarity and control.
              </h1>

              <p
                className="text-base leading-relaxed max-w-lg"
                style={{ color: 'var(--text-secondary)' }}
              >
                Upload directly to a private Amazon S3 bucket using short-lived presigned URLs,
                organize documents into nested folders, and share read-only expiring links without
                ever exposing your bucket.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to={user ? '/dashboard' : '/register'}>
                  <Button variant="primary" size="lg">
                    {user ? 'Go to Dashboard' : 'Create free account'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="secondary" size="lg">
                    Sign in
                  </Button>
                </Link>
              </div>

              <div
                className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                <span>Private S3 buckets</span>
                <span>•</span>
                <span>AES-256 encryption at rest</span>
                <span>•</span>
                <span>50 MB uploads</span>
              </div>
            </div>

            {/* Clean architectural preview mockup (restrained, flat, hairline borders) */}
            <div className="lg:col-span-6">
              <div className="surface rounded-lg overflow-hidden shadow-sm">
                <div
                  className="flex items-center justify-between px-4 py-2.5 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderBottom: '1px solid var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                    My Files / Semester Project
                  </span>
                  <span className="font-mono text-[11px]">s3://private-bucket</span>
                </div>

                <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {[
                    {
                      icon: FileText,
                      color: '#b91c1c',
                      bg: 'rgba(185, 28, 28, 0.08)',
                      name: 'CloudVault_Architecture_Report.pdf',
                      meta: '2.4 MB · Presigned GET',
                    },
                    {
                      icon: FileSpreadsheet,
                      color: '#15803d',
                      bg: 'rgba(21, 128, 61, 0.09)',
                      name: 'AWS_FreeTier_Budget_Plan.xlsx',
                      meta: '340 KB · Read-only link',
                    },
                    {
                      icon: ImageIcon,
                      color: '#0f766e',
                      bg: 'rgba(15, 118, 110, 0.09)',
                      name: 'VPC_Subnet_Diagram.png',
                      meta: '1.1 MB · Private prefix',
                    },
                  ].map((item) => (
                    <div key={item.name} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-9 w-9 rounded-md flex items-center justify-center shrink-0"
                          style={{ backgroundColor: item.bg, color: item.color }}
                        >
                          <item.icon className="h-4 w-4" strokeWidth={1.8} />
                        </div>
                        <div className="min-w-0">
                          <p
                            className="text-sm font-medium truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {item.name}
                          </p>
                          <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                            {item.meta}
                          </p>
                        </div>
                      </div>
                      <span
                        className="text-[11px] font-medium px-2 py-0.5 rounded shrink-0"
                        style={{
                          backgroundColor: 'var(--success-bg)',
                          color: 'var(--success)',
                          border: '1px solid var(--success-border)',
                        }}
                      >
                        Encrypted
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  className="px-4 py-3 flex items-center justify-between text-xs"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderTop: '1px solid var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <span>Storage quota: 3.8 MB / 500 MB</span>
                  <div
                    className="w-28 h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: '12%', backgroundColor: 'var(--accent)' }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature grid */}
        <section
          className="w-full py-14"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderTop: '1px solid var(--border)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div className="max-w-[1140px] mx-auto px-5">
            <div className="max-w-xl mb-10">
              <h2
                className="text-xl font-semibold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                Designed around real cloud security practices
              </h2>
              <p className="text-sm mt-1.5" style={{ color: 'var(--text-secondary)' }}>
                Every layer separates metadata, identity, and binary object storage cleanly.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Private by default',
                  body: 'All S3 buckets block public access. Files transfer exclusively through short-lived presigned URLs.',
                },
                {
                  icon: Lock,
                  title: 'Isolated user spaces',
                  body: 'JWT authentication, bcrypt hashing, and user-scoped object prefixes enforce strict ownership checks.',
                },
                {
                  icon: FolderKanban,
                  title: 'Folders, search & Trash',
                  body: 'Organize nested folders, filter by file category, preview documents inline, and recover deleted files.',
                },
                {
                  icon: Share2,
                  title: 'Expiring share links',
                  body: 'Create revocable read-only links backed by SHA-256 token hashes with automatic expiry enforcement.',
                },
              ].map(({ icon: Icon, title, body }) => (
                <div
                  key={title}
                  className="rounded-lg p-5 space-y-2.5"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div
                    className="h-8 w-8 rounded-md flex items-center justify-center"
                    style={{
                      backgroundColor: 'var(--accent-subtle)',
                      color: 'var(--accent)',
                    }}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.85} />
                  </div>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {title}
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture strip */}
        <section className="max-w-[1140px] mx-auto px-5 py-14">
          <div
            className="surface rounded-lg p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                Cloud stack powering CloudVault
              </h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                React + TypeScript frontend · Express + TypeScript API · PostgreSQL (AWS RDS) ·
                Amazon S3 · IAM · CloudWatch
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {['Amazon S3', 'RDS PostgreSQL', 'EC2 + IAM', 'CloudWatch'].map((item) => (
                <span
                  key={item}
                  className="text-xs font-mono px-2.5 py-1 rounded-md"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer
        className="py-6 text-xs"
        style={{
          borderTop: '1px solid var(--border)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="max-w-[1140px] mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>CloudVault — Secure Cloud-Based File Storage System</span>
          <span>University Cloud Computing Project · AWS Integration</span>
        </div>
      </footer>
    </div>
  );
}
