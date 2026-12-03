import { logoutStudent, requireAuth, updatePassword } from '../auth.js';
import { getProfile, updateProfile } from '../db.js';
import { escapeHtml, formatDateTime, renderAppShell, setLoading, showToast } from '../ui.js';

const user = await requireAuth();
if (user) {
  initSettings();
}

async function initSettings() {
  try {
    setLoading(true, 'Loading settings...');
    const profile = await getProfile();

    renderAppShell({
      activePage: 'settings',
      title: 'Settings',
      user,
      profile,
    });

    document.getElementById('email_notifications').checked = Boolean(profile.email_notifications);
    document.getElementById('deadline_reminder_days').value = profile.deadline_reminder_days ?? 2;

    document.getElementById('session-info').innerHTML = `
      <p style="margin-bottom:8px;"><strong>Account Email:</strong> ${escapeHtml(user.email)}</p>
      <p style="margin-bottom:8px;"><strong>Email Verified:</strong> ${user.email_confirmed_at ? 'Yes (' + escapeHtml(formatDateTime(user.email_confirmed_at)) + ')' : 'Pending'}</p>
      <p style="margin-bottom:14px;"><strong>User ID:</strong> <code>${escapeHtml(user.id)}</code></p>
      <button type="button" class="btn btn-danger btn-sm" id="settings-logout-btn">Sign Out of Current Session</button>
    `;

    document.getElementById('settings-logout-btn')?.addEventListener('click', async () => {
      setLoading(true, 'Signing out...');
      await logoutStudent();
    });

    document.getElementById('preferences-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        setLoading(true, 'Saving preferences...');
        await updateProfile({
          ...profile,
          email_notifications: document.getElementById('email_notifications').checked,
          deadline_reminder_days: Number(document.getElementById('deadline_reminder_days').value),
        });
        showToast('Preferences saved.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    });

    document.getElementById('password-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newPass = document.getElementById('new_password').value;
      const confirmPass = document.getElementById('confirm_new_password').value;
      if (newPass !== confirmPass) {
        showToast('Passwords do not match.', 'error');
        return;
      }
      try {
        setLoading(true, 'Updating password...');
        await updatePassword(newPass);
        document.getElementById('password-form').reset();
        showToast('Password updated successfully.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    });
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
}
