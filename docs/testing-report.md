# CloudVault Testing Report

## Automated Test Suite (`backend/tests/cloudvault.test.ts`)
Run with:
```bash
npm --prefix backend test
```

### Coverage
1. **File Validation** — allowed extensions (`pdf`, `docx`, etc.), MIME mismatch rejection, unsupported extension rejection, oversized file rejection (>50 MB), path sanitization, safe `Content-Disposition` headers.
2. **Security & Crypto** — randomized user-prefixed S3 keys (`user-{id}/{uuid}.{ext}`), SHA-256 token hashing, constant-time signature comparison, JWT sign/verify.
3. **Storage Signature Safety** — HMAC upload/download signature verification, method/key mismatch rejection, expiration enforcement, directory traversal blocking.
4. **HTTP API Guards** — 401 on unauthenticated access to `/api/files`, `/api/folders`, `/api/dashboard/stats`, `/api/auth/me`; 400 validation errors on malformed registration payloads; 400 on short share tokens; 404 JSON on unknown routes.

## Manual Demo Test Checklist
| Test Case | Expected Result |
|---|---|
| Register a new user | Account created, redirected to dashboard |
| Login with wrong password | Inline error displayed |
| Upload PDF | Direct presigned upload completes; object exists in private S3 bucket under `user-{id}/` |
| Download & Preview file | Temporary presigned GET URL opens or downloads the exact file |
| Rename file / Create folder / Move file | Changes persist in PostgreSQL |
| Search & filter | Matching files appear across folders |
| Trash → Restore → Empty Trash | Soft-delete hides file & revokes shares; permanent delete removes object from S3 and frees quota |
| Expiring share link | Public `/share/:token` works while active; returns 410 Gone after revoke or expiry |
| User isolation | User B cannot access User A's files, folders, or download URLs (403 Forbidden) |
| Oversized file (>50 MB) | Rejected by backend before generating upload URL (413) |
