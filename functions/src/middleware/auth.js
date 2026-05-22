const admin = require('firebase-admin');

/**
 * Verifies Firebase ID token and attaches user info to req.user.
 */
async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, error: 'No authorization token provided' });
  }

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    const userDoc = await admin.firestore().collection('users').doc(decoded.uid).get();

    if (!userDoc.exists) {
      return res.status(403).json({ success: false, error: 'User account not found in database. Ask an admin to add your UID.' });
    }

    const userData = userDoc.data();
    req.user = {
      uid: decoded.uid,
      role: userData.role,
      branch: userData.branch,
      division: userData.division,
      year: userData.year,
    };

    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
}

/**
 * Middleware factory — verifies auth AND checks that user.role is in allowed list.
 */
function requireRole(...roles) {
  return [
    requireAuth,
    (req, res, next) => {
      if (!roles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          error: `Access denied. Required role: ${roles.join(' or ')}`,
        });
      }
      next();
    },
  ];
}

module.exports = { requireAuth, requireRole };
