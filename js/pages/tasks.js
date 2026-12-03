import { requireAuth } from '../auth.js';
import {
  createTask,
  deleteTask,
  getProfile,
  getTasks,
  toggleTaskComplete,
  updateTask,
} from '../db.js';
import {
  confirmDelete,
  escapeHtml,
  formatDateOnly,
  getPriorityBadge,
  getStatusBadge,
  renderAppShell,
  setLoading,
  showToast,
} from '../ui.js';

let tasks = [];

const user = await requireAuth();
if (user) {
  initTasks();
}

async function initTasks() {
  try {
    setLoading(true, 'Loading tasks...');
    const [profile, loadedTasks] = await Promise.all([
      getProfile().catch(() => null),
      getTasks(),
    ]);
    tasks = loadedTasks;

    renderAppShell({
      activePage: 'tasks',
      title: 'Daily Tasks',
      user,
      profile,
      actionHtml: `<button type="button" class="btn btn-primary btn-sm" id="add-task-btn">+ Add Task</button>`,
    });

    bindEvents();
    renderList();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}

function bindEvents() {
  document.getElementById('add-task-btn')?.addEventListener('click', () => openModal());
  document.getElementById('close-task-modal')?.addEventListener('click', closeModal);
  document.getElementById('cancel-task-modal')?.addEventListener('click', closeModal);

  ['task-search', 'task-filter-status', 'task-filter-priority'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', renderList);
    document.getElementById(id)?.addEventListener('change', renderList);
  });

  document.getElementById('task-form')?.addEventListener('submit', handleSave);
}

function getFilteredTasks() {
  const query = document.getElementById('task-search').value.trim().toLowerCase();
  const status = document.getElementById('task-filter-status').value;
  const priority = document.getElementById('task-filter-priority').value;

  return tasks.filter((t) => {
    const matchesSearch =
      !query ||
      t.title.toLowerCase().includes(query) ||
      (t.description || '').toLowerCase().includes(query);
    const matchesStatus = !status || t.status === status;
    const matchesPriority = !priority || t.priority === priority;
    return matchesSearch && matchesStatus && matchesPriority;
  });
}

function renderList() {
  const container = document.getElementById('tasks-list');
  const summary = document.getElementById('task-summary');
  const completedCount = tasks.filter((t) => t.is_completed).length;
  summary.textContent = `${completedCount} of ${tasks.length} tasks completed`;

  const filtered = getFilteredTasks();
  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-title">No tasks found</div>
        <p>Click "+ Add Task" to create a daily task.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map(
      (t) => `
      <div class="task-item">
        <div class="task-check-wrap">
          <input type="checkbox" class="task-checkbox" data-toggle-id="${escapeHtml(t.id)}" ${t.is_completed ? 'checked' : ''} />
          <div>
            <div class="${t.is_completed ? 'task-title-done' : ''}" style="font-weight:600;">${escapeHtml(t.title)}</div>
            ${t.description ? `<div style="font-size:0.84rem;color:var(--text-secondary);margin-top:2px;">${escapeHtml(t.description)}</div>` : ''}
            <div style="font-size:0.8rem;color:var(--text-muted);margin-top:4px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span>Due ${escapeHtml(formatDateOnly(t.due_date))}</span>
              ${getPriorityBadge(t.priority)}
              ${getStatusBadge(t.status)}
            </div>
          </div>
        </div>
        <div style="display:flex;gap:4px;">
          <button type="button" class="btn btn-ghost btn-sm" data-edit-id="${escapeHtml(t.id)}">Edit</button>
          <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger-text);" data-delete-id="${escapeHtml(t.id)}">Delete</button>
        </div>
      </div>
    `
    )
    .join('');

  container.querySelectorAll('input[data-toggle-id]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const task = tasks.find((x) => x.id === cb.dataset.toggleId);
      if (!task) return;
      try {
        const updated = await toggleTaskComplete(task);
        tasks = tasks.map((x) => (x.id === updated.id ? updated : x));
        renderList();
      } catch (err) {
        cb.checked = task.is_completed;
        showToast(err.message, 'error');
      }
    });
  });

  container.querySelectorAll('button[data-edit-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const task = tasks.find((x) => x.id === btn.dataset.editId);
      if (task) openModal(task);
    });
  });

  container.querySelectorAll('button[data-delete-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const task = tasks.find((x) => x.id === btn.dataset.deleteId);
      if (task) handleDelete(task);
    });
  });
}

function openModal(item = null) {
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById('task-modal-title').textContent = item ? 'Edit Task' : 'Add Task';
  document.getElementById('task-id').value = item ? item.id : '';
  document.getElementById('task-title').value = item ? item.title : '';
  document.getElementById('task-due').value = item ? item.due_date : today;
  document.getElementById('task-priority').value = item ? item.priority : 'Medium';
  document.getElementById('task-status').value = item ? item.status : 'Pending';
  document.getElementById('task-description').value = item ? item.description || '' : '';
  document.getElementById('task-modal').classList.add('open');
}

function closeModal() {
  document.getElementById('task-modal').classList.remove('open');
}

async function handleSave(e) {
  e.preventDefault();
  const id = document.getElementById('task-id').value;
  const status = document.getElementById('task-status').value;
  const payload = {
    title: document.getElementById('task-title').value,
    due_date: document.getElementById('task-due').value,
    priority: document.getElementById('task-priority').value,
    status,
    is_completed: status === 'Completed',
    description: document.getElementById('task-description').value,
  };

  try {
    setLoading(true, 'Saving task...');
    if (id) {
      const updated = await updateTask(id, payload);
      tasks = tasks.map((t) => (t.id === id ? updated : t));
      showToast('Task updated.', 'success');
    } else {
      const created = await createTask(payload);
      tasks.unshift(created);
      showToast('Task created.', 'success');
    }
    closeModal();
    renderList();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function handleDelete(item) {
  const confirmed = await confirmDelete({
    title: 'Delete Task',
    message: `Are you sure you want to delete "${item.title}"?`,
  });
  if (!confirmed) return;

  try {
    setLoading(true, 'Deleting task...');
    await deleteTask(item.id);
    tasks = tasks.filter((t) => t.id !== item.id);
    showToast('Task deleted.', 'success');
    renderList();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}
