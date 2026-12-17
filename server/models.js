import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    minlength: 3,
    maxlength: 32,
  },
  passwordSalt: { type: String, required: true, select: false },
  passwordHash: { type: String, required: true, select: false },
}, { timestamps: true });

const authSessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

const journalEntrySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  sleep_hours: { type: Number, required: true, min: 0, max: 24, validate: Number.isInteger },
  sleep_minutes: { type: Number, required: true, min: 0, max: 59, validate: Number.isInteger },
  mood: {
    type: String,
    required: true,
    enum: ['happy', 'calm', 'okay', 'sad', 'tired', 'crying', 'neutral', 'smile', 'laugh', 'love', 'angry', 'sleepy', 'bored'],
  },
  text: { type: String, required: true, maxlength: 5000 },
  background: {
    type: String,
    required: true,
    enum: ['mint', 'peach', 'lavender', 'sky', 'yellow', 'red', 'orange', 'green', 'blue', 'purple', 'white'],
  },
}, { timestamps: true });

journalEntrySchema.index({ owner: 1, date: -1 });
journalEntrySchema.pre('validate', function validateSleepDuration() {
  if (this.sleep_hours === 24 && this.sleep_minutes !== 0) {
    this.invalidate('sleep_minutes', 'Minutes must be zero when sleep hours are 24.');
  }
});

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const AuthSession = mongoose.models.AuthSession || mongoose.model('AuthSession', authSessionSchema);
export const JournalEntry = mongoose.models.JournalEntry || mongoose.model('JournalEntry', journalEntrySchema);
