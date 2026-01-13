
# AI Expert Platform

A sophisticated React application with user tiers, feedback walls, and an integrated AI chat interface.

## Prerequisites

- Node.js 18+
- NPM or Yarn

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run Development Server**:
   ```bash
   npm run dev
   ```

## Configuration

The application works out of the box with a Mock AI provider. To enable real Gemini responses:

1. Create a `.env` file (see `.env.example`).
2. Add your `API_KEY` for Google Gemini.

## Features

- **Automatic User Identity**: No login required for users, persistent via localStorage.
- **Usage Limits**: 10 turns for new users.
- **Feedback Gate**: Full access granted only after leaving a 400+ character review.
- **Admin Panel Ready**: Backend structure for prompt management and knowledge base.
- **Export**: Integration point for .docx generation.
- **Responsive UI**: Built with Tailwind CSS and inspired by modern SaaS designs.
