# CodeSage AI — API Reference

## Overview

Base URL (local):
`http://localhost:4000`

Base URL (production):
`https://codesage-ai-api.onrender.com`

All request and response bodies use JSON unless an endpoint handles file uploads.

## Authentication

CodeSage AI uses cookie-based session authentication.

- Session cookie: `codesage_session`
- Cookie is HTTP-only.
- Production cookies use `Secure` and `SameSite=None`.
- The frontend must send requests with credentials enabled.
- Protected endpoints require a valid, active session.
- Admin endpoints additionally require the `ADMIN` role.

Public endpoints:

- `POST /auth/register`
- `POST /auth/login`

## Authentication Endpoints

| Method | Endpoint         | Description                | Access        |
| ------ | ---------------- | -------------------------- | ------------- |
| POST   | `/auth/register` | Register a new account     | Public        |
| POST   | `/auth/login`    | Log in to an account       | Public        |
| GET    | `/auth/me`       | Get current user details   | Authenticated |
| PATCH  | `/auth/password` | Change account password    | Authenticated |
| DELETE | `/auth/account`  | Delete current account     | Authenticated |
| POST   | `/auth/logout`   | Log out and revoke session | Authenticated |

### Registration

`POST /auth/register`

Creates a new user account.

Example request:

```json
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}

Validation:
- Email must be valid.
- Password must contain 12–128 characters.
- New accounts receive the USER role by default.

Login

POST /auth/login

Authenticates a user and establishes a session.

Example request:
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}

The session is provided through the HTTP-only codesage_session cookie.

```

## Project Endpoints

| Method | Endpoint                         | Description                                  |
| ------ | -------------------------------- | -------------------------------------------- |
| POST   | `/projects`                      | Create a project                             |
| GET    | `/projects`                      | List user projects                           |
| GET    | `/projects/:id`                  | Get project details                          |
| PATCH  | `/projects/:id`                  | Update a project                             |
| DELETE | `/projects/:id`                  | Delete a project                             |
| GET    | `/projects/:id/files`            | List project files                           |
| GET    | `/projects/:id/files/:fileId`    | Get file details                             |
| DELETE | `/projects/:id/files/:fileId`    | Delete a project file                        |
| POST   | `/projects/:id/files/paste`      | Create or update a file using pasted content |
| POST   | `/projects/:id/files/upload`     | Upload a file                                |
| POST   | `/projects/:id/files/upload-zip` | Upload a ZIP archive                         |

All project endpoints require authentication. Users can access only their own projects and files.

### Create Project

`POST /projects`

Example request:

```json
{
  "name": "My Project",
  "description": "A sample application"
}

Update Project
PATCH /projects/:id

Example request:
{
  "name": "Updated Project Name",
  "description": "Updated project description"
}

At least one update field is required.
File Management
File content can be added through the paste endpoint or uploaded using multipart form data.
- Maximum individual file size: 1 MB.
- Maximum ZIP upload size: 10 MB.
- File upload field name: file.
- ZIP uploads use multipart form data.
```

## Code Review Endpoints

| Method | Endpoint                                   | Description                |
| ------ | ------------------------------------------ | -------------------------- |
| GET    | `/projects/:projectId/reviews`             | Get project review history |
| POST   | `/projects/:projectId/reviews`             | Start a new AI code review |
| GET    | `/projects/:projectId/reviews/jobs/:jobId` | Get review job status      |
| GET    | `/projects/:projectId/reviews/:reviewId`   | Get review details         |

All review endpoints require authentication and access to the specified project.

### Start AI Review

`POST /projects/:projectId/reviews`

Starts an asynchronous AI code review for a project.

The review runs as a background job. Use the returned job information to track its progress.

### Review Job Status

`GET /projects/:projectId/reviews/jobs/:jobId`

Retrieves the current status of a review job.

Possible statuses:

- `QUEUED`
- `PROCESSING`
- `COMPLETED`
- `FAILED`
- `CANCELLED`

### Review History

`GET /projects/:projectId/reviews`

Returns review history for the specified project.

Supports pagination:

| Parameter | Description                | Default |
| --------- | -------------------------- | ------- |
| page      | Page number                | 1       |
| limit     | Number of records per page | 10      |

## Admin Endpoints

All admin endpoints require authentication and the `ADMIN` role.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/users` | List and search users |
| GET | `/admin/users/:id` | Get user details |
| PATCH | `/admin/users/:id/status` | Update user account status |
| GET | `/admin/audit-logs` | View administrative audit logs |
| GET | `/admin/overview` | Get admin dashboard overview |
| GET | `/admin/review-jobs` | View review jobs |
| PATCH | `/admin/users/:id/role` | Update user role |

### User Management

`GET /admin/users`

Supported query parameters:

| Parameter | Description | Default |
|---|---|---|
| search | Search users | None |
| page | Page number | 1 |
| limit | Records per page (maximum 50) | 20 |

### Update User Status

`PATCH /admin/users/:id/status`

Allowed status values:

- `ACTIVE`
- `SUSPENDED`

### Update User Role

`PATCH /admin/users/:id/role`

Allowed roles:

- `USER`
- `ADMIN`

### Audit Logs

`GET /admin/audit-logs`

Supports action filtering and pagination.

### Review Job Management

`GET /admin/review-jobs`

Supported statuses:

- `QUEUED`
- `PROCESSING`
- `COMPLETED`
- `FAILED`
- `CANCELLED`

## General Error Handling

The API uses standard HTTP status codes.

| Status | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 400 | Invalid request |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 409 | Resource conflict |
| 413 | Uploaded file too large |
| 429 | Rate limit exceeded |
| 500 | Internal server error |

## Security Notes

- Never expose session cookies or API keys.
- Use HTTPS in production.
- Keep environment files private.
- Admin routes require the ADMIN role.
- Validate request payloads before processing.
- Authentication is handled through HTTP-only cookies, not Bearer tokens.
