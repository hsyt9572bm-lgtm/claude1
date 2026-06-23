// Thin fetch wrapper around the TripTrade API. Vite proxies /api -> :4000.

async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  me: () => request('/me'),
  trips: (ownerId, month) =>
    request(`/trips?ownerId=${encodeURIComponent(ownerId)}${month ? `&month=${month}` : ''}`),
  createTrip: (data) => request('/trips', { method: 'POST', body: JSON.stringify(data) }),
  posts: (pilotId) => request(`/posts?pilotId=${encodeURIComponent(pilotId)}`),
  createPost: (data) => request('/posts', { method: 'POST', body: JSON.stringify(data) }),
  updatePost: (id, status) =>
    request(`/posts/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  matches: (pilotId) => request(`/matches?pilotId=${encodeURIComponent(pilotId)}`),
};
