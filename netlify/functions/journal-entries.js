import { connectDatabase } from '../../server/database.js';
import { JournalEntry } from '../../server/models.js';
import { authenticatedUser } from '../../server/auth.js';

export default async (request) => {
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
  }

  try {
    await connectDatabase();
    const user = await authenticatedUser(request);
    if (!user) return Response.json({ error: 'Please log in to view your journal.' }, { status: 401 });
    const entries = await JournalEntry.find({ owner: user._id }).sort({ date: -1 }).lean();
    return Response.json(entries);
  } catch (error) {
    console.error('Journal API error:', error.name, error.message);
    return Response.json({ error: 'Unable to load journal pages. Please try again later.' }, { status: 500 });
  }
};

export const config = { path: '/api/journal-entries' };
