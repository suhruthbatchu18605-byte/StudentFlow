import { requireAuth } from '../auth.js';
import { getAssignments, getProfile, getSubjects, getTasks } from '../db.js';
import { renderBarChart, renderDoughnutChart } from '../charts.js';
import { escapeHtml, renderAppShell, setLoading, showToast } from '../ui.js';
import {
  computeDashboardStats,
  computeMonthlyProductivity,
  computeSubjectProgress,
  computeWeeklyProductivity,
} from '../validators.js';

const user = await requireAuth();
if (user) {
  initAnalytics();
}

async function initAnalytics() {
  try {
    setLoading(true, 'Calculating analytics...');
    const [profile, subjects, assignments, tasks] = await Promise.all([
      getProfile().catch(() => null),
      getSubjects(),
      getAssignments(),
      getTasks(),
    ]);

    renderAppShell({
      activePage: 'analytics',
      title: 'Analytics',
      user,
      profile,
    });

    const stats = computeDashboardStats(assignments, tasks);
    const taskRate = stats.totalTasks === 0 ? 0 : Math.round((stats.completedTasks / stats.totalTasks) * 100);

    document.getElementById('analytics-kpis').innerHTML = `
      <div class="stat-card">
        <div>
          <div class="stat-label">Assignment Completion</div>
          <div class="stat-value">${stats.completionPercentage}%</div>
          <div class="stat-meta">${stats.completedAssignments} of ${stats.totalAssignments} completed</div>
        </div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Task Completion</div>
          <div class="stat-value">${taskRate}%</div>
          <div class="stat-meta">${stats.completedTasks} of ${stats.totalTasks} daily tasks</div>
        </div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Active Subjects</div>
          <div class="stat-value">${subjects.length}</div>
          <div class="stat-meta">Tracked in database</div>
        </div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Overdue Rate</div>
          <div class="stat-value">${stats.totalAssignments === 0 ? 0 : Math.round((stats.overdueAssignments / stats.totalAssignments) * 100)}%</div>
          <div class="stat-meta">${stats.overdueAssignments} overdue assignments</div>
        </div>
      </div>
    `;

    const weekly = computeWeeklyProductivity(assignments, tasks);
    renderBarChart('analytics-weekly-chart', {
      labels: weekly.labels,
      stacked: true,
      datasets: [
        { label: 'Assignments', data: weekly.assignmentCounts, backgroundColor: '#2563eb', borderRadius: 5 },
        { label: 'Tasks', data: weekly.taskCounts, backgroundColor: '#60a5fa', borderRadius: 5 },
      ],
    });

    const monthly = computeMonthlyProductivity(assignments, tasks);
    renderBarChart('analytics-monthly-chart', {
      labels: monthly.labels,
      datasets: [
        { label: 'Assignments', data: monthly.assignmentCounts, backgroundColor: '#1d4ed8', borderRadius: 5 },
        { label: 'Tasks', data: monthly.taskCounts, backgroundColor: '#93c5fd', borderRadius: 5 },
      ],
    });

    const subjectProgress = computeSubjectProgress(subjects, assignments);
    const subjContainer = document.getElementById('subject-progress-list');
    if (!subjectProgress.length) {
      subjContainer.innerHTML = `<div class="empty-state"><div class="empty-state-title">No subjects yet</div><p>Add subjects to view subject-wise analytics.</p></div>`;
    } else {
      subjContainer.innerHTML = subjectProgress
        .map(
          (s) => `
          <div style="margin-bottom:16px;">
            <div style="display:flex;justify-content:space-between;font-size:0.88rem;font-weight:600;margin-bottom:6px;">
              <span>${escapeHtml(s.name)}</span>
              <span>${s.completed}/${s.total} (${s.rate}%)</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${s.rate}%;background:${escapeHtml(s.color)};"></div>
            </div>
          </div>
        `
        )
        .join('');
    }

    const high = assignments.filter((a) => a.priority === 'High').length;
    const med = assignments.filter((a) => a.priority === 'Medium').length;
    const low = assignments.filter((a) => a.priority === 'Low').length;
    renderDoughnutChart('priority-chart', {
      labels: ['High Priority', 'Medium Priority', 'Low Priority'],
      data: [high, med, low],
      colors: ['#ef4444', '#f59e0b', '#64748b'],
    });
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}
