# mōji daily journal

A daily journal with a custom mood picker, illustrated color-page archive, and a large entry preview. Record the date, sleep duration in hours and minutes, a mood, a note about the day, and a page color. Open a saved page to preview, edit, or delete it. The original illustrations and login background pattern are stored in `public/images`.

## Accounts and privacy

The journal requires a username and password. The first successful sign-in with a username creates its account; the same **Login/create account** button signs in returning users. Usernames are case-insensitive, 3–32 characters, and may contain letters, numbers, underscores, and hyphens. Passwords must be at least 8 characters. Passwords are stored as salted scrypt hashes, never as plaintext.

The server issues a random, HttpOnly, SameSite=Lax session cookie that expires after seven days. Journal list, create, edit, and delete requests all require a valid session and are scoped to that account in MongoDB. Existing entries created before accounts were added have no owner and are deliberately excluded rather than exposed or automatically assigned to a user. Back up or manually migrate any legacy entries before deploying if they need to be retained.

Use HTTPS in production, protect the MongoDB credentials, and configure database backups and access controls. There is no password recovery flow; users who forget a password cannot recover their account or entries.

## Run locally

- Node.js 22 or newer and npm.
- A MongoDB Atlas cluster and connection string with read/write access to the intended database.

Set `MONGODB_URI` in a local `.env` file, then run `npm install` and `npm run dev`. The development script starts Netlify CLI, which loads local environment variables from `.env`; open the local address printed in the terminal.

## Data and API

Accounts, sessions, and entries are stored in the MongoDB collections `users`, `authsessions`, and `journal_entries`. Each entry contains an ISO date (`YYYY-MM-DD`), sleep hours (0–24) and minutes (0–59; minutes must be zero at 24 hours), one of ten illustrated moods, journal text (up to 5,000 characters), and a page color (red, orange, yellow, green, blue, purple, or white). Earlier mood and color values remain accepted for existing entries.

- `POST /api/auth/session` creates an account if the username is new, or signs in an existing account.
- `GET /api/auth/session` returns the signed-in user; `DELETE /api/auth/session` signs out.
- `GET /api/journal-entries` lists only the signed-in user's entries.
- `POST /api/journal-entry` creates an entry for the signed-in user.
- `PUT /api/journal-entry?id=<id>` replaces that user's entry.
- `DELETE /api/journal-entry?id=<id>` deletes that user's entry.

## Deploy on Netlify

Connect the repository to Netlify. The checked-in `netlify.toml` configures the `public` publish directory and `netlify/functions` API directory. Set `MONGODB_URI` in Netlify's environment-variable settings for the deployment contexts that need it. Ensure Atlas network access permits Netlify Functions to connect. A local `.env` file is not deployed.
