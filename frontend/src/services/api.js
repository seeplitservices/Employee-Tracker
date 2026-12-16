import { demoRequest } from './demoStore';

const APPS_SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL || '';
const USE_DEMO_MODE = import.meta.env.VITE_USE_DEMO_MODE === 'true' || !APPS_SCRIPT_URL || APPS_SCRIPT_URL.includes('YOUR_DEPLOYMENT_ID');

export function isDemoMode() {
  return USE_DEMO_MODE;
}

export function getApiUrl() {
  return APPS_SCRIPT_URL;
}

/**
 * Send a POST request to the Google Apps Script Web App API.
 * Uses text/plain;charset=utf-8 to avoid CORS preflight (OPTIONS) requests
 * which Google Apps Script Web Apps do not support.
 */
export async function apiRequest(action, payload = {}, token = null) {
  if (USE_DEMO_MODE) {
    return demoRequest(action, payload, token);
  }

  const body = JSON.stringify({
    action,
    token,
    ...payload,
  });

  const response = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body,
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Server responded with HTTP ${response.status}`);
  }

  const data = await response.json();
  if (!data.success) {
    const err = new Error(data.error || 'Request failed');
    err.code = data.code;
    throw err;
  }

  return data;
}
