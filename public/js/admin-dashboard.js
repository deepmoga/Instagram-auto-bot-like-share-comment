(() => {
  if (!CommentBotAPI.requireAuth('superadmin')) return;

  const errorBox = document.getElementById('error-message');

  function showError(message) {
    errorBox.textContent = message;
    errorBox.style.display = 'block';
  }

  async function loadDashboard() {
    try {
      const { data } = await CommentBotAPI.request('/api/admin/dashboard');

      document.getElementById('stat-clients').textContent = data.total_clients;
      document.getElementById('stat-accounts').textContent = data.total_accounts;
      document.getElementById('stat-comments').textContent = data.comments_today;

      const tbody = document.getElementById('top-accounts-body');
      tbody.innerHTML = '';

      if (!data.top_accounts || data.top_accounts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="empty-state">No comments processed yet today.</td></tr>';
        return;
      }

      data.top_accounts.forEach((row) => {
        const account = row.socialAccount || {};
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${account.account_name || 'Unknown'}</td>
          <td>${account.platform || '-'}</td>
          <td>${row.comment_count}</td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) {
      showError(err.message);
    }
  }

  loadDashboard();
})();
