import { requireAuth } from '../auth.js';
import { getProfile, updateProfile } from '../db.js';
import { renderAppShell, setLoading, showToast } from '../ui.js';

const user = await requireAuth();
if (user) {
  initProfile();
}

async function initProfile() {
  try {
    setLoading(true, 'Loading profile...');
    const profile = await getProfile();

    renderAppShell({
      activePage: 'profile',
      title: 'Profile',
      user,
      profile,
    });

    populateForm(profile);

    document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        setLoading(true, 'Saving profile...');
        const updated = await updateProfile({
          full_name: document.getElementById('full_name').value,
          student_id: document.getElementById('student_id').value,
          university: document.getElementById('university').value,
          major: document.getElementById('major').value,
          semester: document.getElementById('semester').value,
          bio: document.getElementById('bio').value,
        });
        populateForm(updated);
        showToast('Profile updated successfully.', 'success');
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

function populateForm(profile) {
  const name = profile.full_name || 'Student';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('') || 'S';

  document.getElementById('profile-avatar').textContent = initials;
  document.getElementById('profile-banner-name').textContent = name;
  document.getElementById('profile-banner-email').textContent = profile.email || user.email;

  document.getElementById('full_name').value = profile.full_name || '';
  document.getElementById('student_id').value = profile.student_id || '';
  document.getElementById('university').value = profile.university || '';
  document.getElementById('major').value = profile.major || '';
  document.getElementById('semester').value = profile.semester || '';
  document.getElementById('bio').value = profile.bio || '';
}
