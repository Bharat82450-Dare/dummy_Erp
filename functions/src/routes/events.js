const express = require('express');
const admin = require('firebase-admin');
const { requireRole } = require('../middleware/auth');

const router = express.Router();
const db = () => admin.firestore();

// GET /events — public, optionally filter by branch
router.get('/', async (req, res) => {
  try {
    const { branch } = req.query;
    const today = new Date().toISOString().split('T')[0];

    // Fetch all events, filter and sort in JS to avoid composite index requirement.
    const snapshot = await db().collection('events').get();

    const events = [];
    snapshot.forEach((doc) => {
      const d = doc.data();
      const branchMatch = !d.targetBranch || !branch || d.targetBranch === branch;
      const upcoming    = !d.date || d.date >= today;
      if (branchMatch && upcoming) {
        events.push({
          id: doc.id,
          ...d,
          createdAt: d.createdAt?.toDate().toISOString() || null,
        });
      }
    });

    events.sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    res.json({ success: true, data: events });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /events — admin only
router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { name, description, date, time, venue, targetBranch } = req.body;
    if (!name || !date || !venue) {
      return res.status(400).json({ success: false, error: 'name, date, and venue are required' });
    }

    const docRef = await db().collection('events').add({
      name,
      description: description || '',
      date,
      time: time || '',
      venue,
      targetBranch: targetBranch || null,
      createdBy: req.user.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.status(201).json({ success: true, data: { id: docRef.id } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /events/:id — admin only
router.put('/:id', requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const allowed = ['name', 'description', 'date', 'time', 'venue', 'targetBranch'];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    await db().collection('events').doc(id).update(updates);
    res.json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /events/:id — admin only
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    await db().collection('events').doc(req.params.id).delete();
    res.json({ success: true, data: { id: req.params.id } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
