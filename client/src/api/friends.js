async function getJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error ?? 'Friend request failed.');
  }

  return data;
}

export function getFriendRequests() {
  return getJson('/home/friend-requests');
}

export function getFriends() {
  return getJson('/home/friends');
}

export function acceptFriendRequest(requestId) {
  return getJson(`/home/friend-requests/${requestId}/accept`, {
    method: 'PATCH',
  });
}

export function declineFriendRequest(requestId) {
  return getJson(`/home/friend-requests/${requestId}/decline`, {
    method: 'PATCH',
  });
}

export function sendFriendRequest(receiverId) {
  return getJson('/home/friend-requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ receiverId }),
  });
}

export function getSentFriendRequests() {
  return getJson('/home/friend-requests/sent');
}

export function removeFriend(friendId) {
  return getJson(`/home/friends/${friendId}`, { method: 'DELETE' });
}

