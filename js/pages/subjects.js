import { requireAuth } from '../auth.js';
import {
  createSubject,
  deleteSubject,
  getAssignments,
  getProfile,
  getSubjects,
  updateSubject,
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
} from '../ui.js';
import { computeSubjectProgress, isAssignmentOverdue } from '../validators.js';

let subjects = [];
let assignments = [];

const user = await requireAuth();
if (user) {
  initSubjects();
}

async function initSubjects() {
  try {
    setLoading(true, 'Loading subjects...');
    const [profile, loadedSubjects, loadedAssignments] = await Promise.all([
      getProfile().catch(() => null),
      getSubjects(),
      getAssignments(),
    ]);
    subjects = loadedSubjects;
    assignments = loadedAssignments;

    renderAppShell({
      activePage: 'subjects',
      title: 'Subjects',
      user,
      profile,
      actionHtml: `<button type="button" class="btn btn-primary btn-sm" id="add-subject-btn">+ Add Subject</button>`,
    });

    bindEvents();
    renderGrid();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}

function bindEvents() {
  document.getElementById('add-subject-btn')?.addEventListener('click', () => openModal());
  document.getElementById('close-subject-modal')?.addEventListener('click', closeModal);
  document.getElementById('cancel-subject-modal')?.addEventListener('click', closeModal);
  document.getElementById('close-sa-modal')?.addEventListener('click', () => {
    document.getElementById('subject-assignments-modal').classList.remove('open');
  });
  document.getElementById('close-sa-footer')?.addEventListener('click', () => {
    document.getElementById('subject-assignments-modal').classList.remove('open');
  });
  document.getElementById('subject-form')?.addEventListener('submit', handleSave);
}

function renderGrid() {
  const grid = document.getElementById('subjects-grid');
  const enriched = computeSubjectProgress(subjects, assignments);

  if (!enriched.length) {
    grid.innerHTML = `
      <div class="card" style="grid-column:1/-1;">
        <div class="empty-state">
          <div class="empty-state-title">No subjects added yet</div>
          <p>Add your courses to organize assignments by subject and track progress.</p>
        </div>
      </div>
    `;
    return;
  }

  grid.innerHTML = enriched
    .map(
      (s) => `
      <article class="subject-card" style="border-top-color:${escapeHtml(s.color)};">
        <div class="subject-card-head">
          <div>
            <div style="font-size:0.78rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;">
              ${escapeHtml(s.code || 'COURSE')} &bull; ${s.credits} Credits
            </div>
            <h3 style="font-size:1.1rem;font-weight:700;margin-top:2px;">${escapeHtml(s.name)}</h3>
            ${s.instructor ? `<div style="font-size:0.84rem;color:var(--text-secondary);margin-top:2px;">${escapeHtml(s.instructor)}</div>` : ''}
          </div>
          <span class="subject-dot" style="width:12px;height:12px;background:${escapeHtml(s.color)};margin-top:4px;"></span>
        </div>
        ${s.description ? `<p style="font-size:0.86rem;color:var(--text-secondary);">${escapeHtml(s.description)}</p>` : ''}
        <div>
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:600;margin-bottom:6px;">
            <span>${s.completed}/${s.total} assignments completed</span>
            <span>${s.rate}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${s.rate}%;background:${escapeHtml(s.color)};"></div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding-top:6px;border-top:1px solid var(--border-color);">
          <button type="button" class="btn btn-secondary btn-sm" data-view-id="${escapeHtml(s.id)}">View Assignments</button>
          <div style="display:flex;gap:4px;">
            <button type="button" class="btn btn-ghost btn-sm" data-edit-id="${escapeHtml(s.id)}">Edit</button>
            <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger-text);" data-delete-id="${escapeHtml(s.id)}">Delete</button>
          </div>
        </div>
      </article>
    `
    )
    .join('');

  grid.querySelectorAll('button[data-view-id]').forEach((btn) => {
    btn.addEventListener('click', () => openSubjectAssignments(btn.dataset.viewId));
  });
  grid.querySelectorAll('button[data-edit-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const subj = subjects.find((x) => x.id === btn.dataset.editId);
      if (subj) openModal(subj);
    });
  });
  grid.querySelectorAll('button[data-delete-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const subj = subjects.find((x) => x.id === btn.dataset.deleteId);
      if (subj) handleDelete(subj);
    });
  });
}

function openSubjectAssignments(subjectId) {
  const subj = subjects.find((s) => s.id === subjectId);
  if (!subj) return;
  const related = assignments.filter((a) => a.subject_id === subjectId);

  document.getElementById('subject-assignments-title').textContent = `${subj.name} — Assignments`;
  const body = document.getElementById('subject-assignments-body');

  if (!related.length) {
    body.innerHTML = `<div class="empty-state"><div class="empty-state-title">No assignments linked</div><p>Assign coursework to ${escapeHtml(subj.name)} from the Assignments page.</p></div>`;
  } else {
    body.innerHTML = related
      .map((a) => {
        const overdue = isAssignmentOverdue(a);
        return `
          <div class="deadline-item">
            <div>
              <div class="deadline-title">${escapeHtml(a.title)}</div>
              <div class="deadline-meta">Due ${escapeHtml(formatDateTime(a.due_date))}</div>
            </div>
            <div style="display:flex;gap:6px;">
              ${getPriorityBadge(a.priority)}
              ${getStatusBadge(a.status, overdue)}
            </div>
          </div>
        `;
      })
      .join('');
  }
  document.getElementById('subject-assignments-modal').classList.add('open');
}

function openModal(item = null) {
  document.getElementById('subject-modal-title').textContent = item ? 'Edit Subject' : 'Add Subject';
  document.getElementById('subject-id').value = item ? item.id : '';
  document.getElementById('subject-name').value = item ? item.name : '';
  document.getElementById('subject-code').value = item ? item.code || '' : '';
  document.getElementById('subject-instructor').value = item ? item.instructor || '' : '';
  document.getElementById('subject-credits').value = item ? item.credits : 3;
  document.getElementById('subject-color').value = item ? item.color || '#2563eb' : '#2563eb';
  document.getElementById('subject-description').value = item ? item.description || '' : '';
  document.getElementById('subject-modal').classList.add('open');
}

function closeModal() {
  document.getElementById('subject-modal').classList.remove('open');
}

async function handleSave(e) {
  e.preventDefault();
  const id = document.getElementById('subject-id').value;
  const payload = {
    name: document.getElementById('subject-name').value,
    code: document.getElementById('subject-code').value,
    instructor: document.getElementById('subject-instructor').value,
    credits: Number(document.getElementById('subject-credits').value),
    color: document.getElementById('subject-color').value,
    description: document.getElementById('subject-description').value,
  };

  try {
    setLoading(true, 'Saving subject...');
    if (id) {
      const updated = await updateSubject(id, payload);
      subjects = subjects.map((s) => (s.id === id ? updated : s));
      showToast('Subject updated.', 'success');
    } else {
      const created = await createSubject(payload);
      subjects.push(created);
      showToast('Subject added.', 'success');
    }
    subjects.sort((a, b) => a.name.localeCompare(b.name));
    closeModal();
    renderGrid();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function handleDelete(item) {
  const confirmed = await confirmDelete({
    title: 'Delete Subject',
    message: `Delete "${item.name}"? Linked assignments will remain without a subject.`,
  });
  if (!confirmed) return;

  try {
    setLoading(true, 'Deleting subject...');
    await deleteSubject(item.id);
    subjects = subjects.filter((s) => s.id !== item.id);
    showToast('Subject deleted.', 'success');
    renderGrid();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}
