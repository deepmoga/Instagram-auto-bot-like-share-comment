(() => {
  if (!CommentBotAPI.requireAuth('client')) return;

  const errorBox = document.getElementById('error-message');
  const successBox = document.getElementById('success-message');
  const tbody = document.getElementById('accounts-body');

  const addModal = document.getElementById('account-modal');
  const addForm = document.getElementById('account-form');

  const editModal = document.getElementById('edit-modal');
  const editForm = document.getElementById('edit-form');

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

  document.getElementById('add-account-btn').addEventListener('click', () => {
    addForm.reset();
    addModal.classList.add('open');
  });
  document.getElementById('cancel-modal').addEventListener('click', () => addModal.classList.remove('open'));
  addModal.addEventListener('click', (e) => { if (e.target === addModal) addModal.classList.remove('open'); });

  document.getElementById('cancel-edit-modal').addEventListener('click', () => editModal.classList.remove('open'));
  editModal.addEventListener('click', (e) => { if (e.target === editModal) editModal.classList.remove('open'); });

  function openEditModal(account) {
    document.getElementById('edit-id').value = account.id;
    document.getElementById('edit-name').value = account.account_name || '';
    document.getElementById('edit-page-id').value = account.page_id || '';
    document.getElementById('edit-active').value = String(account.is_active);
    document.getElementById('edit-token').value = '';
    editModal.classList.add('open');
  }

  async function loadAccounts() {
    try {
      const { data } = await CommentBotAPI.request('/api/client/accounts');
      tbody.innerHTML = '';

      if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No social accounts added yet.</td></tr>';
        return;
      }

      data.forEach((account) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${account.account_name || '-'}<br/><small>${account.account_id || ''}</small></td>
          <td>${account.platform}</td>
          <td>${account.page_id || '-'}</td>
          <td>${account.webhook_verified ? 'Yes' : 'No'}</td>
          <td><span class="badge ${account.is_active ? 'badge-active' : 'badge-inactive'}">${account.is_active ? 'Active' : 'Inactive'}</span></td>
          <td>
            <a class="btn btn-sm" href="/client/accounts/${account.id}/config">Config</a>
            <a class="btn btn-sm" href="/client/accounts/${account.id}/logs">Logs</a>
            <button class="btn-sm edit-btn">Edit</button>
            <button class="btn-sm btn-danger delete-btn">Delete</button>
          </td>
        `;
        tr.querySelector('.edit-btn').addEventListener('click', () => openEditModal(account));
        tr.querySelector('.delete-btn').addEventListener('click', () => deleteAccount(account.id));
        tbody.appendChild(tr);
      });
    } catch (err) {
      showError(err.message);
    }
  }

  async function deleteAccount(id) {
    if (!confirm('Remove this social account? This cannot be undone.')) return;
    try {
      await CommentBotAPI.request(`/api/client/accounts/${id}`, { method: 'DELETE' });
      showSuccess('Account removed.');
      loadAccounts();
    } catch (err) {
      showError(err.message);
    }
  }

  addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await CommentBotAPI.request('/api/client/accounts', {
        method: 'POST',
        body: JSON.stringify({
          platform: document.getElementById('account-platform').value,
          access_token: document.getElementById('account-token').value,
          page_id: document.getElementById('account-page-id').value || undefined,
        }),
      });
      showSuccess('Social account added.');
      addModal.classList.remove('open');
      loadAccounts();
    } catch (err) {
      showError(err.message);
    }
  });

  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const body = {
      account_name: document.getElementById('edit-name').value,
      page_id: document.getElementById('edit-page-id').value,
      is_active: document.getElementById('edit-active').value === 'true',
    };
    const token = document.getElementById('edit-token').value;
    if (token) body.access_token = token;

    try {
      await CommentBotAPI.request(`/api/client/accounts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      showSuccess('Account updated.');
      editModal.classList.remove('open');
      loadAccounts();
    } catch (err) {
      showError(err.message);
    }
  });

  loadAccounts();
})();
