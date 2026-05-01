const express = require('express');
const { body, param, query } = require('express-validator');
const sanitizeHtml = require('sanitize-html');
const Blog = require('../models/blog');
const AppError = require('../utils/AppError');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');
const { getRedisClient, clearBlogCache } = require('../config/redis');

const router = express.Router();

function clean(value) {
  return sanitizeHtml(value || '', {
    allowedTags: [],
    allowedAttributes: {},
  }).trim();
}

function canMutateBlog(user, blog) {
  return user.role === 'ADMIN' || blog.createdBy.toString() === user.id;
}

router.get(
  '/',
  [
    query('search').optional().trim().isLength({ max: 80 }).withMessage('Search must be at most 80 characters'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const search = clean(req.query.search);
      const cacheKey = search ? null : 'blogs:all';
      const redis = getRedisClient();

      if (cacheKey && redis?.isOpen) {
        const cached = await redis.get(cacheKey);
        if (cached) return res.json(JSON.parse(cached));
      }

      const filter = search ? { $text: { $search: search } } : {};
      const blogs = await Blog.find(filter)
        .populate('createdBy', 'fullName email role profileImageUrl')
        .sort({ createdAt: -1 });

      const response = { success: true, count: blogs.length, blogs };
      if (cacheKey && redis?.isOpen) {
        await redis.set(cacheKey, JSON.stringify(response), { EX: 60 });
      }

      return res.json(response);
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  '/',
  authenticate,
  [
    body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters'),
    body('body').trim().isLength({ min: 10 }).withMessage('Body must be at least 10 characters'),
    body('coverImageURL').optional().trim().isLength({ max: 500 }).withMessage('Cover image URL is too long'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const blog = await Blog.create({
        title: clean(req.body.title),
        body: clean(req.body.body),
        coverImageURL: clean(req.body.coverImageURL),
        createdBy: req.user.id,
      });
      await clearBlogCache();
      const populatedBlog = await blog.populate('createdBy', 'fullName email role profileImageUrl');
      res.status(201).json({ success: true, message: 'Blog created successfully', blog: populatedBlog });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Valid blog id is required')],
  validate,
  async (req, res, next) => {
    try {
      const blog = await Blog.findById(req.params.id).populate('createdBy', 'fullName email role profileImageUrl');
      if (!blog) throw new AppError('Blog not found', 404);
      res.json({ success: true, blog });
    } catch (error) {
      next(error);
    }
  },
);

router.put(
  '/:id',
  authenticate,
  [
    param('id').isMongoId().withMessage('Valid blog id is required'),
    body('title').optional().trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters'),
    body('body').optional().trim().isLength({ min: 10 }).withMessage('Body must be at least 10 characters'),
    body('coverImageURL').optional().trim().isLength({ max: 500 }).withMessage('Cover image URL is too long'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const blog = await Blog.findById(req.params.id);
      if (!blog) throw new AppError('Blog not found', 404);
      if (!canMutateBlog(req.user, blog)) throw new AppError('Only the author or an admin can update this blog', 403);

      ['title', 'body', 'coverImageURL'].forEach((field) => {
        if (req.body[field] !== undefined) blog[field] = clean(req.body[field]);
      });

      await blog.save();
      await clearBlogCache();
      const populatedBlog = await blog.populate('createdBy', 'fullName email role profileImageUrl');
      res.json({ success: true, message: 'Blog updated successfully', blog: populatedBlog });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  '/:id',
  authenticate,
  [param('id').isMongoId().withMessage('Valid blog id is required')],
  validate,
  async (req, res, next) => {
    try {
      const blog = await Blog.findById(req.params.id);
      if (!blog) throw new AppError('Blog not found', 404);
      if (!canMutateBlog(req.user, blog)) throw new AppError('Only the author or an admin can delete this blog', 403);

      await blog.deleteOne();
      await clearBlogCache();
      res.json({ success: true, message: 'Blog deleted successfully' });
    } catch (error) {
      next(error);
    }
  },
);

module.exports = router;
