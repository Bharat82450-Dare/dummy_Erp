const express = require('express');
const admin = require('firebase-admin');
const { requireRole } = require('../middleware/auth');

const router = express.Router();
const db = () => admin.firestore();

// GET /faqs — public, optional keyword search
router.get('/', async (req, res) => {
  try {
    const { query } = req.query;

    // Fetch all without compound query to avoid composite index requirement.
    // Filter and sort in JS.
    const snapshot = await db().collection('faqs').get();

    const faqs = [];
    snapshot.forEach((doc) => {
      const d = doc.data();
      if (!d.isActive) return;

      if (query) {
        const q = query.toLowerCase();
        const inKeywords = (d.keywords || []).some((k) => k.toLowerCase().includes(q));
        const inQuestion = d.question.toLowerCase().includes(q);
        const inAnswer   = d.answer.toLowerCase().includes(q);
        if (!inKeywords && !inQuestion && !inAnswer) return;
      }

      faqs.push({
        id: doc.id,
        ...d,
        createdAt: d.createdAt?.toDate().toISOString() || null,
      });
    });

    faqs.sort((a, b) => (a.category || '').localeCompare(b.category || ''));

    res.json({ success: true, data: faqs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /faqs — admin only
router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { question, answer, category, keywords } = req.body;
    if (!question || !answer || !category) {
      return res.status(400).json({ success: false, error: 'question, answer, and category are required' });
    }

    const validCategories = ['examination', 'fee', 'policy', 'campus', 'academic'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ success: false, error: `category must be one of: ${validCategories.join(', ')}` });
    }

    const docRef = await db().collection('faqs').add({
      question,
      answer,
      category,
      keywords: Array.isArray(keywords) ? keywords : [],
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.status(201).json({ success: true, data: { id: docRef.id } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /faqs/:id — admin only
router.put('/:id', requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const allowed = ['question', 'answer', 'category', 'keywords', 'isActive'];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    await db().collection('faqs').doc(id).update(updates);
    res.json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /faqs/:id — admin only
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    await db().collection('faqs').doc(req.params.id).delete();
    res.json({ success: true, data: { id: req.params.id } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
