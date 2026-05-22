const express = require('express');
const admin = require('firebase-admin');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const db = () => admin.firestore();

// GET /notices — public, filter by branch/division/year
router.get('/', async (req, res) => {
  try {
    const { branch, division, year } = req.query;
    // Fetch all notices without compound query to avoid composite index requirement.
    // Filter and sort in JS.
    const snapshot = await db().collection('notices').get();

    const notices = [];
    snapshot.forEach((doc) => {
      const d = doc.data();
      if (!d.isActive) return;

      const branchMatch   = !d.targetBranch   || !branch   || d.targetBranch   === branch;
      const divisionMatch = !d.targetDivision || !division || d.targetDivision === division;
      const yearMatch     = !d.targetYear     || !year     || d.targetYear     === Number(year);

      if (branchMatch && divisionMatch && yearMatch) {
        notices.push({
          id: doc.id,
          ...d,
          publishedAt: d.publishedAt?.toDate().toISOString() || null,
        });
      }
    });

    // Sort newest first in JS
    notices.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));

    res.json({ success: true, data: notices });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /notices — faculty or admin
router.post('/', requireRole('faculty', 'admin'), async (req, res) => {
  try {
    const { title, body, targetBranch, targetDivision, targetYear } = req.body;
    if (!title || !body) {
      return res.status(400).json({ success: false, error: 'title and body are required' });
    }

    const docRef = await db().collection('notices').add({
      title,
      body,
      targetBranch: targetBranch || null,
      targetDivision: targetDivision || null,
      targetYear: targetYear ? Number(targetYear) : null,
      publishedBy: req.user.uid,
      publishedAt: admin.firestore.FieldValue.serverTimestamp(),
      isActive: true,
    });

    res.status(201).json({ success: true, data: { id: docRef.id } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /notices/:id — faculty or admin
router.put('/:id', requireRole('faculty', 'admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const allowed = ['title', 'body', 'targetBranch', 'targetDivision', 'targetYear', 'isActive'];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    await db().collection('notices').doc(id).update(updates);
    res.json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /notices/:id — admin only
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    await db().collection('notices').doc(req.params.id).delete();
    res.json({ success: true, data: { id: req.params.id } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
