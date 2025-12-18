# Article App — Backend

Node.js + Express backend for article management with versioning and authentication.

## Features

- **Article Versioning** — each edit creates a new version, old versions are read-only
- **JWT Authentication** — user registration and login
- **CRUD Operations** — create, read, update, and delete articles
- **Workspaces** — organize articles by workspace
- **Comments** — add comments to articles
- **Attachments** — upload files to articles
- **WebSocket** — real-time notifications about changes

## Technologies

- Node.js + Express
- PostgreSQL + Sequelize ORM
- JWT for authentication
- bcrypt for password hashing
- Multer for file uploads
- WebSocket for real-time updates

## Installation

1. Install dependencies:
```bash
npm install
```

2. Configure database in `config/config.json` or via environment variables

3. Run migrations:
```bash
npm run migrate
```

4. Create `.env` file (optional):
```
JWT_SECRET=your-secret-key-here
```

## Usage

```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

Server will run on `http://localhost:4000`

## API Endpoints

### Authentication

- `POST /auth/register` — register new user
- `POST /auth/login` — user login

### Articles (require authentication)

- `GET /articles` — get all articles
- `GET /articles/:id` — get article (latest version)
- `GET /articles/:id?version=X` — get specific version of article
- `GET /articles/:id/versions` — get all versions of article
- `POST /articles` — create new article (version 1)
- `PUT /articles/:id` — update article (creates new version)
- `DELETE /articles/:id` — delete article and all its versions
- `POST /articles/:id/attachments` — add attachment to article

### Comments (require authentication)

- `GET /comments/article/:articleId` — get comments for article
- `POST /comments/:articleId` — add comment
- `GET /comments/:id` — get comment by ID
- `PUT /comments/:id` — update comment
- `DELETE /comments/:id` — delete comment

### Workspaces (require authentication)

- `GET /workspaces` — get all workspaces
- `POST /workspaces` — create new workspace

## Database Structure

- **users** — users (email, hashed password)
- **articles** — articles (id, title, content, attachments, workspaceId, latestVersion)
- **article_versions** — article versions (articleId, versionNumber, title, content, attachments, workspaceId)
- **comments** — comments on articles
- **workspaces** — workspaces

## Versioning

When updating an article:
- New record is created in `article_versions` with incremented version number
- Old version remains unchanged
- `latestVersion` is updated in `articles` table
- Old versions are read-only

## Authentication

All protected routes require JWT token in header:
```
Authorization: Bearer <token>
```

Token is issued on registration or login and is valid for 24 hours.
