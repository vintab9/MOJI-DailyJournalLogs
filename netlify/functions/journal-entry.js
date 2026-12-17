import mongoose from 'mongoose';
import { connectDatabase } from '../../server/database.js';
import { JournalEntry } from '../../server/models.js';
import { authenticatedUser } from '../../server/auth.js';

export default async (request) => {
  if (!['POST', 'PUT', 'DELETE'].includes(request.method)) {
    return new Response('Method not allowed', {
      status: 405,
      headers: { Allow: 'POST, PUT, DELETE' },
    });
  }

  try {
    await connectDatabase();
    const user = await authenticatedUser(request);
    if (!user) return Response.json({ error: 'Please log in to change journal pages.' }, { status: 401 });

    if (request.method === 'POST') {
      const body = await request.json();
      const entry = new JournalEntry({ ...journalFields(body), owner: user._id });
      await entry.save();
      return Response.json(entry, { status: 201 });
    }

    const id = new URL(request.url).searchParams.get('id');
    if (!id) return Response.json({ error: "Missing 'id' parameter." }, { status: 400 });
    if (!mongoose.isValidObjectId(id)) return Response.json({ error: 'Invalid journal page ID.' }, { status: 400 });

    if (request.method === 'DELETE') {
      const entry = await JournalEntry.findOneAndDelete({ _id: id, owner: user._id });
      if (!entry) return Response.json({ error: 'Journal page not found.' }, { status: 404 });
      return Response.json({ message: 'Journal page deleted.', id: entry._id });
    }

    const body = await request.json();
    const replacement = { ...journalFields(body), owner: user._id };
    await new JournalEntry(replacement).validate();
    const entry = await JournalEntry.findOneAndReplace(
      { _id: id, owner: user._id },
      replacement,
      { returnDocument: 'after', runValidators: true },
    );
    if (!entry) return Response.json({ error: 'Journal page not found.' }, { status: 404 });
    return Response.json(entry);
  } catch (error) {
    console.error('Journal API error:', error.name, error.message);
    if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
      return Response.json({ error: 'Please check the journal page details and try again.' }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return Response.json({ error: 'The request could not be read. Please try again.' }, { status: 400 });
    }
    return Response.json({ error: 'Unable to process the request. Please try again later.' }, { status: 500 });
  }
};

function journalFields(body) {
  return {
    date: body?.date,
    sleep_hours: body?.sleep_hours,
    sleep_minutes: body?.sleep_minutes,
    mood: body?.mood,
    text: body?.text,
    background: body?.background,
  };
}

export const config = { path: '/api/journal-entry' };
