const express = require('express');
const admin = require('firebase-admin');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const db = () => admin.firestore();

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// GET /timetable — protected, single day
router.get('/', requireAuth, async (req, res) => {
  try {
    const { branch, division, day } = req.query;
    if (!branch || !division || !day) {
      return res.status(400).json({ success: false, error: 'branch, division, and day are required' });
    }
    if (!DAYS.includes(day)) {
      return res.status(400).json({ success: false, error: `day must be one of: ${DAYS.join(', ')}` });
    }

    const docId = `${branch}_${division}_${day}`;
    const doc = await db().collection('timetable').doc(docId).get();

    if (!doc.exists) {
      return res.status(404).json({ success: false, error: 'Timetable not found for given parameters' });
    }

    const data = doc.data();
    res.json({
      success: true,
      data: {
        id: doc.id,
        ...data,
        updatedAt: data.updatedAt?.toDate().toISOString() || null,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /timetable/week — protected, all 6 days for a branch+division
router.get('/week', requireAuth, async (req, res) => {
  try {
    const { branch, division } = req.query;
    if (!branch || !division) {
      return res.status(400).json({ success: false, error: 'branch and division are required' });
    }

    const fetches = DAYS.map((day) =>
      db().collection('timetable').doc(`${branch}_${division}_${day}`).get()
    );
    const docs = await Promise.all(fetches);

    const week = {};
    docs.forEach((doc, i) => {
      if (doc.exists) {
        const data = doc.data();
        week[DAYS[i]] = {
          id: doc.id,
          ...data,
          updatedAt: data.updatedAt?.toDate().toISOString() || null,
        };
      } else {
        week[DAYS[i]] = null;
      }
    });

    res.json({ success: true, data: week });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /timetable/:docId — admin only
router.put('/:docId', requireRole('admin'), async (req, res) => {
  try {
    const { docId } = req.params;
    const { slots } = req.body;

    if (!slots || !Array.isArray(slots)) {
      return res.status(400).json({ success: false, error: 'slots array is required' });
    }

    await db().collection('timetable').doc(docId).update({
      slots,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedBy: req.user.uid,
    });

    res.json({ success: true, data: { id: docId } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
