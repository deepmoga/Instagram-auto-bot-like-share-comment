(() => {
  if (!CommentBotAPI.requireAuth('client')) return;

  const accountId = document.body.dataset.accountId;
  const errorBox = document.getElementById('error-message');
  const tbody = document.getElementById('logs-body');
  const pageInfo = document.getElementById('page-info');
  const prevBtn = document.getElementById('prev-page');
  const nextBtn = document.getElementById('next-page');

  let currentPage = 1;
  let totalPages = 1;

  function showError(message) {
    errorBox.textContent = message;
    errorBox.style.display = 'block';
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  async function loadLogs() {
    try {
      const type = document.getElementById('filter-type').value;
      const start = document.getElementById('filter-start').value;
      const end = document.getElementById('filter-end').value;

      const params = new URLSearchParams({ page: currentPage, limit: 20 });
      if (type) params.set('type', type);
      if (start) params.set('start_date', start);
      if (end) params.set('end_date', end);

      const { data } = await CommentBotAPI.request(`/api/client/accounts/${accountId}/logs?${params.toString()}`);

      tbody.innerHTML = '';

      if (!data.logs || data.logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No comment logs found.</td></tr>';
      } else {
        data.logs.forEach((log) => {
          const tr = document.createElement('tr');
          const date = log.created_at ? new Date(log.created_at).toLocaleString() : '-';
          tr.innerHTML = `
            <td>${date}</td>
            <td>${escapeHtml(log.commenter_name)}</td>
            <td>${escapeHtml(log.comment_text)}</td>
            <td><span class="badge badge-${log.comment_type}">${log.comment_type || '-'}</span></td>
            <td>${log.sentiment_score ?? '-'}</td>
            <td>${log.reply_sent ? 'Yes' : 'No'}</td>
            <td>${log.liked ? 'Yes' : 'No'}</td>
            <td>${log.hidden ? 'Yes' : 'No'}</td>
            <td>${log.processing_time_ms ?? '-'}</td>
          `;
          tbody.appendChild(tr);
        });
      }

      currentPage = data.pagination.page;
      totalPages = data.pagination.total_pages || 1;
      pageInfo.textContent = `Page ${currentPage} of ${totalPages} (${data.pagination.total} total)`;
      prevBtn.disabled = currentPage <= 1;
      nextBtn.disabled = currentPage >= totalPages;
    } catch (err) {
      showError(err.message);
    }
  }

  document.getElementById('apply-filters').addEventListener('click', () => {
    currentPage = 1;
    loadLogs();
  });

  prevBtn.addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage -= 1;
      loadLogs();
    }
  });

  nextBtn.addEventListener('click', () => {
    if (currentPage < totalPages) {
      currentPage += 1;
      loadLogs();
    }
  });

  loadLogs();
})();
