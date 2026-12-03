import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  computeDashboardStats,
  computeMonthlyProductivity,
  computeSubjectProgress,
  computeWeeklyProductivity,
  isAssignmentOverdue,
  validateAssignmentInput,
  validateEmail,
  validatePassword,
  validateSubjectInput,
  validateTaskInput,
} from '../js/validators.js';

const ROOT = path.resolve('.');

test('Email & password validators reject invalid inputs and accept valid ones', () => {
  assert.ok(validateEmail(''));
  assert.ok(validateEmail('not-an-email'));
  assert.equal(validateEmail('student@university.edu'), null);

  assert.ok(validatePassword('short'));
  assert.equal(validatePassword('SecurePass123'), null);
});

test('Assignment, Task, and Subject validators enforce constraints', () => {
  assert.ok(validateAssignmentInput({ title: '', due_date: '2026-12-10T10:00' }));
  assert.ok(validateAssignmentInput({ title: 'Lab 1', due_date: 'invalid', priority: 'High', status: 'Pending' }));
  assert.ok(validateAssignmentInput({ title: 'Lab 1', due_date: '2026-12-10T10:00', priority: 'Urgent', status: 'Pending' }));
  assert.equal(
    validateAssignmentInput({ title: 'Lab 1', due_date: '2026-12-10T10:00', priority: 'High', status: 'In Progress' }),
    null
  );

  assert.ok(validateTaskInput({ title: 'Read Ch 1', due_date: '12-10-2026' }));
  assert.equal(
    validateTaskInput({ title: 'Read Ch 1', due_date: '2026-12-10', priority: 'Low', status: 'Pending' }),
    null
  );

  assert.ok(validateSubjectInput({ name: 'Math', color: 'blue', credits: 3 }));
  assert.ok(validateSubjectInput({ name: 'Math', color: '#2563eb', credits: 20 }));
  assert.equal(validateSubjectInput({ name: 'Math', color: '#2563eb', credits: 4 }), null);
});

test('Overdue and dashboard stats compute accurately', () => {
  const now = new Date('2026-12-02T12:00:00Z');
  const assignments = [
    { id: '1', subject_id: 's1', status: 'Completed', due_date: '2026-12-01T10:00:00Z', completed_at: '2026-12-01T09:00:00Z' },
    { id: '2', subject_id: 's1', status: 'Pending', due_date: '2026-12-01T10:00:00Z' },
    { id: '3', subject_id: 's2', status: 'In Progress', due_date: '2026-12-05T10:00:00Z' },
    { id: '4', subject_id: 's2', status: 'Completed', due_date: '2026-12-06T10:00:00Z', completed_at: '2026-12-02T08:00:00Z' },
  ];
  const tasks = [
    { id: 't1', status: 'Completed', is_completed: true, completed_at: '2026-12-02T08:00:00Z' },
    { id: 't2', status: 'Pending', is_completed: false },
  ];

  assert.equal(isAssignmentOverdue(assignments[0], now), false);
  assert.equal(isAssignmentOverdue(assignments[1], now), true);
  assert.equal(isAssignmentOverdue(assignments[2], now), false);

  const stats = computeDashboardStats(assignments, tasks, now);
  assert.equal(stats.totalAssignments, 4);
  assert.equal(stats.completedAssignments, 2);
  assert.equal(stats.pendingAssignments, 2);
  assert.equal(stats.overdueAssignments, 1);
  assert.equal(stats.completionPercentage, 50);
  assert.equal(stats.totalTasks, 2);
  assert.equal(stats.completedTasks, 1);

  const subjProgress = computeSubjectProgress(
    [{ id: 's1', name: 'OS' }, { id: 's2', name: 'DB' }],
    assignments
  );
  assert.equal(subjProgress[0].rate, 50);
  assert.equal(subjProgress[1].rate, 50);

  const weekly = computeWeeklyProductivity(assignments, tasks, now);
  assert.equal(weekly.labels.length, 7);
  assert.equal(weekly.assignmentCounts.reduce((a, b) => a + b, 0), 2);
  assert.equal(weekly.taskCounts.reduce((a, b) => a + b, 0), 1);

  const monthly = computeMonthlyProductivity(assignments, tasks, now);
  assert.equal(monthly.labels.length, 4);
});

test('All required pages, SQL scripts, and security invariants exist', () => {
  const requiredFiles = [
    'index.html',
    'README.md',
    '.gitignore',
    'vercel.json',
    'assets/logo.svg',
    'database/01_schema.sql',
    'database/02_rls_policies.sql',
    'database/03_verify.sql',
    'pages/login.html',
    'pages/register.html',
    'pages/dashboard.html',
    'pages/assignments.html',
    'pages/tasks.html',
    'pages/subjects.html',
    'pages/calendar.html',
    'pages/analytics.html',
    'pages/profile.html',
    'pages/settings.html',
  ];

  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing required file: ${rel}`);
  }

  const rlsSql = fs.readFileSync(path.join(ROOT, 'database/02_rls_policies.sql'), 'utf8');
  assert.match(rlsSql, /enable row level security/i);
  assert.match(rlsSql, /to authenticated/i);
  assert.doesNotMatch(rlsSql, /auth\.role\(\)/i);

  const configJs = fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8');
  assert.doesNotMatch(configJs, /sb_secret_/);
  assert.doesNotMatch(configJs, /SERVICE_ROLE_KEY/);
});

test('All HTML asset/link paths and JS relative imports resolve to existing files and avoid root-relative paths', () => {
  const htmlFiles = ['index.html', ...fs.readdirSync(path.join(ROOT, 'pages')).map((f) => `pages/${f}`)];
  const rootRelativePattern = /["'`]\/(?:css|js|assets|pages)\//;

  for (const rel of htmlFiles) {
    const filePath = path.join(ROOT, rel);
    const content = fs.readFileSync(filePath, 'utf8');
    assert.doesNotMatch(content, rootRelativePattern, `Root-relative path found in ${rel}`);

    for (const match of content.matchAll(/(?:href|src)="([^"#?]+)"/g)) {
      const targetVal = match[1];
      if (/^https?:\/\//i.test(targetVal)) continue;
      const target = path.resolve(path.dirname(filePath), targetVal);
      assert.ok(fs.existsSync(target), `Broken relative path ${targetVal} in ${rel}`);
    }
  }

  const walkJs = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkJs(full);
      else if (entry.name.endsWith('.js')) {
        const content = fs.readFileSync(full, 'utf8');
        assert.doesNotMatch(content, rootRelativePattern, `Root-relative path found in ${full}`);
        for (const match of content.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
          const target = path.resolve(path.dirname(full), match[1]);
          assert.ok(fs.existsSync(target), `Broken import ${match[1]} in ${full}`);
        }
      }
    }
  };
  walkJs(path.join(ROOT, 'js'));
});
