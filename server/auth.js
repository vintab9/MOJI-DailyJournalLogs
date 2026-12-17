import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { AuthSession, User } from './models.js';

const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = 'moji_session';
const SESSION_LIFETIME_SECONDS = 60 * 60 * 24 * 7;
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{2,31}$/;

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function cookieValue(request) {
  const cookieHeader = request.headers.get('cookie') || '';
  for (const part of cookieHeader.split(';')) {
    const [name, ...valueParts] = part.trim().split('=');
    if (name === SESSION_COOKIE) return valueParts.join('=');
  }
  return null;
}

function cookieHeader(token, request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_LIFETIME_SECONDS}${secure}`;
}

export function expiredCookie(request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export async function authenticatedUser(request) {
  const token = cookieValue(request);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;

  const session = await AuthSession.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  }).populate('user', 'username');

  return session?.user || null;
}

export async function loginOrCreateAccount(usernameInput, password) {
  if (typeof usernameInput !== 'string') {
    return { error: 'Please enter a valid username.' };
  }
  const username = usernameInput.trim().toLowerCase();
  if (!USERNAME_PATTERN.test(username)) {
    return { error: 'Username must be 3–32 characters: letters, numbers, underscores, or hyphens.' };
  }
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 1024) {
    return { error: 'Password must be at least 8 characters.' };
  }

  let user = await User.findOne({ username }).select('+passwordSalt +passwordHash');
  if (!user) {
    const passwordSalt = randomBytes(16).toString('hex');
    const passwordHash = (await scrypt(password, passwordSalt, 64)).toString('hex');
    try {
      user = await User.create({ username, passwordSalt, passwordHash });
    } catch (error) {
      if (error.code !== 11000) throw error;
      user = await User.findOne({ username }).select('+passwordSalt +passwordHash');
      if (!user) throw error;
      const candidate = Buffer.from(await scrypt(password, user.passwordSalt, 64));
      const storedHash = Buffer.from(user.passwordHash, 'hex');
      if (candidate.length !== storedHash.length || !timingSafeEqual(candidate, storedHash)) {
        return { error: 'Invalid username or password.', status: 401 };
      }
    }
  } else {
    const candidate = Buffer.from(await scrypt(password, user.passwordSalt, 64));
    const storedHash = Buffer.from(user.passwordHash, 'hex');
    if (candidate.length !== storedHash.length || !timingSafeEqual(candidate, storedHash)) {
      return { error: 'Invalid username or password.', status: 401 };
    }
  }

  const token = randomBytes(32).toString('hex');
  await AuthSession.create({
    tokenHash: hashToken(token),
    user: user._id,
    expiresAt: new Date(Date.now() + SESSION_LIFETIME_SECONDS * 1000),
  });

  return {
    user: { username: user.username },
    cookie: token,
  };
}

export async function destroySession(request) {
  const token = cookieValue(request);
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    await AuthSession.deleteOne({ tokenHash: hashToken(token) });
  }
}

export function sessionCookie(token, request) {
  return cookieHeader(token, request);
}
