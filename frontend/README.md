# Article App — Frontend

This project is a React frontend for managing articles.

## Features

- Displays a list of existing articles fetched from the backend.
- Allows viewing the content of a selected article.
- Provides a form with a WYSIWYG editor to create new articles.
- Validates that title and content are not empty before submission.
- Handles errors gracefully when backend requests fail.

## Installation

1. Clone or download this repository.
2. Install dependencies: `npm install`

## Usage

- Start the frontend: `npm run dev`
- Make sure the backend server is running at `http://localhost:4000`.
- Open the app in the browser (usually at `http://localhost:5173`).

## Notes

- The interface is simple and intuitive: article list on the side, content/view or create form in the main area.
- Errors and validation messages are displayed clearly to the user.
