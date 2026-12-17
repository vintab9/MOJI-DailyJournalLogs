import { connectDatabase } from '../../server/database.js';
import {
  authenticatedUser,
  destroySession,
  expiredCookie,
  loginOrCreateAccount,
  sessionCookie,
} from '../../server/auth.js';

export default async (request) => {
  if (!['GET', 'POST', 'DELETE'].includes(request.method)) {
    return new Response('Method not allowed', {
      status: 405,
      headers: { Allow: 'GET, POST, DELETE' },
    });
  }

  try {
    await connectDatabase();

    if (request.method === 'GET') {
      const user = await authenticatedUser(request);
      return user
        ? Response.json({ user: { username: user.username } })
        : Response.json({ user: null }, { status: 401 });
    }

    if (request.method === 'DELETE') {
      await destroySession(request);
      return Response.json({ message: 'Signed out.' }, {
        headers: { 'Set-Cookie': expiredCookie(request) },
      });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Please enter a username and password.' }, { status: 400 });
    }

    const result = await loginOrCreateAccount(body?.username, body?.password);
    if (result.error) {
      return Response.json({ error: result.error }, { status: result.status || 400 });
    }
    return Response.json({ user: result.user }, {
      headers: { 'Set-Cookie': sessionCookie(result.cookie, request) },
    });
  } catch (error) {
    console.error('Authentication API error:', error.name, error.message);
    return Response.json({ error: 'Unable to process the request. Please try again later.' }, { status: 500 });
  }
};

export const config = { path: '/api/auth/session' };
