const express = require('express');
const admin = require('firebase-admin');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const db = () => admin.firestore();
const PAGE_SIZE = 20;

// GET /users — admin only, with optional filters and pagination
router.get('/', requireRole('admin'), async (req, res) => {
  try {
    const { branch, division, year, role, page = '1' } = req.query;
    let query = db().collection('users');

    // Apply single-field filters only — no orderBy to avoid composite index requirement.
    // Sort and multi-filter handled in JS after fetch.
    if (role) query = query.where('role', '==', role);
    else if (branch) query = query.where('branch', '==', branch);

    const snapshot = await query.get();
    let allUsers = [];
    snapshot.forEach((doc) => {
      const d = doc.data();
      allUsers.push({
        uid: doc.id,
        ...d,
        createdAt: d.createdAt?.toDate().toISOString() || null,
      });
    });

    // JS-side filtering for remaining params
    if (role && branch)   allUsers = allUsers.filter((u) => u.branch   === branch);
    if (division)         allUsers = allUsers.filter((u) => u.division === division);
    if (year)             allUsers = allUsers.filter((u) => String(u.year) === String(year) || u.yearNumber === Number(year));

    // Sort by name
    allUsers.sort((a, b) => a.name.localeCompare(b.name));

    const pageNum = Math.max(1, parseInt(page, 10));
    const start = (pageNum - 1) * PAGE_SIZE;
    const paginated = allUsers.slice(start, start + PAGE_SIZE);

    res.json({
      success: true,
      data: {
        users: paginated,
        total: allUsers.length,
        page: pageNum,
        pageSize: PAGE_SIZE,
        totalPages: Math.ceil(allUsers.length / PAGE_SIZE),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /users/:uid — admin or own profile
router.get('/:uid', requireAuth, async (req, res) => {
  try {
    const { uid } = req.params;
    if (req.user.role !== 'admin' && req.user.uid !== uid) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const doc = await db().collection('users').doc(uid).get();
    if (!doc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const d = doc.data();
    res.json({
      success: true,
      data: {
        uid: doc.id,
        ...d,
        createdAt: d.createdAt?.toDate().toISOString() || null,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /users/bulk — admin only, used by seed script
router.post('/bulk', requireRole('admin'), async (req, res) => {
  try {
    const { users } = req.body;
    if (!users || !Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ success: false, error: 'users array is required' });
    }

    const batch = db().batch();
    users.forEach((user) => {
      if (!user.uid) return;
      const ref = db().collection('users').doc(user.uid);
      batch.set(ref, {
        ...user,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    await batch.commit();
    res.status(201).json({ success: true, data: { count: users.length } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /users/:uid/status — admin only, toggle isActive
router.patch('/:uid/status', requireRole('admin'), async (req, res) => {
  try {
    const { uid } = req.params;
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, error: 'isActive (boolean) is required' });
    }

    await db().collection('users').doc(uid).update({ isActive });
    res.json({ success: true, data: { uid, isActive } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
