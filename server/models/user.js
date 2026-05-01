const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { generateToken } = require('../services/auth');

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 8,
    select: false,
  },
  profileImageUrl: {
    type: String,
    default: '/user-icon.png',
  },
  role: {
    type: String,
    enum: ['USER', 'ADMIN'],
    default: 'USER',
  },
}, { timestamps: true });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  return next();
});

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    fullName: this.fullName,
    email: this.email,
    role: this.role,
    profileImageUrl: this.profileImageUrl,
  };
};

userSchema.statics.matchPasswordAndGenerateToken = async function matchPasswordAndGenerateToken(email, password) {
  const user = await this.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) throw new Error('Invalid email or password');

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) throw new Error('Invalid email or password');

  return {
    token: generateToken(user),
    user: user.toSafeJSON(),
  };
};

const User = mongoose.model('user', userSchema);

module.exports = User;
