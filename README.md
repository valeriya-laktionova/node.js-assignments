# Node.js Assignments — Article Management System

Article management system with versioning and authentication.

## Project Description

Full-featured web application for creating, editing, and managing articles with support for:
- Article versioning (each edit creates a new version)
- User authentication (JWT)
- Workspaces
- Article comments
- File attachments
- Real-time updates via WebSocket

## Project Structure

```
node.js-assignments/
├── backend/          # Node.js + Express API
│   ├── config/      # Database configuration
│   ├── controllers/ # Controllers
│   ├── migrations/  # Database migrations
│   ├── models/      # Sequelize models
│   ├── routes/      # API routes
│   ├── services/    # Business logic
│   └── middleware/  # Middleware (auth)
├── frontend/        # React application
│   └── src/
│       ├── components/  # React components
│       └── api.js       # API client
└── uploads/        # Uploaded files
```

## Quick Start

### 1. Backend

```bash
cd backend
npm install
npm run migrate
npm start
```

Backend will run on `http://localhost:4000`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend will open in browser (usually `http://localhost:5173`)

## Main Features

### Article Versioning

- Updating an article creates a new version
- Old versions remain unchanged and available for viewing
- Old versions are read-only
- Can view any version of an article via version selector

### Authentication

- Register new users
- Login with email and password
- JWT tokens for API protection
- Automatic logout on token expiration

### Workspaces

- Organize articles by workspace
- Filter articles by workspace
- Create new workspaces

### Comments

- Add comments to articles
- View all comments for an article
- Delete comments

### Attachments

- Upload files (JPG, PNG, PDF) to articles
- View and download attachments

## Technologies

**Backend:**
- Node.js + Express
- PostgreSQL + Sequelize ORM
- JWT (jsonwebtoken)
- bcrypt for password hashing
- Multer for file uploads
- WebSocket

**Frontend:**
- React
- Vite
- ReactQuill (WYSIWYG editor)

## Database

Project uses PostgreSQL. Migrations are located in `backend/migrations/`:
- `20240101-create-articles.js` — create articles table
- `20240102-create-workspaces.js` — create workspaces table
- `20240103-add-workspaceId-to-articles.js` — add workspaceId to articles
- `20240104-create-comments.js` — create comments table
- `20251205-create-article-versions.js` — create article versions table
- `20251206-create-users.js` — create users table

## Environment Variables

Create `.env` file in `backend/` folder (optional):

```
JWT_SECRET=your-secret-key-here
```

If not specified, default value is used (not recommended for production).

## Documentation

- [Backend README](./backend/README.md) — detailed API documentation
- [Frontend README](./frontend/README.md) — frontend application documentation
