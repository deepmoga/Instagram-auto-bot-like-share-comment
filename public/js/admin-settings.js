(() => {
  if (!CommentBotAPI.requireAuth('superadmin')) return;

  const errorBox = document.getElementById('error-message');
  const successBox = document.getElementById('success-message');
  const form = document.getElementById('settings-form');

  const fields = {
    ANTHROPIC_API_KEY: document.getElementById('anthropic-key'),
    META_APP_SECRET: document.getElementById('meta-app-secret'),
    WEBHOOK_VERIFY_TOKEN: document.getElementById('webhook-verify-token'),
  };

  function showError(message) {
    errorBox.textContent = message;
    errorBox.style.display = 'block';
    successBox.style.display = 'none';
  }

  function showSuccess(message) {
    successBox.textContent = message;
    successBox.style.display = 'block';
    errorBox.style.display = 'none';
  }

  function renderStatus(key, info) {
    const el = document.getElementById(`status-${key}`);
    if (!el) return;

    if (!info || !info.configured) {
      el.textContent = 'Not configured.';
      return;
    }

    const sourceLabel = info.source === 'database' ? 'database' : 'environment file';
    el.textContent = `Currently set (from ${sourceLabel}): ${info.masked}`;
  }

  async function loadSettings() {
    try {
      const { data } = await CommentBotAPI.request('/api/admin/settings');
      Object.keys(fields).forEach((key) => renderStatus(key, data[key]));
    } catch (err) {
      showError(err.message);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {};
    Object.keys(fields).forEach((key) => {
      const value = fields[key].value.trim();
      if (value) {
        payload[key] = value;
      }
    });

    if (Object.keys(payload).length === 0) {
      showError('Enter at least one value to update.');
      return;
    }

    try {
      const { data } = await CommentBotAPI.request('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      Object.values(fields).forEach((input) => (input.value = ''));
      Object.keys(fields).forEach((key) => renderStatus(key, data[key]));
      showSuccess('Settings updated successfully.');
    } catch (err) {
      showError(err.message);
    }
  });

  loadSettings();
})();
