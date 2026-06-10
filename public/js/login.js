(() => {
  // If already logged in, skip the login page
  const existingToken = CommentBotAPI.getToken();
  if (existingToken) {
    const role = CommentBotAPI.getRole();
    window.location.href = role === 'superadmin' ? '/admin/dashboard' : '/client/dashboard';
    return;
  }

  let activeRole = 'client';

  const tabClient = document.getElementById('tab-client');
  const tabAdmin = document.getElementById('tab-admin');
  const form = document.getElementById('login-form');
  const errorBox = document.getElementById('error-message');

  function setActiveTab(role) {
    activeRole = role;
    tabClient.classList.toggle('active', role === 'client');
    tabAdmin.classList.toggle('active', role === 'admin');
    errorBox.style.display = 'none';
  }

  tabClient.addEventListener('click', () => setActiveTab('client'));
  tabAdmin.addEventListener('click', () => setActiveTab('admin'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.style.display = 'none';

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    const endpoint = activeRole === 'admin' ? '/api/auth/admin/login' : '/api/auth/client/login';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Login failed');
      }

      if (activeRole === 'admin') {
        CommentBotAPI.setSession(data.data.token, data.data.admin.role, data.data.admin.email);
        window.location.href = '/admin/dashboard';
      } else {
        CommentBotAPI.setSession(data.data.token, 'client', data.data.client.name);
        window.location.href = '/client/dashboard';
      }
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.style.display = 'block';
    }
  });
})();
