# CodeSage AI — API Reference

## Overview

- Local API: `http://localhost:4000`
- Production API: `https://codesage-ai-api.onrender.com`
- Request and response bodies use JSON unless an endpoint handles file uploads.
- Protected endpoints use the HTTP-only `codesage_session` cookie.
- Requests that modify data must originate from the configured trusted frontend origin.

## Authentication

| Method | Endpoint         | Description                    | Access        |
| ------ | ---------------- | ------------------------------ | ------------- |
| POST   | `/auth/register` | Register a user                | Public        |
| POST   | `/auth/login`    | Create a session               | Public        |
| GET    | `/auth/me`       | Get the current user           | Authenticated |
| PATCH  | `/auth/name`     | Update the current user's name | Authenticated |
| PATCH  | `/auth/password` | Change password                | Authenticated |
| DELETE | `/auth/account`  | Delete the current account     | Authenticated |
| POST   | `/auth/logout`   | Revoke the current session     | Authenticated |

Registration example:

```json
{
  "name": "Example Developer",
  "email": "user@example.com",
  "password": "StrongPassword123"
}
```

The name must contain 1–100 non-whitespace characters. Passwords must contain 12–128 characters. New accounts receive the `USER` role. The session token is issued through the HTTP-only `codesage_session` cookie; clients should send requests with credentials enabled.

## Projects and files

| Method | Endpoint                         | Description                       |
| ------ | -------------------------------- | --------------------------------- |
| POST   | `/projects`                      | Create a project                  |
| GET    | `/projects`                      | List the current user's projects  |
| GET    | `/projects/:id`                  | Get project details               |
| PATCH  | `/projects/:id`                  | Update a project                  |
| DELETE | `/projects/:id`                  | Delete a project                  |
| GET    | `/projects/:id/files`            | List project files                |
| GET    | `/projects/:id/files/:fileId`    | Get file content and metadata     |
| DELETE | `/projects/:id/files/:fileId`    | Delete a file                     |
| POST   | `/projects/:id/files/paste`      | Create or update a file from text |
| POST   | `/projects/:id/files/upload`     | Upload one text file              |
| POST   | `/projects/:id/files/upload-zip` | Import files from a ZIP archive   |

All project routes require authentication and enforce project ownership.

Create project example:

```json
{
  "name": "My Project",
  "description": "A sample application"
}
```

File constraints:

- Individual source files are limited to 1 MB.
- A project can contain at most 100 files and 10 MB of source content.
- ZIP uploads are limited to 10 MB.
- Binary files and unsupported extensions are rejected.
- The upload field name is `file`. JSON request bodies are accepted up to 2 MB to accommodate the documented source-file limit and request overhead.

## Dashboard

| Method | Endpoint              | Description                                | Access        |
| ------ | --------------------- | ------------------------------------------ | ------------- |
| GET    | `/dashboard/overview` | Get dashboard summary for the current user | Authenticated |

## AI code reviews

| Method | Endpoint                                             | Description               |
| ------ | ---------------------------------------------------- | ------------------------- |
| GET    | `/projects/:projectId/reviews/insights`              | Get review insights       |
| GET    | `/projects/:projectId/reviews/compare?ids=:id1,:id2` | Compare selected reviews  |
| GET    | `/projects/:projectId/reviews`                       | List review history       |
| POST   | `/projects/:projectId/reviews`                       | Queue a new review        |
| GET    | `/projects/:projectId/reviews/jobs/:jobId`           | Get job status and result |
| GET    | `/projects/:projectId/reviews/:reviewId`             | Get a review detail       |

Starting a review is limited to five requests per minute. Review history supports `page` and `limit` query parameters. Page defaults to 1 and limit defaults to 10 (maximum 50).

Review jobs can have these statuses: `QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`, and `CANCELLED`. Jobs left in `PROCESSING` for more than 30 minutes are returned to the queue after an interrupted worker process and use the configured retry limit.

Reviews run against immutable project snapshots. Findings include category, severity, file path, line references, evidence, and suggested improvements.

## AI Project Assistant

| Method | Endpoint                                                                   | Description                |
| ------ | -------------------------------------------------------------------------- | -------------------------- |
| POST   | `/projects/:projectId/ai-assistant/conversations`                          | Create a conversation      |
| GET    | `/projects/:projectId/ai-assistant/conversations`                          | List project conversations |
| GET    | `/projects/:projectId/ai-assistant/conversations/:conversationId/messages` | Get conversation messages  |
| POST   | `/projects/:projectId/ai-assistant/conversations/:conversationId/messages` | Send a message             |

All assistant routes require authentication and project ownership. Message generation is limited to ten requests per minute.

## AI Fix Assistant

| Method | Endpoint                                                           | Description                                 |
| ------ | ------------------------------------------------------------------ | ------------------------------------------- |
| GET    | `/projects/:projectId/reviews/:reviewId/findings/:findingId/fixes` | Get the latest saved proposal for a finding |
| POST   | `/projects/:projectId/reviews/:reviewId/findings/:findingId/fixes` | Generate a fix proposal                     |
| POST   | `/projects/:projectId/fixes/:proposalId/apply`                     | Apply a proposal after explicit approval    |
| POST   | `/projects/:projectId/fixes/:proposalId/reject`                    | Reject a pending proposal                   |

All routes require authentication and ownership of the project containing the review. Proposal generation is limited to five requests per minute. Complete-file proposals are limited to source files of 24,000 characters to reduce the risk of truncated AI output.

Generating a proposal does **not** modify source files. A proposal contains:

- Explanation of why the finding matters
- Potential impact
- Actionable fix instructions
- Change summary
- Complete original and proposed file content for before/after review

Applying a proposal verifies the immutable snapshot hash and current project-file hash. The file update and proposal status transition occur in one serializable transaction, with project file-size limits enforced. If the file changed after the review or proposal generation, the API returns `409 Conflict` and does not overwrite the newer content.

Proposal lifecycle statuses are `PENDING`, `APPLIED`, `REJECTED`, and `STALE`.

## Administration

All admin endpoints require authentication and the `ADMIN` role.

| Method | Endpoint                  | Description                    |
| ------ | ------------------------- | ------------------------------ |
| GET    | `/admin/users`            | Search and list users          |
| GET    | `/admin/users/:id`        | Get user details               |
| PATCH  | `/admin/users/:id/status` | Activate or suspend a user     |
| PATCH  | `/admin/users/:id/role`   | Change a user's role           |
| GET    | `/admin/audit-logs`       | List administrative audit logs |
| GET    | `/admin/overview`         | Get admin dashboard metrics    |
| GET    | `/admin/review-jobs`      | Inspect review jobs            |

User listing supports `search`, `page`, and `limit` parameters. Page defaults to 1 and limit defaults to 20 (maximum 50). User statuses are `ACTIVE` and `SUSPENDED`; roles are `USER` and `ADMIN`.

## Error handling

| Status | Meaning                                         |
| ------ | ----------------------------------------------- |
| 200    | Request successful                              |
| 201    | Resource created                                |
| 400    | Invalid request or validation failure           |
| 401    | Authentication required                         |
| 403    | Insufficient permissions or untrusted origin    |
| 404    | Resource not found                              |
| 409    | Resource conflict, including stale fix proposal |
| 413    | Uploaded file too large                         |
| 429    | Rate limit exceeded                             |
| 500    | Internal server error                           |

## Security notes

- Never expose session cookies, API keys, or database credentials.
- Use HTTPS in production.
- Keep environment files private.
- Admin routes enforce role-based access control.
- Project routes enforce user ownership.
- Authentication uses HTTP-only cookies, not bearer tokens.
