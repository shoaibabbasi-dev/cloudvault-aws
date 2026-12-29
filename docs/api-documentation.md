# CloudVault REST API Documentation

Base URL: `http://localhost:4000/api` (dev) or `/api` (production behind Nginx)

Protected endpoints require `Authorization: Bearer <jwt>`.

## System
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Returns DB connectivity and active storage provider (`s3` or `local`) |

## Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register a new account (`name`, `email`, `password`) |
| `POST` | `/auth/login` | Public | Sign in and receive JWT + user profile |
| `POST` | `/auth/logout` | Public | Stateless sign out |
| `POST` | `/auth/forgot-password` | Public | Generate a 1-hour password recovery token |
| `POST` | `/auth/reset-password` | Public | Reset password with valid recovery token |
| `GET` | `/auth/me` | Bearer | Current user profile + active storage provider info |
| `PATCH` | `/auth/profile` | Bearer | Update display name |
| `POST` | `/auth/change-password` | Bearer | Change password after verifying current password |
| `DELETE` | `/auth/account` | Bearer | Delete account and purge all owned storage objects |

## Files
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/files` | Bearer | List files (`search`, `type`, `folderId`, `sort`, `order`, `trashed`, `limit`) |
| `POST` | `/files/upload-url` | Bearer | Validate metadata/quota and issue presigned PUT URL |
| `POST` | `/files/confirm-upload` | Bearer | Verify object exists in storage and finalize DB record |
| `GET` | `/files/:id/download-url` | Bearer | Issue presigned GET URL (`?mode=download` or `?mode=preview`) |
| `PATCH` | `/files/:id` | Bearer | Rename file or move to another folder |
| `POST` | `/files/:id/restore` | Bearer | Restore file from Trash |
| `DELETE` | `/files/:id` | Bearer | Move to Trash (or permanently delete with `?permanent=true`) |
| `DELETE` | `/files/trash/empty` | Bearer | Permanently purge all trashed files from storage & DB |

## Folders
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/folders` | Bearer | List folders (`parentFolderId=root|all|<id>`) |
| `POST` | `/folders` | Bearer | Create folder (nested via `parentFolderId`) |
| `PATCH` | `/folders/:id` | Bearer | Rename or move folder (prevents circular moves) |
| `DELETE` | `/folders/:id` | Bearer | Delete folder (moves contained files safely to root) |

## Sharing
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/shares` | Bearer | List `sharedByMe` and `sharedWithMe` |
| `POST` | `/shares` | Bearer | Create expiring read-only share link |
| `GET` | `/shares/received/:id/access` | Bearer | Access file shared directly with logged-in user email |
| `DELETE` | `/shares/:id` | Bearer | Revoke share link immediately |
| `GET` | `/shares/:token` | Public | Public read-only access for active, unexpired share link |

## Dashboard & Activity
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/dashboard/stats` | Bearer | Storage quota metrics, category breakdown, recent files, activity |
| `GET` | `/activity` | Bearer | Recent audit log entries (`limit`) |
