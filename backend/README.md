# Article App — Backend

This project is a Node.js + Express backend for storing and retrieving articles.

## Features

- Returns a list of all saved articles (`GET /articles`).
- Returns a specific article by its ID (`GET /articles/:id`).
- Allows creating new articles, which are saved as JSON files in the `/data` folder (`POST /articles`).
- Validates that title and content are provided.
- Provides clear error messages for missing data or nonexistent articles.
- Supports CORS for frontend development.

## Installation

1. Clone or download this repository.
2. Install dependencies: `npm install`
3. Create a `data` folder: `mkdir data`

## Usage

- Start the backend: `node server.js` or `npm run dev` (if using nodemon)
- The server runs by default on `http://localhost:4000`.

## Notes

- Articles are stored as individual JSON files for simplicity.
- No authentication or advanced metadata is included.
- The project is structured for readability and easy extension.
