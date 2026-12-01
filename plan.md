# mōji daily journal

## Goal

Provide a responsive daily journal where visitors can save a date, sleep duration in hours and minutes, a mood, their notes about the day, and a chosen page color. Visitors can preview, edit, and delete saved entries.

## Current behavior

- `public/` contains the mint-green journal form, colorful note-style entry archive, color-matched page preview, and responsive styling.
- `netlify/functions/` exposes the list and create/update/delete endpoints.
- `server/` connects to MongoDB and defines the journal-entry model.
- Entries are stored in the `journal_entries` collection and are shared publicly. There is no login or per-user privacy.
- Mood choices use `public/images/emoji1.png` through `emoji10.png`; page tiles use the color-named PNGs in `public/images/`.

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

The public, shared storage behavior is intentional for this version. All visitors can access every entry and perform edits or deletions. Do not use the site for private or sensitive journaling without adding authentication and per-user access controls.
