/**
 * Base API request helper.
 * Automatically attaches the JWT from localStorage.
 */
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const normalizedApiRoot = configuredApiUrl?.replace(/\/+$/, '');
const API_URL = normalizedApiRoot
  ? `${normalizedApiRoot}${normalizedApiRoot.endsWith('/api') ? '' : '/api'}`
  : '';

async function apiRequest(endpoint, options = {}) {
  if (!API_URL) {
    throw new Error('API URL is not configured. Set VITE_API_URL to your deployed backend URL and redeploy the frontend.');
  }

  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const body = await response.text();
    const hint = body.trimStart().startsWith('<')
      ? 'The server returned an HTML page instead of API JSON. Check VITE_API_URL and make sure it points to the deployed backend.'
      : `The server returned an unexpected response (${response.status}).`;
    throw new Error(hint);
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
}

export default apiRequest;