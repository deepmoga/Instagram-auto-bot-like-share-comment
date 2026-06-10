(() => {
  if (!CommentBotAPI.requireAuth('client')) return;

  const errorBox = document.getElementById('error-message');

  function showError(message) {
    errorBox.textContent = message;
    errorBox.style.display = 'block';
  }

  async function loadDashboard() {
    try {
      const { data } = await CommentBotAPI.request('/api/client/dashboard');

      document.getElementById('stat-accounts').textContent = data.total_accounts;
      document.getElementById('stat-comments').textContent = data.comments_today;
      document.getElementById('stat-reply-rate').textContent = `${data.reply_rate}%`;
    } catch (err) {
      showError(err.message);
    }
  }

  loadDashboard();
})();
