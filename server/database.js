import mongoose from 'mongoose';
import { AuthSession, JournalEntry, User } from './models.js';

let connection;
let indexes;

export async function connectDatabase() {
  if (mongoose.connection.readyState === 0) connection = undefined;

  if (!connection) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGODB_URI is not configured.');

    connection = mongoose.connect(uri).catch((error) => {
      connection = undefined;
      throw error;
    });
  }

  await connection;
  if (!indexes) {
    indexes = Promise.all([User.init(), AuthSession.init(), JournalEntry.init()]).catch((error) => {
      indexes = undefined;
      throw error;
    });
  }
  await indexes;
  return mongoose.connection;
}
