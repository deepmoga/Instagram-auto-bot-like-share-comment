(() => {
  if (!CommentBotAPI.requireAuth('superadmin')) return;

  const errorBox = document.getElementById('error-message');
  const successBox = document.getElementById('success-message');
  const tbody = document.getElementById('clients-body');

  const modal = document.getElementById('client-modal');
  const modalTitle = document.getElementById('modal-title');
  const form = document.getElementById('client-form');
  const idInput = document.getElementById('client-id');
  const nameInput = document.getElementById('client-name');
  const emailInput = document.getElementById('client-email');
  const passwordInput = document.getElementById('client-password');
  const passwordGroup = document.getElementById('password-group');
  const activeGroup = document.getElementById('active-group');
  const activeSelect = document.getElementById('client-active');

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

  function openModal(client = null) {
    form.reset();
    if (client) {
      modalTitle.textContent = 'Edit Client';
      idInput.value = client.id;
      nameInput.value = client.name;
      emailInput.value = client.email;
      passwordGroup.classList.add('hidden');
      passwordInput.required = false;
      activeGroup.classList.remove('hidden');
      activeSelect.value = String(client.is_active);
    } else {
      modalTitle.textContent = 'Add Client';
      idInput.value = '';
      passwordGroup.classList.remove('hidden');
      passwordInput.required = true;
      activeGroup.classList.add('hidden');
    }
    modal.classList.add('open');
  }

  function closeModal() {
    modal.classList.remove('open');
  }

  document.getElementById('add-client-btn').addEventListener('click', () => openModal());
  document.getElementById('cancel-modal').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  async function loadClients() {
    try {
      const { data } = await CommentBotAPI.request('/api/admin/clients');
      tbody.innerHTML = '';

      if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No clients yet.</td></tr>';
        return;
      }

      data.forEach((client) => {
        const tr = document.createElement('tr');
        const created = client.created_at ? new Date(client.created_at).toLocaleDateString() : '-';
        tr.innerHTML = `
          <td>${client.name}</td>
          <td>${client.email}</td>
          <td>${client.account_count || 0}</td>
          <td><span class="badge ${client.is_active ? 'badge-active' : 'badge-inactive'}">${client.is_active ? 'Active' : 'Inactive'}</span></td>
          <td>${created}</td>
          <td>
            <button class="btn-sm edit-btn">Edit</button>
            <button class="btn-sm btn-danger deactivate-btn">Deactivate</button>
          </td>
        `;
        tr.querySelector('.edit-btn').addEventListener('click', () => openModal(client));
        tr.querySelector('.deactivate-btn').addEventListener('click', () => deactivateClient(client.id));
        tbody.appendChild(tr);
      });
    } catch (err) {
      showError(err.message);
    }
  }

  async function deactivateClient(id) {
    if (!confirm('Deactivate this client?')) return;
    try {
      await CommentBotAPI.request(`/api/admin/clients/${id}`, { method: 'DELETE' });
      showSuccess('Client deactivated.');
      loadClients();
    } catch (err) {
      showError(err.message);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = idInput.value;

    try {
      if (id) {
        await CommentBotAPI.request(`/api/admin/clients/${id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: nameInput.value,
            email: emailInput.value,
            is_active: activeSelect.value === 'true',
          }),
        });
        showSuccess('Client updated.');
      } else {
        await CommentBotAPI.request('/api/admin/clients', {
          method: 'POST',
          body: JSON.stringify({
            name: nameInput.value,
            email: emailInput.value,
            password: passwordInput.value,
          }),
        });
        showSuccess('Client created.');
      }
      closeModal();
      loadClients();
    } catch (err) {
      showError(err.message);
    }
  });

  loadClients();
})();
