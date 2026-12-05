/* global window */
(function () {
  const TOKEN_KEY = 'loza_admin_token';

  function normalizeApiUrl(raw) {
    let url = String(raw || '').trim();
    if (!url) return 'https://api.lozapsy.help/api';
    if (!/^https?:\/\//i.test(url)) url = `https://${url.replace(/^\/+/, '')}`;
    url = url.replace(/\/+$/, '');
    if (!/\/api$/i.test(url)) url = `${url}/api`;
    return url;
  }

  const API_URL = normalizeApiUrl(window.__LOZA_API_URL__);

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
  }

  function setToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch { /* ignore */ }
  }

  function clearToken() {
    setToken('');
  }

  async function request(path, init) {
    const headers = {
      ...(init && init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...(init && init.headers ? init.headers : {}),
    };
    // file:// + credentials:include breaks CORS in Firefox even when API allows Origin null.
    // Admin auth is Bearer token in localStorage — cookies are not required.
    const fromFile = String(window.location.protocol || '') === 'file:';
    const response = await fetch(`${API_URL}${path}`, {
      credentials: fromFile ? 'omit' : 'include',
      ...init,
      headers,
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      if (response.status === 413) {
        const route = String(path || '');
        if (route.includes('audio')) throw new Error('AUDIO_TOO_LARGE');
        if (route.includes('video')) throw new Error('VIDEO_TOO_LARGE');
        throw new Error('IMAGE_TOO_LARGE');
      }
      throw new Error(payload.error || `API ${response.status}`);
    }
    return response.json();
  }

  window.LOZA_ADMIN_API = {
    API_URL,
    getToken,
    setToken,
    clearToken,
    login: async (email, password, newPassword) => {
      const payload = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, ...(newPassword ? { newPassword } : {}) }),
      });
      if (payload.token) setToken(payload.token);
      return payload;
    },
    changePassword: (currentPassword, newPassword) =>
      request('/me/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
    me: () => request('/me'),
    summary: () => request('/admin/summary'),
    users: () => request('/admin/users'),
    deleteUser: (userId) =>
      request(`/admin/users/${userId}`, { method: 'DELETE' }),
    cleanupPreview: () => request('/admin/cleanup'),
    cleanup: (data) =>
      request('/admin/cleanup', { method: 'POST', body: JSON.stringify(data) }),
    payments: () => request('/admin/payments'),
    sources: () => request('/admin/sources'),
    updateSource: (code, label) =>
      request(`/admin/sources/${encodeURIComponent(code)}`, { method: 'PATCH', body: JSON.stringify({ label }) }),
    prodamusEvents: (query) =>
      request(`/admin/prodamus-events${query ? `?${query}` : ''}`),
    liveClub: () => request('/admin/live-club'),
    chatRooms: () => request('/admin/chat/rooms'),
    createChatRoom: (data) =>
      request('/admin/chat/rooms', { method: 'POST', body: JSON.stringify(data) }),
    updateChatRoom: (roomId, data) =>
      request(`/admin/chat/rooms/${roomId}`, { method: 'PATCH', body: JSON.stringify(data) }),
    deleteChatRoom: (roomId) =>
      request(`/admin/chat/rooms/${roomId}`, { method: 'DELETE' }),
    updateChatMessage: (messageId, data) =>
      request(`/admin/chat/messages/${messageId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    deleteChatMessage: (messageId) =>
      request(`/admin/chat/messages/${messageId}`, { method: 'DELETE' }),
    createPost: (data) =>
      request('/feed', { method: 'POST', body: JSON.stringify(data) }),
    feedPosts: () => request('/admin/feed'),
    createBlog: (data) => request('/admin/blog', { method: 'POST', body: JSON.stringify(data) }),
    updateBlog: (id, data) => request(`/admin/blog/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(data) }),
    updatePost: (postId, data) =>
      request(`/admin/feed/${postId}`, { method: 'PATCH', body: JSON.stringify(data) }),
    deletePost: (postId) =>
      request(`/admin/feed/${postId}`, { method: 'DELETE' }),
    deleteComment: (commentId) =>
      request(`/admin/feed/comments/${commentId}`, { method: 'DELETE' }),
    uploadImage: async (file) => {
      const body = new FormData();
      body.append('file', file);
      return request('/admin/upload', { method: 'POST', body });
    },
    uploadAudio: async (file) => {
      const body = new FormData();
      body.append('file', file);
      return request('/admin/upload-audio', { method: 'POST', body });
    },
    uploadVideo: async (file) => {
      const body = new FormData();
      body.append('file', file);
      return request('/admin/upload-video', { method: 'POST', body });
    },
    health: () => request('/health'),
    grantAccess: (userId, data) =>
      request(`/admin/users/${userId}/grant`, { method: 'POST', body: JSON.stringify(data) }),
    updateUser: (userId, data) =>
      request(`/admin/users/${userId}`, { method: 'PATCH', body: JSON.stringify(data) }),
    revokeAccess: (userId, data) =>
      request(`/admin/users/${userId}/revoke`, { method: 'POST', body: JSON.stringify(data || {}) }),
    announce: (data) =>
      request('/admin/announce', { method: 'POST', body: JSON.stringify(data) }),
    movies: () => request('/admin/movies'),
    updateMovie: (movieId, data) =>
      request(`/admin/movies/${movieId}`, { method: 'PATCH', body: JSON.stringify(data) }),
    content: () => request('/admin/content'),
    createContent: (data) =>
      request('/admin/content', { method: 'POST', body: JSON.stringify(data) }),
    updateContent: (entryId, data) =>
      request(`/admin/content/${entryId}`, { method: 'PATCH', body: JSON.stringify(data) }),
    deleteContent: (entryId) =>
      request(`/admin/content/${entryId}`, { method: 'DELETE' }),
  };
})();
