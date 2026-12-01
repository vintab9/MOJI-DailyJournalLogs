# mōji daily journal

A daily journal with a compact entry form, an illustrated page archive, and a large color-matched entry preview. Record the date, sleep duration in hours and minutes, a mood, a note about the day, and a page color. Open a saved page to preview, edit, or delete it.

## Important: shared journal

This version intentionally uses a **public, shared journal**. Anyone who can reach the site can read, add, edit, or delete every entry. There is no sign-in or per-user access control. Do not enter private, sensitive, or identifying information. Use a dedicated, least-privileged database user and consider abuse controls before a public deployment.

## Run locally

- Node.js 22 or newer and npm.
- A MongoDB Atlas cluster and connection string with read/write access to the intended database.

Set `MONGODB_URI` in a local `.env` file, then run `npm install` and `npm run dev`. The development script starts Netlify CLI, which loads local environment variables from `.env`; open the local address printed in the terminal.

## Data and API

Entries are stored in the `journal_entries` MongoDB collection. Each entry contains an ISO date (`YYYY-MM-DD`), sleep hours (0–24) and minutes (0–59; minutes must be zero at 24 hours), one of the available moods, journal text (up to 5,000 characters), and one of the available page colors. Mood and page artwork is served from the PNG files in `public/images/`; the saved entries store their mood and color values, not copies of the image files.

- `GET /api/journal-entries` lists all shared journal entries.
- `POST /api/journal-entry` creates an entry.
- `PUT /api/journal-entry?id=<id>` replaces an entry.
- `DELETE /api/journal-entry?id=<id>` deletes an entry.

## Deploy on Netlify

Connect the repository to Netlify. The checked-in `netlify.toml` configures the `public` publish directory and `netlify/functions` API directory. Set `MONGODB_URI` in Netlify's environment-variable settings for the deployment contexts that need it. Ensure Atlas network access permits Netlify Functions to connect. A local `.env` file is not deployed.
