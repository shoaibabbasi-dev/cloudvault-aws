# CloudVault Architecture

## System Overview

CloudVault separates **presentation**, **API/metadata logic**, and **binary object storage** so the application stays secure, scalable, and Free Tier friendly.

```mermaid
flowchart LR
    U["User Browser"] --> N["Nginx Reverse Proxy (EC2)"]
    N --> FE["React + Vite + TS (Static Build)"]
    N --> API["Node.js + Express + TS API (PM2)"]
    API --> RDS["Amazon RDS (PostgreSQL)"]
    API --> CW["Amazon CloudWatch Logs"]
    API --> IAM["EC2 IAM Role (Least Privilege)"]
    API -.->|"Signs short-lived URLs"| S3["Amazon S3 (Private Bucket)"]
    U ==>|"Direct PUT / GET via Presigned URL"| S3
```

## Upload Sequence (Zero File Proxying Through API)
1. User selects a file in the browser.
2. React calls `POST /api/files/upload-url` with filename, MIME type, size, and destination folder.
3. Express validates file type, MIME match, size limit (50 MB), folder ownership, and user storage quota.
4. Backend creates a `PENDING` metadata row in PostgreSQL with a randomized key (`user-{id}/{uuid}.{ext}`).
5. Backend asks AWS SDK v3 (`@aws-sdk/s3-request-presigner`) for a 15-minute presigned `PUT` URL with `AES256` server-side encryption.
6. Browser uploads bytes **directly** to the private S3 bucket using XHR (live progress bar).
7. React calls `POST /api/files/confirm-upload`; backend verifies the object exists via `HeadObject`, marks status `READY`, recalculates `storage_used`, and records an `ActivityLog` entry.

## Database ER Diagram

```mermaid
erDiagram
    USERS ||--o{ FOLDERS : owns
    USERS ||--o{ FILES : owns
    USERS ||--o{ SHARED_FILES : creates
    USERS ||--o{ ACTIVITY_LOGS : generates
    USERS ||--o{ PASSWORD_RESET_TOKENS : requests
    FOLDERS ||--o{ FOLDERS : contains
    FOLDERS ||--o{ FILES : groups
    FILES ||--o{ SHARED_FILES : shared_via
    FILES ||--o{ ACTIVITY_LOGS : referenced_by

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        bigint storage_used
        bigint storage_quota
        timestamp created_at
    }
    FOLDERS {
        int id PK
        int user_id FK
        string folder_name
        int parent_folder_id FK
        timestamp created_at
    }
    FILES {
        int id PK
        int user_id FK
        string filename
        string s3_key UK
        string file_type
        string mime_type
        bigint file_size
        int folder_id FK
        enum status
        timestamp deleted_at
        timestamp uploaded_at
    }
    SHARED_FILES {
        int id PK
        int file_id FK
        int owner_id FK
        string token_hash UK
        string token_prefix
        string recipient_email
        timestamp expires_at
        boolean is_active
        int access_count
    }
    ACTIVITY_LOGS {
        int id PK
        int user_id FK
        string action
        string description
        int file_id FK
        timestamp created_at
    }
```

## Security Controls
- **Private S3 bucket** with Block Public Access and SSE-S3 encryption.
- **No hardcoded credentials** on EC2 (uses IAM Role).
- **Ownership isolation** enforced on every file, folder, and share route.
- **Password hashing** with `bcryptjs` (12 salt rounds).
- **JWT auth**, `helmet` headers, scoped `CORS`, `express-rate-limit`, `zod` validation.
- **Share tokens hashed** with SHA-256; plaintext token returned only once on creation.
