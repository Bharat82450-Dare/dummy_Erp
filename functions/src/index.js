const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');

if (!admin.apps.length) {
  admin.initializeApp();
}

const app = express();

app.use(cors({ origin: true }));
app.use(express.json());

const timetableRouter = require('./routes/timetable');
const noticesRouter = require('./routes/notices');
const eventsRouter = require('./routes/events');
const faqsRouter = require('./routes/faqs');
const usersRouter = require('./routes/users');

app.use('/timetable', timetableRouter);
app.use('/notices', noticesRouter);
app.use('/events', eventsRouter);
app.use('/faqs', faqsRouter);
app.use('/users', usersRouter);

app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.path} not found` });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

exports.api = onRequest({ region: 'asia-south1' }, app);
