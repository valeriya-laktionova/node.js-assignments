# Article App — Frontend

React application for article management with versioning and authentication.

## Features

- **Authentication** — user registration and login
- **View Articles** — list articles with workspace filtering
- **Versioning** — view all article versions, switch between versions
- **Create and Edit** — create new articles and edit (creates new version)
- **Comments** — add and delete comments on articles
- **Attachments** — upload files to articles
- **Real-time Updates** — notifications about changes via WebSocket

## Technologies

- React
- Vite
- ReactQuill (WYSIWYG editor)
- WebSocket for real-time updates

## Installation

1. Install dependencies:
```bash
npm install
```

## Usage

```bash
npm run dev
```

Application will open in browser (usually `http://localhost:5173`)

**Important:** Make sure backend server is running on `http://localhost:4000`

## Usage Guide

### Registration and Login

1. On first launch, login page will open
2. Click "Don't have an account? Register" to register
3. After successful registration or login, you'll be redirected to articles page

### Working with Articles

- **Article List** — view all articles, filter by workspace
- **Create Article** — "Create" button, form with WYSIWYG editor
- **View Article** — click on article to open its content
- **Article Versions** — version selector at the top of article page
  - When viewing old version, indicator shows "Viewing old version — read-only"
  - Editing and file uploads are only available for latest version
- **Edit** — "Edit" button (only available for latest version)
  - Saving creates a new version of the article
- **Delete** — deletes article and all its versions
- **Comments** — add and delete comments on articles

### Logout

"Logout" button in top right corner logs out and clears token

## Component Structure

- `App.jsx` — main component with routing and access protection
- `Login.jsx` — login form
- `Register.jsx` — registration form
- `ArticleList.jsx` — article list
- `ArticleView.jsx` — article view with versions
- `ArticleForm.jsx` — article create/edit form

## API

All API requests automatically include JWT token from localStorage.
On 401 error (unauthorized), automatic logout and redirect to login page occurs.
