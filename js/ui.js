import { logoutStudent } from './auth.js';
import { isSupabaseConfigured } from './config.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDateOnly(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function toLocalDateTimeInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function getPriorityBadge(priority) {
  const map = {
    Low: 'badge-low',
    Medium: 'badge-medium',
    High: 'badge-high',
  };
  return `<span class="badge ${map[priority] || 'badge-medium'}">${escapeHtml(priority)}</span>`;
}

export function getStatusBadge(status, isOverdue = false) {
  if (isOverdue && status !== 'Completed') {
    return `<span class="badge badge-overdue">Overdue</span>`;
  }
  const map = {
    Pending: 'badge-pending',
    'In Progress': 'badge-in-progress',
    Completed: 'badge-completed',
  };
  return `<span class="badge ${map[status] || 'badge-pending'}">${escapeHtml(status)}</span>`;
}

export function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4200);
}

export function setLoading(active, text = 'Loading...') {
  let overlay = document.getElementById('loading-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'loading-overlay';
    overlay.className = 'loading-overlay';
    overlay.innerHTML = `
      <div class="spinner"></div>
      <div id="loading-text" style="font-weight:600;color:var(--text-secondary);"></div>
    `;
    document.body.appendChild(overlay);
  }
  const textEl = document.getElementById('loading-text');
  if (textEl) textEl.textContent = text;
  overlay.classList.toggle('open', active);
}

export function confirmDelete({ title = 'Confirm Delete', message = 'Are you sure? This action cannot be undone.' } = {}) {
  return new Promise((resolve) => {
    let backdrop = document.getElementById('confirm-delete-modal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'confirm-delete-modal';
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal" style="max-width:420px;">
          <div class="modal-header">
            <h3 class="modal-title" id="confirm-delete-title"></h3>
          </div>
          <div class="modal-body">
            <p id="confirm-delete-msg" style="color:var(--text-secondary);"></p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="confirm-delete-cancel">Cancel</button>
            <button type="button" class="btn btn-danger" id="confirm-delete-ok">Delete</button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);
    }

    document.getElementById('confirm-delete-title').textContent = title;
    document.getElementById('confirm-delete-msg').textContent = message;
    backdrop.classList.add('open');

    const cleanup = (result) => {
      backdrop.classList.remove('open');
      resolve(result);
    };

    document.getElementById('confirm-delete-cancel').onclick = () => cleanup(false);
    document.getElementById('confirm-delete-ok').onclick = () => cleanup(true);
  });
}

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', href: '/pages/dashboard.html', icon: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>' },
  { key: 'assignments', label: 'Assignments', href: '/pages/assignments.html', icon: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>' },
  { key: 'tasks', label: 'Daily Tasks', href: '/pages/tasks.html', icon: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
  { key: 'subjects', label: 'Subjects', href: '/pages/subjects.html', icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' },
  { key: 'calendar', label: 'Calendar', href: '/pages/calendar.html', icon: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
  { key: 'analytics', label: 'Analytics', href: '/pages/analytics.html', icon: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>' },
];

const ACCOUNT_ITEMS = [
  { key: 'profile', label: 'Profile', href: '/pages/profile.html', icon: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>' },
  { key: 'settings', label: 'Settings', href: '/pages/settings.html', icon: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>' },
];

export function renderAppShell({ activePage, title, user, profile, actionHtml = '' }) {
  const displayName = profile?.full_name || user?.user_metadata?.full_name || 'Student';
  const email = user?.email || '';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('') || 'S';

  const renderLinks = (items) =>
    items
      .map(
        (item) => `
      <a href="${item.href}" class="nav-link ${activePage === item.key ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${item.icon}</svg>
        <span>${item.label}</span>
      </a>`
      )
      .join('');

  const shell = document.getElementById('app-shell');
  if (!shell) return;

  const existingMain = document.getElementById('page-content');
  const mainContentHtml = existingMain ? existingMain.innerHTML : '';

  shell.innerHTML = `
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-header">
        <a href="/pages/dashboard.html" class="sidebar-brand" style="text-decoration:none;">
          <img src="/assets/logo.svg" alt="StudentFlow Logo" />
          <span>StudentFlow</span>
        </a>
      </div>
      <nav class="sidebar-nav">
        <div class="nav-section-label">Workspace</div>
        ${renderLinks(NAV_ITEMS)}
        <div class="nav-section-label">Account</div>
        ${renderLinks(ACCOUNT_ITEMS)}
      </nav>
      <div class="sidebar-footer">
        <div class="user-mini-card">
          <div class="user-avatar">${escapeHtml(initials)}</div>
          <div class="user-mini-info">
            <div class="user-mini-name">${escapeHtml(displayName)}</div>
            <div class="user-mini-email">${escapeHtml(email)}</div>
          </div>
        </div>
        <button type="button" class="btn btn-secondary" id="logout-btn" style="width:100%;">
          Sign Out
        </button>
      </div>
    </aside>
    <div class="main-wrapper">
      <header class="topbar">
        <div class="topbar-left">
          <button type="button" class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          <h1 class="page-title">${escapeHtml(title)}</h1>
        </div>
        <div class="topbar-actions">${actionHtml}</div>
      </header>
      <main class="page-content" id="page-content">${mainContentHtml}</main>
    </div>
  `;

  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const toggleMenu = (open) => {
    sidebar.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
  };

  document.getElementById('mobile-menu-btn')?.addEventListener('click', () => toggleMenu(true));
  backdrop?.addEventListener('click', () => toggleMenu(false));
  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    setLoading(true, 'Signing out...');
    await logoutStudent();
  });
}

export function renderSetupBannerIfNeeded(containerId) {
  if (isSupabaseConfigured()) return false;
  const el = document.getElementById(containerId);
  if (el) {
    el.innerHTML = `
      <div class="alert alert-warning">
        <strong>Supabase Setup Required:</strong> Update <code>js/config.js</code> with your Supabase Project URL and Publishable Key, and run <code>database/01_schema.sql</code> and <code>database/02_rls_policies.sql</code> in the Supabase SQL Editor.
      </div>
    `;
  }
  return true;
}
