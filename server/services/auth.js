const jwt = require('jsonwebtoken');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'change-this-secret-before-production';
}

function generateToken(user) {
  const payload = {
    id: user._id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    profileImageUrl: user.profileImageUrl,
  };

  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function validateToken(token) {
  return jwt.verify(token, getJwtSecret());
}

module.exports = {
  generateToken,
  validateToken,
};
