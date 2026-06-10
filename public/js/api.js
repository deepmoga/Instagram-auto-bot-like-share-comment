/**
 * Shared API helper for the CommentBot dashboard.
 * Wraps fetch() with the JWT stored in localStorage and basic error handling.
 */
const CommentBotAPI = (() => {
  const TOKEN_KEY = 'cb_token';
  const ROLE_KEY = 'cb_role';
  const NAME_KEY = 'cb_name';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getRole() {
    return localStorage.getItem(ROLE_KEY);
  }

  function getName() {
    return localStorage.getItem(NAME_KEY) || '';
  }

  function setSession(token, role, name) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(ROLE_KEY, role);
    if (name) localStorage.setItem(NAME_KEY, name);
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(NAME_KEY);
  }

  function logout() {
    clearSession();
    window.location.href = '/login';
  }

  /**
   * Redirects to /login if there is no token, or if a required role is set
   * and does not match the stored role.
   * @param {string|null} requiredRole
   */
  function requireAuth(requiredRole = null) {
    const token = getToken();
    const role = getRole();

    if (!token) {
      window.location.href = '/login';
      return false;
    }

    if (requiredRole && role !== requiredRole) {
      window.location.href = role === 'superadmin' ? '/admin/dashboard' : '/client/dashboard';
      return false;
    }

    return true;
  }

  /**
   * Performs an authenticated fetch against the API.
   * @param {string} url
   * @param {object} options
   * @returns {Promise<object>} parsed JSON response
   */
  async function request(url, options = {}) {
    const headers = Object.assign(
      { 'Content-Type': 'application/json' },
      options.headers || {}
    );

    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401) {
      clearSession();
      window.location.href = '/login';
      throw new Error('Session expired. Please log in again.');
    }

    let data;
    try {
      data = await response.json();
    } catch (err) {
      data = { success: false, message: 'Invalid server response' };
    }

    if (!response.ok || data.success === false) {
      throw new Error(data.message || `Request failed (${response.status})`);
    }

    return data;
  }

  return {
    getToken,
    getRole,
    getName,
    setSession,
    clearSession,
    logout,
    requireAuth,
    request,
  };
})();
