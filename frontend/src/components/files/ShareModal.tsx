import React, { useState } from 'react';
import { Copy, Check, Link2, ShieldCheck } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import type { CreatedShareResponse, FileItem } from '../../types';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  file: FileItem | null;
  onCreated?: (share: CreatedShareResponse) => void;
}

const EXPIRY_OPTIONS = [
  { label: '1 hour', hours: 1 },
  { label: '24 hours', hours: 24 },
  { label: '7 days', hours: 168 },
  { label: '30 days', hours: 720 },
];

export function ShareModal({ open, onClose, file, onCreated }: ShareModalProps) {
  const { showToast } = useToast();
  const [hours, setHours] = useState(24);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [label, setLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CreatedShareResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetAndClose = () => {
    setCreated(null);
    setRecipientEmail('');
    setLabel('');
    setHours(24);
    setCopied(false);
    setError(null);
    onClose();
  };

  if (!file) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.createShare({
        fileId: file.id,
        expiresInHours: hours,
        recipientEmail: recipientEmail.trim() || undefined,
        label: label.trim() || undefined,
      });
      setCreated(res.share);
      onCreated?.(res.share);
      showToast('Temporary share link created', 'success');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create share link');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!created) return;
    await navigator.clipboard.writeText(created.shareUrl);
    setCopied(true);
    showToast('Share link copied to clipboard', 'success');
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title="Share file"
      description={file.filename}
      maxWidth="md"
    >
      {!created ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Link expiration
            </label>
            <div className="grid grid-cols-4 gap-2">
              {EXPIRY_OPTIONS.map((opt) => (
                <button
                  key={opt.hours}
                  type="button"
                  onClick={() => setHours(opt.hours)}
                  className="h-9 rounded-md text-xs font-medium transition-colors cursor-pointer"
                  style={
                    hours === opt.hours
                      ? {
                          backgroundColor: 'var(--accent-subtle)',
                          color: 'var(--accent)',
                          border: '1px solid var(--accent-border)',
                        }
                      : {
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-strong)',
                        }
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Recipient email (optional)"
            type="email"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="classmate@university.edu"
            hint="If provided, it also appears in their Shared With Me tab."
          />

          <Input
            label="Note or label (optional)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Lab 4 submission PDF"
          />

          <div
            className="flex items-start gap-2 rounded-md px-3 py-2.5 text-xs"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border)',
              color: 'var(--text-secondary)',
            }}
          >
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--success)' }} />
            <span>
              Read-only access. Your storage bucket stays private; links serve short-lived
              presigned URLs and can be revoked anytime from Shared.
            </span>
          </div>

          {error && (
            <p className="text-xs" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={resetAndClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              <Link2 className="h-3.5 w-3.5" />
              Create share link
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div
            className="rounded-md px-3 py-2.5 text-xs"
            style={{
              backgroundColor: 'var(--success-bg)',
              border: '1px solid var(--success-border)',
              color: 'var(--success)',
            }}
          >
            Link generated. Copy it now — for security, CloudVault only stores a SHA-256 hash of
            the token.
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Shareable link
            </label>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={created.shareUrl}
                className="flex-1 h-9 rounded-md px-3 text-xs font-mono"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              />
              <Button variant="primary" size="md" onClick={handleCopy}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>

          <div
            className="rounded-md px-3 py-2.5 text-xs space-y-1"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border)',
              color: 'var(--text-secondary)',
            }}
          >
            <div className="flex justify-between">
              <span>Expires</span>
              <span className="font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                {formatDateTime(created.expiresAt)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Access level</span>
              <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                Read-only
              </span>
            </div>
            {created.recipientEmail && (
              <div className="flex justify-between">
                <span>Recipient</span>
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                  {created.recipientEmail}
                </span>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-1">
            <Button variant="secondary" onClick={resetAndClose}>
              Done
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
