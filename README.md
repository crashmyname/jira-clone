# Jira Clone API (Express 5 + MySQL + Knex)

## Setup
    npm install
    cp .env.example .env      # isi kredensial MySQL
    # buat database: CREATE DATABASE jira_clone CHARACTER SET utf8mb4;
    npm run migrate
    npm run dev

User pertama yang register otomatis menjadi admin. Semua endpoint (kecuali /api/auth/register & login) butuh header `Authorization: Bearer <token>`.

## Endpoint utama
- Auth: POST /api/auth/register, /login; GET/PUT /api/auth/me; GET /api/auth/users
- Project: GET/POST /api/projects; GET/PUT/DELETE /api/projects/:projectId
  - /members, /statuses, /labels, /sprints (+ /start, /complete), /board, /reports/summary
- Issue: GET /api/issues?project_id=&status_id=&assignee_id=me&type=&priority=&sprint_id=backlog&label_id=&q=&page=
  - POST /api/issues, GET /api/issues/:id, GET /api/issues/key/PROJ-1, PUT /api/issues/:id, PATCH /api/issues/:id/move, DELETE
  - /comments, /attachments (multipart field `file`), /worklogs, /watch, /links, /activity
- Notifications: GET /api/notifications, POST /:id/read, POST /read-all
