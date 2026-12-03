import { requireAuth } from '../auth.js';
import {
  createAssignment,
  deleteAssignment,
  getAssignments,
  getProfile,
  getSubjects,
  updateAssignment,
} from '../db.js';
import {
  confirmDelete,
  escapeHtml,
  formatDateTime,
  getPriorityBadge,
  getStatusBadge,
  renderAppShell,
  setLoading,
  showToast,
  toLocalDateTimeInput,
} from '../ui.js';
import { isAssignmentOverdue } from '../validators.js';

let assignments = [];
let subjects = [];

const user = await requireAuth();
if (user) {
  initAssignments();
}

async function initAssignments() {
  try {
    setLoading(true, 'Loading assignments...');
    const [profile, loadedSubjects, loadedAssignments] = await Promise.all([
      getProfile().catch(() => null),
      getSubjects(),
      getAssignments(),
    ]);
    subjects = loadedSubjects;
    assignments = loadedAssignments;

    renderAppShell({
      activePage: 'assignments',
      title: 'Assignments',
      user,
      profile,
      actionHtml: `<button type="button" class="btn btn-primary btn-sm" id="add-assignment-btn">+ Add Assignment</button>`,
    });

    populateSubjectDropdowns();
    bindEvents();
    renderTable();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}

function populateSubjectDropdowns(selectedFormValue = null) {
  const filterSel = document.getElementById('filter-subject');
  const formSel = document.getElementById('assignment-subject');
  const hintEl = document.getElementById('assignment-subject-hint');

  const prevFilter = filterSel.value;
  const prevForm = selectedFormValue !== null ? selectedFormValue : formSel.value;

  const options = subjects
    .map((s) => {
      const label = s.code ? `${s.name} (${s.code})` : s.name;
      return `<option value="${escapeHtml(s.id)}">${escapeHtml(label)}</option>`;
    })
    .join('');

  filterSel.innerHTML = `<option value="">All Subjects</option>${options}`;
  formSel.innerHTML = `<option value="">No Subject</option>${options}`;

  if (prevFilter && subjects.some((s) => s.id === prevFilter)) {
    filterSel.value = prevFilter;
  }
  if (prevForm && subjects.some((s) => s.id === prevForm)) {
    formSel.value = prevForm;
  }

  if (hintEl) {
    hintEl.style.color = '';
    hintEl.innerHTML =
      subjects.length === 0
        ? 'No subjects found. <a href="/pages/subjects.html">Add a subject</a> to organize assignments by course, or leave as "No Subject".'
        : '';
  }
}

function bindEvents() {
  document.getElementById('add-assignment-btn')?.addEventListener('click', () => openModal());
  document.getElementById('close-assignment-modal')?.addEventListener('click', closeModal);
  document.getElementById('cancel-assignment-modal')?.addEventListener('click', closeModal);
  document.getElementById('close-detail-modal')?.addEventListener('click', () => {
    document.getElementById('detail-modal').classList.remove('open');
  });
  document.getElementById('close-detail-footer')?.addEventListener('click', () => {
    document.getElementById('detail-modal').classList.remove('open');
  });

  ['search-input', 'filter-subject', 'filter-status', 'filter-priority'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', renderTable);
    document.getElementById(id)?.addEventListener('change', renderTable);
  });

  document.getElementById('assignment-form')?.addEventListener('submit', handleSave);
}

function getFilteredAssignments() {
  const query = document.getElementById('search-input').value.trim().toLowerCase();
  const subjId = document.getElementById('filter-subject').value;
  const status = document.getElementById('filter-status').value;
  const priority = document.getElementById('filter-priority').value;

  return assignments.filter((a) => {
    const matchesSearch =
      !query ||
      a.title.toLowerCase().includes(query) ||
      (a.description || '').toLowerCase().includes(query);
    const matchesSubj = !subjId || a.subject_id === subjId;
    const matchesPriority = !priority || a.priority === priority;
    const overdue = isAssignmentOverdue(a);
    const matchesStatus =
      !status ||
      (status === 'Overdue' ? overdue : a.status === status);

    return matchesSearch && matchesSubj && matchesPriority && matchesStatus;
  });
}

function renderTable() {
  const tbody = document.getElementById('assignments-tbody');
  const filtered = getFilteredAssignments();

  if (!filtered.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          <div class="empty-state">
            <div class="empty-state-title">No assignments found</div>
            <p>Try adjusting your filters or click "+ Add Assignment" to create one.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered
    .map((a) => {
      const overdue = isAssignmentOverdue(a);
      const subj = a.subjects;
      return `
        <tr>
          <td>
            <div style="font-weight:600;color:var(--text-primary);">${escapeHtml(a.title)}</div>
          </td>
          <td>
            ${
              subj
                ? `<span class="subject-pill"><span class="subject-dot" style="background:${escapeHtml(subj.color)}"></span>${escapeHtml(subj.name)}</span>`
                : '<span style="color:var(--text-muted);">—</span>'
            }
          </td>
          <td>${escapeHtml(formatDateTime(a.due_date))}</td>
          <td>${getPriorityBadge(a.priority)}</td>
          <td>${getStatusBadge(a.status, overdue)}</td>
          <td style="text-align:right;white-space:nowrap;">
            <button type="button" class="btn btn-ghost btn-sm" data-action="view" data-id="${escapeHtml(a.id)}">View</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="${escapeHtml(a.id)}">Edit</button>
            <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger-text);" data-action="delete" data-id="${escapeHtml(a.id)}">Delete</button>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('button[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const item = assignments.find((x) => x.id === id);
      if (!item) return;

      if (btn.dataset.action === 'view') openDetails(item);
      if (btn.dataset.action === 'edit') openModal(item);
      if (btn.dataset.action === 'delete') handleDelete(item);
    });
  });
}

async function openModal(item = null) {
  const formSel = document.getElementById('assignment-subject');
  const hintEl = document.getElementById('assignment-subject-hint');

  document.getElementById('assignment-modal-title').textContent = item ? 'Edit Assignment' : 'Add Assignment';
  document.getElementById('assignment-id').value = item ? item.id : '';
  document.getElementById('assignment-title').value = item ? item.title : '';
  document.getElementById('assignment-due').value = item ? toLocalDateTimeInput(item.due_date) : '';
  document.getElementById('assignment-priority').value = item ? item.priority : 'Medium';
  document.getElementById('assignment-status').value = item ? item.status : 'Pending';
  document.getElementById('assignment-description').value = item ? item.description || '' : '';

  document.getElementById('assignment-modal').classList.add('open');

  // Refresh subjects from Supabase whenever the Add/Edit modal opens
  formSel.disabled = true;
  formSel.innerHTML = `<option value="">Loading subjects...</option>`;
  if (hintEl) hintEl.textContent = '';

  try {
    subjects = await getSubjects();
    populateSubjectDropdowns(item?.subject_id || '');
  } catch (err) {
    formSel.innerHTML = `<option value="">No Subject</option>`;
    if (hintEl) {
      hintEl.style.color = 'var(--danger-text)';
      hintEl.textContent = err.message;
    }
    showToast(err.message, 'error');
  } finally {
    formSel.disabled = false;
  }
}

function closeModal() {
  document.getElementById('assignment-modal').classList.remove('open');
}

function openDetails(item) {
  const overdue = isAssignmentOverdue(item);
  document.getElementById('detail-title').textContent = item.title;
  document.getElementById('detail-body').innerHTML = `
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
      ${getPriorityBadge(item.priority)}
      ${getStatusBadge(item.status, overdue)}
      ${item.subjects ? `<span class="subject-pill"><span class="subject-dot" style="background:${escapeHtml(item.subjects.color)}"></span>${escapeHtml(item.subjects.name)}</span>` : ''}
    </div>
    <p style="font-size:0.88rem;color:var(--text-muted);margin-bottom:14px;">
      <strong>Deadline:</strong> ${escapeHtml(formatDateTime(item.due_date))}
    </p>
    <div style="background:var(--bg-page);border:1px solid var(--border-color);border-radius:var(--radius-md);padding:14px;white-space:pre-wrap;">
      ${item.description ? escapeHtml(item.description) : '<span style="color:var(--text-muted);">No description provided.</span>'}
    </div>
  `;
  document.getElementById('detail-modal').classList.add('open');
}

async function handleSave(e) {
  e.preventDefault();
  const id = document.getElementById('assignment-id').value;
  const payload = {
    title: document.getElementById('assignment-title').value,
    subject_id: document.getElementById('assignment-subject').value || null,
    due_date: document.getElementById('assignment-due').value,
    priority: document.getElementById('assignment-priority').value,
    status: document.getElementById('assignment-status').value,
    description: document.getElementById('assignment-description').value,
  };

  try {
    setLoading(true, 'Saving assignment...');
    if (id) {
      const updated = await updateAssignment(id, payload);
      assignments = assignments.map((a) => (a.id === id ? updated : a));
      showToast('Assignment updated.', 'success');
    } else {
      const created = await createAssignment(payload);
      assignments.push(created);
      showToast('Assignment created.', 'success');
    }
    assignments.sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
    closeModal();
    renderTable();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function handleDelete(item) {
  const confirmed = await confirmDelete({
    title: 'Delete Assignment',
    message: `Are you sure you want to delete "${item.title}"?`,
  });
  if (!confirmed) return;

  try {
    setLoading(true, 'Deleting assignment...');
    await deleteAssignment(item.id);
    assignments = assignments.filter((a) => a.id !== item.id);
    showToast('Assignment deleted.', 'success');
    renderTable();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}
