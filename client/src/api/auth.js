// client/src/api/auth.js
export async function registerUser({ username, email, password }) {
  const response = await fetch('/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error ?? 'Signup failed.');
  }

  return data;
}

export async function loginUser({ email, password }) {
  const response = await fetch('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? 'Login failed.');
  return data;
}

export async function logoutUser() {
  const response = await fetch('/logout');
  if (!response.ok) throw new Error('Logout failed.');
}

export async function verifyEmail(token) {
  const query = new URLSearchParams({ token });
  const response = await fetch(`/verify-email?${query}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error ?? 'Email verification failed.');
  }

  return data;
}

export async function requestPasswordReset(email) {
  const response = await fetch('/forgot-password', {
    signal: AbortSignal.timeout(20000),
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? 'Could not request a reset link.');

  return data;
}

export async function resetPassword(token, newPassword) {
  const response = await fetch('/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, newPassword }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? 'Could not reset your password.');
  return data;
}
