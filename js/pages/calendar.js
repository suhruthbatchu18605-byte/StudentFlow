import { requireAuth } from '../auth.js';
import { getAssignments, getProfile, getTasks } from '../db.js';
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
import { isAssignmentOverdue } from '../validators.js';

let assignments = [];
let tasks = [];
let currentMonth = new Date();
currentMonth.setDate(1);

const user = await requireAuth();
if (user) {
  initCalendar();
}

async function initCalendar() {
  try {
    setLoading(true, 'Loading calendar...');
    const [profile, loadedAssignments, loadedTasks] = await Promise.all([
      getProfile().catch(() => null),
      getAssignments(),
      getTasks(),
    ]);
    assignments = loadedAssignments;
    tasks = loadedTasks;

    renderAppShell({
      activePage: 'calendar',
      title: 'Calendar & Deadlines',
      user,
      profile,
    });

    bindEvents();
    renderCalendar();
    renderOverdueList();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}

function bindEvents() {
  document.getElementById('prev-month-btn')?.addEventListener('click', () => {
    currentMonth.setMonth(currentMonth.getMonth() - 1);
    renderCalendar();
  });
  document.getElementById('next-month-btn')?.addEventListener('click', () => {
    currentMonth.setMonth(currentMonth.getMonth() + 1);
    renderCalendar();
  });
  document.getElementById('today-btn')?.addEventListener('click', () => {
    currentMonth = new Date();
    currentMonth.setDate(1);
    renderCalendar();
    showDayDetails(new Date().toISOString().slice(0, 10));
  });
}

function renderCalendar() {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const label = document.getElementById('calendar-month-label');
  label.textContent = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const todayIso = new Date().toISOString().slice(0, 10);

  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    .map((d) => `<div class="calendar-weekday">${d}</div>`)
    .join('');

  const cells = [];
  for (let i = firstWeekday - 1; i >= 0; i -= 1) {
    const dayNum = prevMonthDays - i;
    cells.push(`<div class="calendar-day other-month"><span class="calendar-day-num">${dayNum}</span></div>`);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateIso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayAssignments = assignments.filter((a) => a.due_date.slice(0, 10) === dateIso);
    const dayTasks = tasks.filter((t) => t.due_date === dateIso);

    const chips = [
      ...dayAssignments.slice(0, 2).map((a) => {
        const cls = a.status === 'Completed' ? 'completed' : isAssignmentOverdue(a) ? 'overdue' : 'assignment';
        return `<div class="calendar-chip ${cls}" title="${escapeHtml(a.title)}">${escapeHtml(a.title)}</div>`;
      }),
      ...dayTasks.slice(0, 2).map((t) => {
        const cls = t.is_completed ? 'completed' : 'task';
        return `<div class="calendar-chip ${cls}" title="${escapeHtml(t.title)}">&#9745; ${escapeHtml(t.title)}</div>`;
      }),
    ];

    const extra = dayAssignments.length + dayTasks.length - chips.length;
    if (extra > 0) {
      chips.push(`<div style="font-size:0.7rem;color:var(--text-muted);font-weight:600;">+${extra} more</div>`);
    }

    cells.push(`
      <div class="calendar-day ${dateIso === todayIso ? 'today' : ''}" data-date="${dateIso}">
        <span class="calendar-day-num">${day}</span>
        ${chips.join('')}
      </div>
    `);
  }

  const totalCells = cells.length;
  const trailing = (7 - (totalCells % 7)) % 7;
  for (let i = 1; i <= trailing; i += 1) {
    cells.push(`<div class="calendar-day other-month"><span class="calendar-day-num">${i}</span></div>`);
  }

  const grid = document.getElementById('calendar-grid');
  grid.innerHTML = weekdays + cells.join('');

  grid.querySelectorAll('.calendar-day[data-date]').forEach((el) => {
    el.addEventListener('click', () => showDayDetails(el.dataset.date));
  });
}

function showDayDetails(dateIso) {
  document.getElementById('selected-day-title').textContent = `Schedule for ${formatDateOnly(dateIso)}`;
  const body = document.getElementById('selected-day-body');
  const dayAssignments = assignments.filter((a) => a.due_date.slice(0, 10) === dateIso);
  const dayTasks = tasks.filter((t) => t.due_date === dateIso);

  if (!dayAssignments.length && !dayTasks.length) {
    body.innerHTML = `<p style="color:var(--text-muted);">No assignments or tasks scheduled for this date.</p>`;
    return;
  }

  body.innerHTML = `
    ${dayAssignments
      .map((a) => {
        const overdue = isAssignmentOverdue(a);
        return `
          <div class="deadline-item">
            <div>
              <div class="deadline-title">${escapeHtml(a.title)}</div>
              <div class="deadline-meta">Assignment &bull; ${escapeHtml(formatDateTime(a.due_date))}</div>
            </div>
            <div style="display:flex;gap:6px;">
              ${getPriorityBadge(a.priority)}
              ${getStatusBadge(a.status, overdue)}
            </div>
          </div>
        `;
      })
      .join('')}
    ${dayTasks
      .map(
        (t) => `
        <div class="deadline-item">
          <div>
            <div class="deadline-title">${escapeHtml(t.title)}</div>
            <div class="deadline-meta">Daily Task</div>
          </div>
          <div style="display:flex;gap:6px;">
            ${getPriorityBadge(t.priority)}
            ${getStatusBadge(t.status)}
          </div>
        </div>
      `
      )
      .join('')}
  `;
}

function renderOverdueList() {
  const container = document.getElementById('overdue-list');
  const overdueItems = assignments.filter((a) => isAssignmentOverdue(a));

  if (!overdueItems.length) {
    container.innerHTML = `<p style="color:var(--success-text);font-weight:600;">No overdue assignments. Great job!</p>`;
    return;
  }

  container.innerHTML = overdueItems
    .map(
      (a) => `
      <div class="deadline-item">
        <div>
          <div class="deadline-title">${escapeHtml(a.title)}</div>
          <div class="deadline-meta">Was due ${escapeHtml(formatDateTime(a.due_date))}</div>
        </div>
        ${getPriorityBadge(a.priority)}
      </div>
    `
    )
    .join('');
}
