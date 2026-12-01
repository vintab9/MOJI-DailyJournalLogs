import { connectDatabase } from '../../server/database.js';
import { JournalEntry } from '../../server/models.js';

export default async (request) => {
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
  }

  try {
    await connectDatabase();
    const entries = await JournalEntry.find().lean();
    return Response.json(entries);
  } catch (error) {
    console.error('Journal API error:', error.name);
    return Response.json({ error: 'Unable to load journal pages. Please try again later.' }, { status: 500 });
  }
};

export const config = { path: '/api/journal-entries' };
