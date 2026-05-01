import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Edit3,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react';
import './styles.css';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const emptyAuthForm = { fullName: '', email: '', password: '', role: 'USER' };
const emptyBlogForm = { title: '', body: '', coverImageURL: '' };

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [blogs, setBlogs] = useState([]);
  const [selectedBlog, setSelectedBlog] = useState(null);
  const [editingId, setEditingId] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState(emptyAuthForm);
  const [blogForm, setBlogForm] = useState(emptyBlogForm);

  async function api(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Request failed');
    return data;
  }

  async function loadBlogs(query = search) {
    try {
      const suffix = query ? `?search=${encodeURIComponent(query)}` : '';
      const data = await api(`/blogs${suffix}`);
      setBlogs(data.blogs);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    loadBlogs('');
  }, []);

  useEffect(() => {
    const idFromUrl = window.location.pathname.split('/blogs/')[1];
    if (idFromUrl && blogs.length) {
      setSelectedBlog(blogs.find((blog) => blog._id === idFromUrl) || null);
    }
  }, [blogs]);

  async function submitAuth(event) {
    event.preventDefault();
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const payload = authMode === 'login'
        ? { email: authForm.email, password: authForm.password }
        : authForm;

      const data = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function submitBlog(event) {
    event.preventDefault();
    try {
      const data = await api(editingId ? `/blogs/${editingId}` : '/blogs', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(blogForm),
      });

      setMessage(data.message);
      setEditingId('');
      setBlogForm(emptyBlogForm);
      setSelectedBlog(data.blog);
      window.history.pushState({}, '', `/blogs/${data.blog._id}`);
      loadBlogs();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function deleteBlog(id) {
    try {
      const data = await api(`/blogs/${id}`, { method: 'DELETE' });
      setMessage(data.message);
      goHome();
      loadBlogs();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function logout() {
    setToken('');
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setMessage('Logged out successfully');
  }

  function openBlog(blog) {
    setSelectedBlog(blog);
    window.history.pushState({}, '', `/blogs/${blog._id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goHome() {
    setSelectedBlog(null);
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startEdit(blog) {
    setEditingId(blog._id);
    setBlogForm({
      title: blog.title,
      body: blog.body,
      coverImageURL: blog.coverImageURL || '',
    });
    goHome();
  }

  function canManage(blog) {
    const authorId = blog.createdBy?._id || blog.createdBy?.id || blog.createdBy;
    return user && (user.role === 'ADMIN' || authorId === user.id || authorId === user._id);
  }

  return (
    <main>
      <Header blogs={blogs} user={user} onHome={goHome} onRefresh={loadBlogs} />

      <section className="workspace">
        {message && <div className="notice">{message}</div>}

        <div className="layout">
          <aside className="sidebar">
            <AuthBox
              user={user}
              mode={authMode}
              form={authForm}
              onModeChange={setAuthMode}
              onFormChange={setAuthForm}
              onSubmit={submitAuth}
              onLogout={logout}
            />

            <BlogEditor
              token={token}
              editing={Boolean(editingId)}
              form={blogForm}
              onFormChange={setBlogForm}
              onSubmit={submitBlog}
              onCancel={() => {
                setEditingId('');
                setBlogForm(emptyBlogForm);
              }}
            />
          </aside>

          <section className="content">
            {selectedBlog ? (
              <BlogDetails
                blog={selectedBlog}
                canEdit={canManage(selectedBlog)}
                onBack={goHome}
                onEdit={startEdit}
                onDelete={deleteBlog}
              />
            ) : (
              <BlogList
                blogs={blogs}
                search={search}
                canManage={canManage}
                onSearch={setSearch}
                onSubmitSearch={loadBlogs}
                onOpen={openBlog}
                onEdit={startEdit}
                onDelete={deleteBlog}
              />
            )}
          </section>
        </div>
      </section>
    </main>
  );
}

function Header({ blogs, user, onHome, onRefresh }) {
  return (
    <header className="hero">
      <nav className="nav">
        <button className="brand brandButton" type="button" onClick={onHome}>
          <BookOpen size={22} />
          <span>Blogify</span>
        </button>
        <div className="navActions">
          <a href="http://localhost:5000/api-docs" target="_blank" rel="noreferrer">API Docs</a>
          <button className="iconButton ghost" type="button" onClick={() => onRefresh()} title="Refresh blogs">
            <RefreshCw size={18} />
          </button>
        </div>
      </nav>

      <section className="heroContent">
        <div>
          <p className="eyebrow">Blogapp homepage</p>
          <h1>Read the latest blogs from one place.</h1>
          <p className="subcopy">Browse posts, open any blog, and manage only the blogs you own.</p>
        </div>
        <div className="statStrip">
          <div><strong>{blogs.length}</strong><span>Posts</span></div>
          <div><strong>{user ? user.role : 'Guest'}</strong><span>Access</span></div>
          <div><strong>v1</strong><span>API</span></div>
        </div>
      </section>
    </header>
  );
}

function AuthBox({ user, mode, form, onModeChange, onFormChange, onSubmit, onLogout }) {
  if (user) {
    return (
      <section className="panel account">
        <div className="avatar"><ShieldCheck size={24} /></div>
        <div>
          <h2>{user.fullName}</h2>
          <p>{user.email}</p>
        </div>
        <span>{user.role}</span>
        <button type="button" className="secondaryButton" onClick={onLogout}>
          <LogOut size={16} /> Logout
        </button>
      </section>
    );
  }

  return (
    <section className="panel">
      <form onSubmit={onSubmit} className="form">
        <div className="sectionTitle">
          <UserRound size={18} />
          <h2>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
        </div>

        <div className="segmented">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => onModeChange('login')}>Login</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => onModeChange('register')}>Register</button>
        </div>

        {mode === 'register' && (
          <div className="twoFields">
            <label>Full name
              <input value={form.fullName} onChange={(e) => onFormChange({ ...form, fullName: e.target.value })} />
            </label>
            <label>Role
              <select value={form.role} onChange={(e) => onFormChange({ ...form, role: e.target.value })}>
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </label>
          </div>
        )}

        <label>Email
          <input type="email" value={form.email} onChange={(e) => onFormChange({ ...form, email: e.target.value })} />
        </label>
        <label>Password
          <input type="password" value={form.password} onChange={(e) => onFormChange({ ...form, password: e.target.value })} />
        </label>
        <button type="submit" className="primaryButton">{mode === 'login' ? 'Login' : 'Create account'}</button>
      </form>
    </section>
  );
}

function BlogEditor({ token, editing, form, onFormChange, onSubmit, onCancel }) {
  return (
    <section className="panel">
      <form onSubmit={onSubmit} className="form">
        <div className="sectionTitle">
          <Plus size={18} />
          <h2>{editing ? 'Edit Your Blog' : 'New Blog'}</h2>
        </div>

        <label>Title
          <input value={form.title} onChange={(e) => onFormChange({ ...form, title: e.target.value })} />
        </label>
        <label>Cover URL
          <input value={form.coverImageURL} onChange={(e) => onFormChange({ ...form, coverImageURL: e.target.value })} />
        </label>
        <label>Body
          <textarea rows="7" value={form.body} onChange={(e) => onFormChange({ ...form, body: e.target.value })} />
        </label>

        <div className="buttonRow">
          <button type="submit" className="primaryButton" disabled={!token}>
            <Plus size={16} /> {editing ? 'Save' : 'Publish'}
          </button>
          {editing && <button type="button" className="secondaryButton" onClick={onCancel}>Cancel</button>}
        </div>
      </form>
    </section>
  );
}

function BlogList({ blogs, search, canManage, onSearch, onSubmitSearch, onOpen, onEdit, onDelete }) {
  return (
    <>
      <div className="toolbar">
        <div>
          <p className="eyebrow">Home</p>
          <h2>All Blogs</h2>
        </div>
        <form className="search" onSubmit={(event) => {
          event.preventDefault();
          onSubmitSearch(search);
        }}>
          <Search size={17} />
          <input placeholder="Search posts" value={search} onChange={(event) => onSearch(event.target.value)} />
        </form>
      </div>

      <div className="feed">
        {blogs.length === 0 ? (
          <EmptyState title="No blogs yet" text="Login and publish the first post." />
        ) : blogs.map((blog) => (
          <BlogCard
            key={blog._id}
            blog={blog}
            canEdit={canManage(blog)}
            onOpen={onOpen}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </>
  );
}

function BlogCard({ blog, canEdit, onOpen, onEdit, onDelete }) {
  return (
    <article className="card">
      <button className="postLink" type="button" onClick={() => onOpen(blog)}>
        <div className="cover"><Cover blog={blog} /></div>
        <div className="cardBody">
          <BlogMeta blog={blog} canEdit={canEdit} />
          <h3>{blog.title}</h3>
          <p>{getExcerpt(blog.body)}</p>
        </div>
      </button>

      {canEdit && (
        <div className="actions">
          <button type="button" onClick={() => onEdit(blog)} title="Edit blog"><Edit3 size={16} /></button>
          <button type="button" onClick={() => onDelete(blog._id)} title="Delete blog"><Trash2 size={16} /></button>
        </div>
      )}
    </article>
  );
}

function BlogDetails({ blog, canEdit, onBack, onEdit, onDelete }) {
  return (
    <section className="blogPage">
      <button className="backButton" type="button" onClick={onBack}>
        <ArrowLeft size={17} /> Back to blogs
      </button>

      <article className="fullPost">
        <div className="fullPostCover"><Cover blog={blog} large /></div>
        <div className="fullPostBody">
          <BlogMeta blog={blog} canEdit={canEdit} />
          <h2>{blog.title}</h2>
          <p>{blog.body}</p>

          {canEdit && (
            <div className="buttonRow">
              <button type="button" className="primaryButton" onClick={() => onEdit(blog)}>
                <Edit3 size={16} /> Edit post
              </button>
              <button type="button" className="secondaryButton" onClick={() => onDelete(blog._id)}>
                <Trash2 size={16} /> Delete
              </button>
            </div>
          )}
        </div>
      </article>
    </section>
  );
}

function Cover({ blog, large = false }) {
  if (blog.coverImageURL) return <img src={blog.coverImageURL} alt="" />;
  return <BookOpen size={large ? 44 : 34} />;
}

function BlogMeta({ blog, canEdit }) {
  return (
    <div className="postMeta">
      <span>{blog.createdBy?.fullName || 'Unknown author'}</span>
      <span><CalendarDays size={14} /> {new Date(blog.createdAt).toLocaleDateString()}</span>
      <span className={canEdit ? 'badge allowed' : 'badge readonly'}>{canEdit ? 'Can edit' : 'Read only'}</span>
    </div>
  );
}

function EmptyState({ title, text }) {
  return (
    <div className="emptyState">
      <BookOpen size={30} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

function getExcerpt(text = '') {
  return text.length > 170 ? `${text.slice(0, 170).trim()}...` : text;
}

createRoot(document.getElementById('root')).render(<App />);
