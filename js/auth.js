import { getSupabase } from './supabaseClient.js';
import { isSupabaseConfigured } from './config.js';
import { validateEmail, validatePassword } from './validators.js';

function mapAuthError(error) {
  const msg = error?.message || 'Authentication request failed.';
  const code = error?.code || '';

  if (code === 'user_already_exists' || /already registered/i.test(msg)) {
    return 'This email is already registered. Please sign in or reset your password.';
  }
  if (code === 'email_address_invalid' || /email address.*invalid/i.test(msg)) {
    return 'Please enter a valid, real email address (disposable or example.com domains are rejected).';
  }
  if (code === 'weak_password' || /password/i.test(msg) && /weak|short|characters/i.test(msg)) {
    return 'Password is too weak. Please use at least 8 characters with letters and numbers.';
  }
  if (code === 'over_email_send_rate_limit' || /rate limit/i.test(msg)) {
    return 'Too many verification emails sent. Please wait a minute and try again.';
  }
  if (/database error/i.test(msg)) {
    return 'Database error while saving your student profile. Please try again.';
  }
  if (/failed to fetch|network|fetch/i.test(msg)) {
    return 'Unable to connect to Supabase. Check your internet connection and Supabase configuration.';
  }
  return msg;
}

const pageUrl = (page) => new URL(`../pages/${page}`, import.meta.url).href;

export async function registerStudent({ fullName, email, password }) {
  const cleanName = String(fullName || '').trim();
  if (!cleanName) throw new Error('Full name is required.');

  const emailErr = validateEmail(email);
  if (emailErr) throw new Error(emailErr);

  const passErr = validatePassword(password);
  if (passErr) throw new Error(passErr);

  const supabase = getSupabase();
  const redirectUrl = pageUrl('login.html');

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: cleanName },
      emailRedirectTo: redirectUrl,
    },
  });

  if (error) throw new Error(mapAuthError(error));

  // Supabase returns an empty identities array when the email is already registered
  // and email confirmation is enabled.
  if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('This email is already registered. Please sign in or check your inbox for the verification email.');
  }

  return data;
}

export async function loginStudent({ email, password }) {
  const emailErr = validateEmail(email);
  if (emailErr) throw new Error(emailErr);
  if (!password) throw new Error('Password is required.');

  const supabase = getSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) throw new Error(mapAuthError(error));
  return data;
}

export async function logoutStudent() {
  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    await supabase.auth.signOut();
  }
  window.location.href = pageUrl('login.html');
}

export async function resendVerificationEmail(email) {
  const emailErr = validateEmail(email);
  if (emailErr) throw new Error(emailErr);

  const supabase = getSupabase();
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
  });

  if (error) throw new Error(error.message);
}

export async function getAuthenticatedUser() {
  if (!isSupabaseConfigured()) return null;
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;
  return data.user;
}

export async function requireAuth() {
  if (!isSupabaseConfigured()) {
    window.location.href = `${pageUrl('login.html')}?setup=required`;
    return null;
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    window.location.href = pageUrl('login.html');
    return null;
  }
  return user;
}

export async function redirectIfAuthenticated() {
  if (!isSupabaseConfigured()) return null;
  const user = await getAuthenticatedUser();
  if (user) {
    window.location.href = pageUrl('dashboard.html');
    return user;
  }
  return null;
}

export async function updatePassword(newPassword) {
  const passErr = validatePassword(newPassword);
  if (passErr) throw new Error(passErr);

  const supabase = getSupabase();
  const { data, error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
  return data;
}

export async function sendPasswordReset(email) {
  const emailErr = validateEmail(email);
  if (emailErr) throw new Error(emailErr);

  const supabase = getSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: pageUrl('settings.html'),
  });
  if (error) throw new Error(error.message);
}
