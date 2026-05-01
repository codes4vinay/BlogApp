const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 120,
  },
  body: {
    type: String,
    required: true,
    trim: true,
    minlength: 10,
  },
  coverImageURL: {
    type: String,
    default: '',
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true,
  },
}, { timestamps: true });

blogSchema.index({ title: 'text', body: 'text' });

const Blog = mongoose.model('blog', blogSchema);

module.exports = Blog;
