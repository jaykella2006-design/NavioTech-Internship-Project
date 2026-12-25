import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, CalendarDays, Check, CheckCircle2, Circle, Clock3, Edit3, Flame,
  LayoutList, LogOut, Menu, Plus, Sparkles, Target, Trash2, X, Zap
} from 'lucide-react';
import './styles.css';

const API = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Something went wrong.');
  return data;
}

function formatDate(value) {
  if (!value) return 'No due date';
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(value));
}

function isToday(value) {
  if (!value) return false;
  const date = new Date(value);
  const now = new Date();
  return date.toDateString() === now.toDateString();
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function update(key, value) { setForm((current) => ({ ...current, [key]: value })); }

  async function submit(event) {
    event.preventDefault(); setError(''); setLoading(true);
    try {
      const data = await request(`/auth/${mode === 'login' ? 'login' : 'register'}`, { method: 'POST', body: JSON.stringify(form) });
      localStorage.setItem('todo-token', data.token); onAuth(data.user, data.token);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }

  return (
    <main className="auth-shell">
      <section className="auth-visual">
        <div className="visual-top"><div className="brand-mark"><Check /></div><span>todo<span className="brand-dot">.</span>studio</span></div>
        <div className="visual-copy">
          <span className="eyebrow light"><Sparkles size={14} /> A clearer way forward</span>
          <h1>Make space for<br /><em>what matters.</em></h1>
          <p>Turn the swirl in your head into a calm, beautifully organized day.</p>
        </div>
        <div className="orbit-card card-one"><span className="mini-icon peach"><Flame size={15} /></span><div><strong>Ship the new launch</strong><small>Today · High priority</small></div><CheckCircle2 className="done-icon" size={20} /></div>
        <div className="orbit-card card-two"><span className="mini-icon mint"><Target size={15} /></span><div><strong>Find your focus</strong><small>3 of 5 tasks complete</small></div><span className="progress-ring">60%</span></div>
        <div className="visual-footer"><span>Built for humans with a lot on their mind.</span><span>✦</span></div>
      </section>
      <section className="auth-panel">
        <div className="auth-inner">
          <div className="mobile-brand"><div className="brand-mark"><Check /></div><span>todo<span className="brand-dot">.</span>studio</span></div>
          <div className="auth-heading"><span className="eyebrow">Your next chapter starts here</span><h2>{mode === 'login' ? 'Welcome back.' : 'Create your space.'}</h2><p>{mode === 'login' ? 'Pick up right where you left off.' : 'A little more intention, one task at a time.'}</p></div>
          <div className="auth-switch"><button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign in</button><button className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>Register</button></div>
          <form onSubmit={submit} className="auth-form">
            {mode === 'register' && <label>What should we call you?<input value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Alex Morgan" autoComplete="name" required /></label>}
            <label>Email address<input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" autoComplete="email" required /></label>
            <label>Password <span className="label-hint">{mode === 'register' ? '6+ characters' : 'Forgot it? Not yet — soon.'}</span><input type="password" value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="••••••••" minLength="6" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></label>
            {error && <div className="form-error">{error}</div>}
            <button className="primary-button full" disabled={loading}>{loading ? 'One moment…' : mode === 'login' ? 'Enter my studio' : 'Create my studio'}<ArrowRight size={18} /></button>
          </form>
          <p className="auth-note"><span>🔒</span> Your tasks are private, secure and yours alone.</p>
        </div>
      </section>
    </main>
  );
}

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState({ title: task?.title || '', description: task?.description || '', priority: task?.priority || 'medium', dueDate: task?.dueDate ? task.dueDate.slice(0, 10) : '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  function update(key, value) { setForm((current) => ({ ...current, [key]: value })); }
  async function submit(event) { event.preventDefault(); setError(''); setSaving(true); try { await onSave(form); onClose(); } catch (err) { setError(err.message); } finally { setSaving(false); } }
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className="modal"><div className="modal-head"><div><span className="eyebrow">{task ? 'Refine the details' : 'A fresh intention'}</span><h3>{task ? 'Edit task' : 'Add a new task'}</h3></div><button className="icon-button" onClick={onClose}><X size={20} /></button></div><form onSubmit={submit} className="task-form"><label>Task title<input autoFocus value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="What needs your attention?" required /></label><label>Notes <span className="label-hint">Optional</span><textarea value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="A little context goes a long way…" rows="3" /></label><div className="form-row"><label>Priority<select value={form.priority} onChange={(e) => update('priority', e.target.value)}><option value="low">Low & easy</option><option value="medium">Worth a focus block</option><option value="high">High priority</option></select></label><label>Due date<span className="label-hint">Optional</span><input type="date" value={form.dueDate} onChange={(e) => update('dueDate', e.target.value)} /></label></div>{error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : task ? 'Save changes' : 'Add to my list'}<ArrowRight size={17} /></button></div></form></div></div>;
}

function TaskCard({ task, onToggle, onEdit, onDelete }) {
  return <article className={`task-card ${task.completed ? 'completed' : ''}`}><button className="check-button" aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'} onClick={() => onToggle(task)}>{task.completed ? <Check size={17} /> : <Circle size={22} />}</button><div className="task-content"><h3>{task.title}</h3>{task.description && <p>{task.description}</p>}<div className="task-meta"><span className={`priority ${task.priority}`}><span />{task.priority} priority</span><span><CalendarDays size={14} />{formatDate(task.dueDate)}</span>{isToday(task.dueDate) && !task.completed && <span className="today-pill">Today</span>}</div></div><div className="task-actions"><button className="icon-button" onClick={() => onEdit(task)} aria-label="Edit task"><Edit3 size={16} /></button><button className="icon-button danger-hover" onClick={() => onDelete(task)} aria-label="Delete task"><Trash2 size={16} /></button></div></article>;
}

function Dashboard({ user, token, onLogout }) {
  const [tasks, setTasks] = useState([]); const [filter, setFilter] = useState('all'); const [modal, setModal] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [sidebarOpen, setSidebarOpen] = useState(false);
  const firstName = user.name.split(' ')[0];
  const todayLabel = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  const stats = useMemo(() => ({ total: tasks.length, done: tasks.filter((task) => task.completed).length, open: tasks.filter((task) => !task.completed).length, high: tasks.filter((task) => !task.completed && task.priority === 'high').length }), [tasks]);
  const visibleTasks = useMemo(() => tasks.filter((task) => filter === 'all' || (filter === 'open' ? !task.completed : task.completed)), [tasks, filter]);
  useEffect(() => { request('/tasks', { headers: { Authorization: `Bearer ${token}` } }).then((data) => setTasks(data.tasks)).catch((err) => setError(err.message)).finally(() => setLoading(false)); }, [token]);
  async function saveTask(values) { const isEditing = Boolean(modal?._id); const data = await request(isEditing ? `/tasks/${modal._id}` : '/tasks', { method: isEditing ? 'PATCH' : 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(values) }); setTasks((current) => isEditing ? current.map((task) => task._id === data.task._id ? data.task : task) : [data.task, ...current]); }
  async function toggleTask(task) { const data = await request(`/tasks/${task._id}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ completed: !task.completed }) }); setTasks((current) => current.map((item) => item._id === data.task._id ? data.task : item)); }
  async function deleteTask(task) { if (!window.confirm(`Delete “${task.title}”?`)) return; await request(`/tasks/${task._id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }); setTasks((current) => current.filter((item) => item._id !== task._id)); }
  return <div className="app-shell"><aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}><div className="sidebar-brand"><div className="brand-mark"><Check /></div><span>todo<span className="brand-dot">.</span>studio</span></div><div className="side-nav"><span className="nav-label">Workspace</span><button className="nav-item active"><LayoutList size={18} />All tasks<span className="nav-count">{stats.open}</span></button><button className="nav-item" onClick={() => { setFilter('open'); setSidebarOpen(false); }}><Clock3 size={18} />In progress</button><button className="nav-item" onClick={() => { setFilter('done'); setSidebarOpen(false); }}><CheckCircle2 size={18} />Completed</button><span className="nav-label space-top">Your rhythm</span><div className="side-tip"><span className="tip-spark"><Zap size={15} fill="currentColor" /></span><div><strong>Keep the streak alive</strong><small>{stats.done > 0 ? `${stats.done} little wins so far.` : 'Your first win is waiting.'}</small></div></div></div><div className="sidebar-user"><div className="avatar">{user.name.slice(0, 2).toUpperCase()}</div><div className="user-details"><strong>{user.name}</strong><small>{user.email}</small></div><button className="icon-button" onClick={onLogout} aria-label="Sign out"><LogOut size={17} /></button></div></aside><main className="main-area"><header className="topbar"><button className="menu-button" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={21} /></button><div className="breadcrumb"><span>My workspace</span><ArrowRight size={14} /><strong>All tasks</strong></div><div className="topbar-actions"><span className="date-chip"><CalendarDays size={15} />{todayLabel}</span><button className="avatar top-avatar">{user.name.slice(0, 2).toUpperCase()}</button></div></header><div className="content"><section className="welcome-row"><div><span className="eyebrow"><Sparkles size={14} />{todayLabel}</span><h1>Good morning, {firstName}<span className="wave">✦</span></h1><p>Small steps add up to something extraordinary.</p></div><button className="primary-button" onClick={() => setModal({})}><Plus size={19} />New task</button></section>{error && <div className="banner-error">{error}</div>}<section className="stats-grid"><div className="stat-card dark"><div className="stat-top"><span>Open tasks</span><span className="stat-icon"><LayoutList size={17} /></span></div><strong>{stats.open}</strong><small><span className="up-arrow">↗</span> {stats.total ? Math.round((stats.open / stats.total) * 100) : 0}% of your list</small></div><div className="stat-card"><div className="stat-top"><span>Completed</span><span className="stat-icon mint-icon"><CheckCircle2 size={17} /></span></div><strong>{stats.done}</strong><small>Keep the momentum going</small></div><div className="stat-card"><div className="stat-top"><span>High priority</span><span className="stat-icon peach-icon"><Flame size={17} /></span></div><strong>{stats.high}</strong><small>{stats.high ? 'Give these your best focus' : 'Nothing urgent today'}</small></div><div className="stat-card"><div className="stat-top"><span>Focus score</span><span className="stat-icon lavender-icon"><Target size={17} /></span></div><strong>{stats.total ? Math.round((stats.done / stats.total) * 100) : 0}<sup>%</sup></strong><small>Progress is a practice</small></div></section><section className="tasks-section"><div className="section-head"><div><h2>Your tasks</h2><span>{visibleTasks.length} {filter === 'all' ? 'total' : filter === 'open' ? 'in progress' : 'completed'}</span></div><div className="filter-tabs"><button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button><button className={filter === 'open' ? 'active' : ''} onClick={() => setFilter('open')}>Open</button><button className={filter === 'done' ? 'active' : ''} onClick={() => setFilter('done')}>Done</button></div></div>{loading ? <div className="empty-state"><div className="loading-dot" /><p>Gathering your thoughts…</p></div> : visibleTasks.length ? <div className="task-list">{visibleTasks.map((task) => <TaskCard key={task._id} task={task} onToggle={toggleTask} onEdit={(item) => setModal(item)} onDelete={deleteTask} />)}</div> : <div className="empty-state"><div className="empty-icon"><Sparkles size={22} /></div><h3>{filter === 'done' ? 'Your wins will live here.' : 'Your list is a blank canvas.'}</h3><p>{filter === 'done' ? 'Complete a task and give yourself credit.' : 'Add one small thing and make your day feel lighter.'}</p><button className="secondary-button" onClick={() => setModal({})}><Plus size={17} />Add your first task</button></div>}</section></div></main>{modal && <TaskModal task={modal._id ? modal : null} onClose={() => setModal(null)} onSave={saveTask} />}</div>;
}

function App() {
  const [auth, setAuth] = useState(() => ({ user: null, token: localStorage.getItem('todo-token') }));
  const [checking, setChecking] = useState(Boolean(auth.token));
  useEffect(() => { if (!auth.token) return; request('/auth/me', { headers: { Authorization: `Bearer ${auth.token}` } }).then((data) => setAuth({ user: data.user, token: auth.token })).catch(() => { localStorage.removeItem('todo-token'); setAuth({ user: null, token: null }); }).finally(() => setChecking(false)); }, []);
  if (checking) return <div className="splash"><div className="brand-mark"><Check /></div><span>todo<span className="brand-dot">.</span>studio</span></div>;
  if (!auth.user) return <AuthScreen onAuth={(user, token) => setAuth({ user, token })} />;
  return <Dashboard {...auth} onLogout={() => { localStorage.removeItem('todo-token'); setAuth({ user: null, token: null }); }} />;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
