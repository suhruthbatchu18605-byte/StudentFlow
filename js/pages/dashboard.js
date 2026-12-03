import { requireAuth } from '../auth.js';
import { getAssignments, getProfile, getTasks } from '../db.js';
import { renderBarChart, renderDoughnutChart } from '../charts.js';
import {
  escapeHtml,
  formatDateOnly,
  formatDateTime,
  getPriorityBadge,
  getStatusBadge,
  renderAppShell,
  setLoading,
  showToast,
} from '../ui.js';
import {
  computeDashboardStats,
  computeWeeklyProductivity,
  isAssignmentOverdue,
} from '../validators.js';

const user = await requireAuth();
if (user) {
  initDashboard();
}

async function initDashboard() {
  try {
    setLoading(true, 'Loading dashboard...');
    const [profile, assignments, tasks] = await Promise.all([
      getProfile().catch(() => null),
      getAssignments(),
      getTasks(),
    ]);

    renderAppShell({
      activePage: 'dashboard',
      title: 'Dashboard',
      user,
      profile,
      actionHtml: `
        <a href="/pages/assignments.html" class="btn btn-primary btn-sm">+ New Assignment</a>
        <a href="/pages/tasks.html" class="btn btn-secondary btn-sm">+ New Task</a>
      `,
    });

    const stats = computeDashboardStats(assignments, tasks);
    renderStats(stats);
    renderCharts(assignments, tasks, stats);
    renderUpcomingDeadlines(assignments);
    renderDashboardTasks(tasks);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}

function renderStats(stats) {
  const container = document.getElementById('dashboard-stats');
  container.innerHTML = `
    <div class="stat-card">
      <div>
        <div class="stat-label">Total Assignments</div>
        <div class="stat-value">${stats.totalAssignments}</div>
        <div class="stat-meta">${stats.completionPercentage}% overall completion</div>
      </div>
      <div class="stat-icon blue">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>
      </div>
    </div>
    <div class="stat-card">
      <div>
        <div class="stat-label">Pending Assignments</div>
        <div class="stat-value">${stats.pendingAssignments}</div>
        <div class="stat-meta">Pending &amp; in progress</div>
      </div>
      <div class="stat-icon amber">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      </div>
    </div>
    <div class="stat-card">
      <div>
        <div class="stat-label">Completed</div>
        <div class="stat-value">${stats.completedAssignments}</div>
        <div class="stat-meta">Assignments finished</div>
      </div>
      <div class="stat-icon green">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      </div>
    </div>
    <div class="stat-card">
      <div>
        <div class="stat-label">Overdue</div>
        <div class="stat-value">${stats.overdueAssignments}</div>
        <div class="stat-meta">Needs immediate attention</div>
      </div>
      <div class="stat-icon red">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      </div>
    </div>
    <div class="stat-card">
      <div>
        <div class="stat-label">Daily Tasks</div>
        <div class="stat-value">${stats.totalTasks}</div>
        <div class="stat-meta">${stats.completedTasks} completed</div>
      </div>
      <div class="stat-icon blue">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
      </div>
    </div>
  `;

  const badge = document.getElementById('completion-badge');
  if (badge) badge.textContent = `${stats.completionPercentage}% Complete`;
}

function renderCharts(assignments, tasks, stats) {
  const inProgress = assignments.filter((a) => a.status === 'In Progress').length;
  const pendingOnly = assignments.filter((a) => a.status === 'Pending' && !isAssignmentOverdue(a)).length;

  renderDoughnutChart('assignment-status-chart', {
    labels: ['Completed', 'In Progress', 'Pending', 'Overdue'],
    data: [stats.completedAssignments, inProgress, pendingOnly, stats.overdueAssignments],
    colors: ['#10b981', '#2563eb', '#f59e0b', '#ef4444'],
  });

  const weekly = computeWeeklyProductivity(assignments, tasks);
  renderBarChart('weekly-productivity-chart', {
    labels: weekly.labels,
    datasets: [
      {
        label: 'Assignments Completed',
        data: weekly.assignmentCounts,
        backgroundColor: '#2563eb',
        borderRadius: 6,
      },
      {
        label: 'Tasks Completed',
        data: weekly.taskCounts,
        backgroundColor: '#93c5fd',
        borderRadius: 6,
      },
    ],
  });
}

function renderUpcomingDeadlines(assignments) {
  const container = document.getElementById('upcoming-deadlines-list');
  const upcoming = assignments.filter((a) => a.status !== 'Completed').slice(0, 6);

  if (!upcoming.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-title">No pending deadlines</div>
        <p>You're all caught up! Add a new assignment to track its deadline.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = upcoming
    .map((a) => {
      const overdue = isAssignmentOverdue(a);
      const subj = a.subjects;
      return `
        <div class="deadline-item">
          <div>
            <div class="deadline-title">${escapeHtml(a.title)}</div>
            <div class="deadline-meta">
              ${subj ? `<span class="subject-pill"><span class="subject-dot" style="background:${escapeHtml(subj.color)}"></span>${escapeHtml(subj.name)}</span>` : ''}
              <span>Due ${escapeHtml(formatDateTime(a.due_date))}</span>
            </div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            ${getPriorityBadge(a.priority)}
            ${getStatusBadge(a.status, overdue)}
          </div>
        </div>
      `;
    })
    .join('');
}

function renderDashboardTasks(tasks) {
  const container = document.getElementById('dashboard-tasks-list');
  const pending = tasks.filter((t) => !t.is_completed && t.status !== 'Completed').slice(0, 6);

  if (!pending.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-title">No pending daily tasks</div>
        <p>Create daily study tasks to stay organized.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = pending
    .map(
      (t) => `
      <div class="deadline-item">
        <div>
          <div class="deadline-title">${escapeHtml(t.title)}</div>
          <div class="deadline-meta">Due ${escapeHtml(formatDateOnly(t.due_date))}</div>
        </div>
        ${getPriorityBadge(t.priority)}
      </div>
    `
    )
    .join('');
}
