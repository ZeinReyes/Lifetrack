const jwt = require('jsonwebtoken');
const db = require('../database');

module.exports = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'No token' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = db.findOne('users', u => u.id === decoded.id);
    if (!user) return res.status(401).json({ message: 'User not found' });
    const { password, resetPasswordToken, resetPasswordExpire, ...safeUser } = user;
    req.user = safeUser;
    next();
  } catch {
    res.status(401).json({ message: 'Token invalid' });
  }
};
