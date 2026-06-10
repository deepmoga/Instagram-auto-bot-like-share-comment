(() => {
  if (!CommentBotAPI.requireAuth('client')) return;

  const accountId = document.body.dataset.accountId;
  const errorBox = document.getElementById('error-message');
  const successBox = document.getElementById('success-message');
  const form = document.getElementById('config-form');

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

  async function loadConfig() {
    try {
      const { data } = await CommentBotAPI.request(`/api/client/accounts/${accountId}/config`);

      document.getElementById('language').value = data.language;
      document.getElementById('tone').value = data.tone;
      document.getElementById('custom-positive').value = data.custom_positive_reply || '';
      document.getElementById('custom-negative').value = data.custom_negative_reply || '';
      document.getElementById('auto-like').checked = !!data.auto_like_enabled;
      document.getElementById('auto-reply').checked = !!data.auto_reply_enabled;
      document.getElementById('hide-spam').checked = !!data.hide_spam_enabled;
    } catch (err) {
      showError(err.message);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await CommentBotAPI.request(`/api/client/accounts/${accountId}/config`, {
        method: 'PUT',
        body: JSON.stringify({
          language: document.getElementById('language').value,
          tone: document.getElementById('tone').value,
          custom_positive_reply: document.getElementById('custom-positive').value,
          custom_negative_reply: document.getElementById('custom-negative').value,
          auto_like_enabled: document.getElementById('auto-like').checked,
          auto_reply_enabled: document.getElementById('auto-reply').checked,
          hide_spam_enabled: document.getElementById('hide-spam').checked,
        }),
      });
      showSuccess('Configuration saved.');
    } catch (err) {
      showError(err.message);
    }
  });

  loadConfig();
})();
