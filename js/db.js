import { getSupabase } from './supabaseClient.js';
import {
  validateAssignmentInput,
  validateSubjectInput,
  validateTaskInput,
} from './validators.js';

async function requireUserId() {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    throw new Error('Your session has expired. Please log in again.');
  }
  return data.user.id;
}

/* ============================================================================
   Profiles
   ============================================================================ */
export async function getProfile() {
  const supabase = getSupabase();
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw new Error(`Failed to load profile: ${error.message}`);
  return data;
}

export async function updateProfile(updates) {
  const supabase = getSupabase();
  const userId = await requireUserId();

  const payload = {
    full_name: String(updates.full_name ?? '').trim(),
    student_id: String(updates.student_id ?? '').trim(),
    university: String(updates.university ?? '').trim(),
    major: String(updates.major ?? '').trim(),
    semester: String(updates.semester ?? '').trim(),
    bio: String(updates.bio ?? '').trim(),
  };

  if (typeof updates.email_notifications === 'boolean') {
    payload.email_notifications = updates.email_notifications;
  }
  if (updates.deadline_reminder_days !== undefined) {
    const days = Number(updates.deadline_reminder_days);
    if (!Number.isInteger(days) || days < 1 || days > 14) {
      throw new Error('Reminder days must be between 1 and 14.');
    }
    payload.deadline_reminder_days = days;
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update profile: ${error.message}`);
  return data;
}

/* ============================================================================
   Subjects
   ============================================================================ */
export async function getSubjects() {
  const supabase = getSupabase();
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .eq('user_id', userId)
    .order('name', { ascending: true });

  if (error) throw new Error(`Failed to load subjects: ${error.message}`);
  return data || [];
}

export async function createSubject(input) {
  const err = validateSubjectInput(input);
  if (err) throw new Error(err);

  const supabase = getSupabase();
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from('subjects')
    .insert({
      user_id: userId,
      name: input.name.trim(),
      code: String(input.code || '').trim(),
      instructor: String(input.instructor || '').trim(),
      credits: Number(input.credits ?? 3),
      color: input.color || '#2563eb',
      description: String(input.description || '').trim(),
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create subject: ${error.message}`);
  return data;
}

export async function updateSubject(id, input) {
  const err = validateSubjectInput(input);
  if (err) throw new Error(err);

  const supabase = getSupabase();
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from('subjects')
    .update({
      name: input.name.trim(),
      code: String(input.code || '').trim(),
      instructor: String(input.instructor || '').trim(),
      credits: Number(input.credits ?? 3),
      color: input.color || '#2563eb',
      description: String(input.description || '').trim(),
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update subject: ${error.message}`);
  return data;
}

export async function deleteSubject(id) {
  const supabase = getSupabase();
  const userId = await requireUserId();

  const { error } = await supabase
    .from('subjects')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw new Error(`Failed to delete subject: ${error.message}`);
}

/* ============================================================================
   Assignments
   ============================================================================ */
export async function getAssignments() {
  const supabase = getSupabase();
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from('assignments')
    .select('*, subjects(id, name, code, color)')
    .eq('user_id', userId)
    .order('due_date', { ascending: true });

  if (error) throw new Error(`Failed to load assignments: ${error.message}`);
  return data || [];
}

export async function createAssignment(input) {
  const err = validateAssignmentInput(input);
  if (err) throw new Error(err);

  const supabase = getSupabase();
  const userId = await requireUserId();
  const status = input.status || 'Pending';

  const { data, error } = await supabase
    .from('assignments')
    .insert({
      user_id: userId,
      subject_id: input.subject_id || null,
      title: input.title.trim(),
      description: String(input.description || '').trim(),
      due_date: new Date(input.due_date).toISOString(),
      priority: input.priority || 'Medium',
      status,
      completed_at: status === 'Completed' ? new Date().toISOString() : null,
    })
    .select('*, subjects(id, name, code, color)')
    .single();

  if (error) throw new Error(`Failed to create assignment: ${error.message}`);
  return data;
}

export async function updateAssignment(id, input) {
  const err = validateAssignmentInput(input);
  if (err) throw new Error(err);

  const supabase = getSupabase();
  const userId = await requireUserId();
  const status = input.status || 'Pending';

  const { data, error } = await supabase
    .from('assignments')
    .update({
      subject_id: input.subject_id || null,
      title: input.title.trim(),
      description: String(input.description || '').trim(),
      due_date: new Date(input.due_date).toISOString(),
      priority: input.priority || 'Medium',
      status,
      completed_at: status === 'Completed' ? new Date().toISOString() : null,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select('*, subjects(id, name, code, color)')
    .single();

  if (error) throw new Error(`Failed to update assignment: ${error.message}`);
  return data;
}

export async function deleteAssignment(id) {
  const supabase = getSupabase();
  const userId = await requireUserId();

  const { error } = await supabase
    .from('assignments')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw new Error(`Failed to delete assignment: ${error.message}`);
}

/* ============================================================================
   Tasks (Daily Tasks)
   ============================================================================ */
export async function getTasks() {
  const supabase = getSupabase();
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('due_date', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to load tasks: ${error.message}`);
  return data || [];
}

export async function createTask(input) {
  const err = validateTaskInput(input);
  if (err) throw new Error(err);

  const supabase = getSupabase();
  const userId = await requireUserId();
  const isCompleted = input.status === 'Completed' || Boolean(input.is_completed);

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      title: input.title.trim(),
      description: String(input.description || '').trim(),
      due_date: input.due_date,
      priority: input.priority || 'Medium',
      status: isCompleted ? 'Completed' : 'Pending',
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create task: ${error.message}`);
  return data;
}

export async function updateTask(id, input) {
  const err = validateTaskInput(input);
  if (err) throw new Error(err);

  const supabase = getSupabase();
  const userId = await requireUserId();
  const isCompleted = input.status === 'Completed' || Boolean(input.is_completed);

  const { data, error } = await supabase
    .from('tasks')
    .update({
      title: input.title.trim(),
      description: String(input.description || '').trim(),
      due_date: input.due_date,
      priority: input.priority || 'Medium',
      status: isCompleted ? 'Completed' : 'Pending',
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update task: ${error.message}`);
  return data;
}

export async function toggleTaskComplete(task) {
  const nextCompleted = !task.is_completed;
  return updateTask(task.id, {
    ...task,
    status: nextCompleted ? 'Completed' : 'Pending',
    is_completed: nextCompleted,
  });
}

export async function deleteTask(id) {
  const supabase = getSupabase();
  const userId = await requireUserId();

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw new Error(`Failed to delete task: ${error.message}`);
}
