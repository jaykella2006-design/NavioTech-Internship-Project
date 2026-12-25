import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import path from 'path';
import { mkdir } from 'fs/promises';
import { fileURLToPath } from 'url';
import { User, Task } from './models.js';
import { requireAuth } from './middleware.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
if (!process.env.MONGOMS_DOWNLOAD_DIR) process.env.MONGOMS_DOWNLOAD_DIR = path.join(__dirname, '..', '.mongodb-binaries');
const embeddedDbPath = path.join(__dirname, '..', '.mongodb-data');
const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'todo-studio-development-secret';
let databaseMode = 'disconnected';
let mongoMemoryServer;

app.use(cors());
app.use(express.json());

function issueToken(user) {
  return jwt.sign({ id: user._id.toString(), name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: mongoose.connection.readyState === 1, database: mongoose.connection.readyState === 1 ? databaseMode : 'disconnected' });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: 'Name, email and password are required.' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: 'An account with this email already exists.' });
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password: await bcrypt.hash(password, 12) });
    res.status(201).json({ token: issueToken(user), user: publicUser(user) });
  } catch (error) {
    res.status(500).json({ message: 'Unable to create your account right now.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.trim().toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Email or password is incorrect.' });
    res.json({ token: issueToken(user), user: publicUser(user) });
  } catch {
    res.status(500).json({ message: 'Unable to sign you in right now.' });
  }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  res.json({ user: publicUser(user) });
});

app.get('/api/tasks', requireAuth, async (req, res) => {
  const tasks = await Task.find({ userId: req.user.id }).sort({ completed: 1, createdAt: -1 });
  res.json({ tasks });
});

app.post('/api/tasks', requireAuth, async (req, res) => {
  try {
    const { title, description, priority, dueDate } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: 'A task title is required.' });
    const task = await Task.create({ userId: req.user.id, title: title.trim(), description, priority, dueDate: dueDate || null });
    res.status(201).json({ task });
  } catch (error) {
    res.status(400).json({ message: error.message || 'Unable to create task.' });
  }
});

app.patch('/api/tasks/:id', requireAuth, async (req, res) => {
  try {
    const allowed = ['title', 'description', 'priority', 'dueDate', 'completed'];
    const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
    if (typeof update.title === 'string') update.title = update.title.trim();
    if (update.dueDate === '') update.dueDate = null;
    if (update.completed === true) update.completedAt = new Date();
    if (update.completed === false) update.completedAt = null;
    const task = await Task.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, update, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json({ task });
  } catch (error) {
    res.status(400).json({ message: error.message || 'Unable to update task.' });
  }
});

app.delete('/api/tasks/:id', requireAuth, async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  res.json({ message: 'Task deleted.' });
});

const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), (error) => error && next());
});

async function connectDatabase() {
  const configuredUri = process.env.MONGODB_URI?.trim();
  if (configuredUri) {
    try {
      await mongoose.connect(configuredUri, { serverSelectionTimeoutMS: 5000 });
      databaseMode = 'mongodb';
      console.log('Connected to MongoDB using MONGODB_URI.');
      return;
    } catch (error) {
      console.warn(`Configured MongoDB is unavailable: ${error.message}`);
      if (process.env.MONGO_FALLBACK === 'false') throw error;
    }
  }

  console.log('Starting the local embedded MongoDB for Todo Studio…');
  await mkdir(embeddedDbPath, { recursive: true });
  mongoMemoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'todo_studio', dbPath: embeddedDbPath, storageEngine: 'wiredTiger' }
  });
  await mongoose.connect(mongoMemoryServer.getUri('todo_studio'));
  databaseMode = 'embedded-mongodb';
  console.log('Connected to the local embedded MongoDB.');
}

connectDatabase()
  .then(() => app.listen(PORT, () => console.log(`Todo Studio API running at http://localhost:${PORT}`)))
  .catch((error) => {
    console.error('MongoDB startup failed:', error.message);
    console.error('Set MONGODB_URI to a working MongoDB/Atlas connection string, or keep MONGO_FALLBACK=true.');
    process.exit(1);
  });
