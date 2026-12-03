/**
 * Pure Validation & Analytics Computation Helpers
 * Shared between browser modules and Node.js unit tests.
 */

export const VALID_PRIORITIES = ['Low', 'Medium', 'High'];
export const VALID_ASSIGNMENT_STATUSES = ['Pending', 'In Progress', 'Completed'];
export const VALID_TASK_STATUSES = ['Pending', 'Completed'];

export function validateEmail(email) {
  const value = String(email || '').trim().toLowerCase();
  if (!value) return 'Email address is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Please enter a valid email address.';
  }
  const domain = value.split('@')[1];
  if (['example.com', 'example.org', 'example.net'].includes(domain)) {
    return 'Please use a real email address (example.com is not accepted).';
  }
  return null;
}

export function validatePassword(password) {
  const value = String(password || '');
  if (value.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  return null;
}

export function validateAssignmentInput(input) {
  const title = String(input?.title || '').trim();
  const description = String(input?.description || '').trim();
  const dueDate = input?.due_date;
  const priority = input?.priority || 'Medium';
  const status = input?.status || 'Pending';

  if (!title || title.length > 160) {
    return 'Assignment title is required (max 160 characters).';
  }
  if (description.length > 2000) {
    return 'Description must be 2000 characters or fewer.';
  }
  if (!dueDate || Number.isNaN(new Date(dueDate).getTime())) {
    return 'A valid submission deadline is required.';
  }
  if (!VALID_PRIORITIES.includes(priority)) {
    return 'Priority must be Low, Medium, or High.';
  }
  if (!VALID_ASSIGNMENT_STATUSES.includes(status)) {
    return 'Status must be Pending, In Progress, or Completed.';
  }
  return null;
}

export function validateTaskInput(input) {
  const title = String(input?.title || '').trim();
  const description = String(input?.description || '').trim();
  const dueDate = input?.due_date;
  const priority = input?.priority || 'Medium';
  const status = input?.status || 'Pending';

  if (!title || title.length > 160) {
    return 'Task title is required (max 160 characters).';
  }
  if (description.length > 1000) {
    return 'Description must be 1000 characters or fewer.';
  }
  if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(dueDate))) {
    return 'A valid task date (YYYY-MM-DD) is required.';
  }
  if (!VALID_PRIORITIES.includes(priority)) {
    return 'Priority must be Low, Medium, or High.';
  }
  if (!VALID_TASK_STATUSES.includes(status)) {
    return 'Task status must be Pending or Completed.';
  }
  return null;
}

export function validateSubjectInput(input) {
  const name = String(input?.name || '').trim();
  const code = String(input?.code || '').trim();
  const color = String(input?.color || '#2563eb').trim();
  const credits = Number(input?.credits ?? 3);

  if (!name || name.length > 100) {
    return 'Subject name is required (max 100 characters).';
  }
  if (code.length > 24) {
    return 'Subject code must be 24 characters or fewer.';
  }
  if (!/^#[0-9A-Fa-f]{6}$/.test(color)) {
    return 'Subject color must be a valid 6-digit hex color.';
  }
  if (!Number.isInteger(credits) || credits < 0 || credits > 12) {
    return 'Credits must be a whole number between 0 and 12.';
  }
  return null;
}

export function isAssignmentOverdue(assignment, now = new Date()) {
  if (!assignment || assignment.status === 'Completed') return false;
  const due = new Date(assignment.due_date);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < now.getTime();
}

export function computeDashboardStats(assignments = [], tasks = [], now = new Date()) {
  const totalAssignments = assignments.length;
  const completedAssignments = assignments.filter((a) => a.status === 'Completed').length;
  const pendingAssignments = assignments.filter((a) => a.status !== 'Completed').length;
  const overdueAssignments = assignments.filter((a) => isAssignmentOverdue(a, now)).length;
  const completionPercentage =
    totalAssignments === 0 ? 0 : Math.round((completedAssignments / totalAssignments) * 100);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed' || t.is_completed).length;

  return {
    totalAssignments,
    pendingAssignments,
    completedAssignments,
    overdueAssignments,
    completionPercentage,
    totalTasks,
    completedTasks,
  };
}

export function computeSubjectProgress(subjects = [], assignments = []) {
  return subjects.map((subject) => {
    const related = assignments.filter((a) => a.subject_id === subject.id);
    const total = related.length;
    const completed = related.filter((a) => a.status === 'Completed').length;
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);
    return {
      ...subject,
      total,
      completed,
      pending: total - completed,
      rate,
    };
  });
}

export function toLocalDateKey(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function computeWeeklyProductivity(assignments = [], tasks = [], now = new Date()) {
  const labels = [];
  const assignmentCounts = [];
  const taskCounts = [];

  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const dayKey = toLocalDateKey(d);
    labels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));

    assignmentCounts.push(
      assignments.filter(
        (a) => a.status === 'Completed' && a.completed_at && toLocalDateKey(a.completed_at) === dayKey
      ).length
    );
    taskCounts.push(
      tasks.filter(
        (t) => (t.status === 'Completed' || t.is_completed) && t.completed_at && toLocalDateKey(t.completed_at) === dayKey
      ).length
    );
  }

  return { labels, assignmentCounts, taskCounts };
}

export function computeMonthlyProductivity(assignments = [], tasks = [], now = new Date()) {
  const labels = [];
  const assignmentCounts = [];
  const taskCounts = [];

  for (let w = 3; w >= 0; w -= 1) {
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    end.setDate(end.getDate() - w * 7);

    const start = new Date(end);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 6);

    labels.push(`Week ${4 - w}`);

    assignmentCounts.push(
      assignments.filter((a) => {
        if (a.status !== 'Completed' || !a.completed_at) return false;
        const c = new Date(a.completed_at);
        return c >= start && c <= end;
      }).length
    );

    taskCounts.push(
      tasks.filter((t) => {
        if (!(t.status === 'Completed' || t.is_completed) || !t.completed_at) return false;
        const c = new Date(t.completed_at);
        return c >= start && c <= end;
      }).length
    );
  }

  return { labels, assignmentCounts, taskCounts };
}
