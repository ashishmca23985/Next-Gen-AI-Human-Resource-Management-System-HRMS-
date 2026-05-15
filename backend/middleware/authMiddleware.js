const admin = require('../config/firebase');

const verifyToken = async (req, res, next) => {
  const token = req.headers.authorization?.split('Bearer ')[1];

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (error) {
    console.error('Auth Error:', error);
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

const authorizeRole = (allowedRoles) => {
  return (req, res, next) => {
    // Custom claims are stored in the decoded token
    const userRole = req.user.role || 'Employee'; // Default to Employee if no claim exists
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ message: 'Access denied: Insufficient permissions' });
    }
    next();
  };
};

module.exports = { verifyToken, authorizeRole };
