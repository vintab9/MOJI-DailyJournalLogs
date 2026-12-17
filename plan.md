# mōji daily journal

## Goal

Provide a responsive daily journal where account holders can save a date, sleep duration in hours and minutes, a mood, their notes about the day, and a chosen page color. Account holders can edit and delete only their own entries.

## Current behavior

- `public/` contains the responsive login, journal form, private entry archive, and styling.
- `netlify/functions/` exposes the account session and owner-scoped journal endpoints.
- `server/` connects to MongoDB, defines account/session/journal models, hashes passwords, and validates sessions.
- Entries are stored in the `journal_entries` collection with an account owner; unauthenticated requests cannot read or modify entries.

## Data fields

| Field | Meaning |
| --- | --- |
| `date` | Calendar day in `YYYY-MM-DD` form. |
| `sleep_hours` | Whole number from 0 through 24. |
| `sleep_minutes` | Whole number from 0 through 59; must be 0 when hours are 24. |
| `mood` | One of the available mood options. |
| `text` | Required journal note, up to 5,000 characters. |
| `background` | One of the available page colors. |

## Local development and deployment

Set `MONGODB_URI` in a local `.env` file, install dependencies, and run `npm run dev`. Netlify deploys the static `public` directory and the functions configured in `netlify.toml`; configure `MONGODB_URI` in Netlify's environment-variable settings.

## Privacy

Passwords are stored as salted scrypt hashes. Session tokens are random, stored in the database only as SHA-256 hashes, and sent in HttpOnly, SameSite=Lax cookies. Every journal read/write uses the authenticated account ID as a database filter. Pre-existing records without an owner are not returned to any account and require an explicit, reviewed migration if they are to be retained.
