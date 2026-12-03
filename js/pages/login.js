import { loginStudent, redirectIfAuthenticated, resendVerificationEmail } from '../auth.js';
import { escapeHtml, renderSetupBannerIfNeeded, setLoading, showToast } from '../ui.js';

renderSetupBannerIfNeeded('setup-banner');

const form = document.getElementById('login-form');
const feedback = document.getElementById('auth-feedback');
const loginBtn = document.getElementById('login-btn');
const resendBtn = document.getElementById('resend-verification-btn');

// Attach submit listener synchronously before async session check
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  feedback.innerHTML = '';

  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    if (loginBtn) loginBtn.disabled = true;
    setLoading(true, 'Signing in...');
    await loginStudent({ email, password });
    showToast('Signed in successfully!', 'success');
    window.location.href = '/pages/dashboard.html';
  } catch (err) {
    feedback.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  } finally {
    if (loginBtn) loginBtn.disabled = false;
    setLoading(false);
  }
});

resendBtn?.addEventListener('click', async () => {
  const email = document.getElementById('email').value.trim();
  if (!email) {
    feedback.innerHTML = `<div class="alert alert-info">Enter your email address above, then click "Resend verification email".</div>`;
    return;
  }
  try {
    setLoading(true, 'Sending verification email...');
    await resendVerificationEmail(email);
    feedback.innerHTML = `<div class="alert alert-success">Verification email sent to ${escapeHtml(email)}. Check your inbox.</div>`;
  } catch (err) {
    feedback.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  } finally {
    setLoading(false);
  }
});

redirectIfAuthenticated().catch(() => {});
