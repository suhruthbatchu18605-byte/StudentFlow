import { redirectIfAuthenticated, registerStudent } from '../auth.js';
import { escapeHtml, renderSetupBannerIfNeeded, setLoading, showToast } from '../ui.js';

renderSetupBannerIfNeeded('setup-banner');

const form = document.getElementById('register-form');
const feedback = document.getElementById('auth-feedback');
const registerBtn = document.getElementById('register-btn');

// Attach submit listener synchronously so fast submissions never trigger a page reload
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  feedback.innerHTML = '';

  const fullName = document.getElementById('full_name').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirm_password').value;

  if (password !== confirmPassword) {
    feedback.innerHTML = `<div class="alert alert-danger">Passwords do not match.</div>`;
    return;
  }

  try {
    if (registerBtn) registerBtn.disabled = true;
    setLoading(true, 'Creating your account...');
    const data = await registerStudent({ fullName, email, password });

    if (data?.session) {
      showToast('Account created! Redirecting to dashboard...', 'success');
      window.location.href = '/pages/dashboard.html';
      return;
    }

    feedback.innerHTML = `
      <div class="alert alert-success">
        <strong>Registration successful!</strong> Please check <strong>${escapeHtml(email.trim())}</strong> and click the verification link before signing in.
      </div>
    `;
    showToast('Account created! Check your email to verify.', 'success');
    form.reset();
  } catch (err) {
    feedback.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    showToast(err.message, 'error');
  } finally {
    if (registerBtn) registerBtn.disabled = false;
    setLoading(false);
  }
});

// Check existing session in the background after listeners are bound
redirectIfAuthenticated().catch(() => {});
