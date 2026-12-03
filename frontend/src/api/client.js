function getDefaultApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname;
    // When accessed from a phone via LAN IP (e.g. http://192.168.1.10:3000), target the same host on port 8000
    if (host && host !== 'localhost' && host !== '127.0.0.1' && !host.endsWith('.github.io')) {
      return `http://${host}:8000/api`;
    }
  }
  return 'http://localhost:8000/api';
}

const STORAGE_KEY_API_URL = 'aegis_api_base_url';

export function getApiBaseUrl() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_API_URL);
    if (saved && saved.trim()) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch {
    // Ignore storage access errors
  }
  return getDefaultApiBaseUrl();
}

export function setApiBaseUrl(url) {
  try {
    const cleaned = (url || '').trim().replace(/\/+$/, '');
    if (!cleaned) {
      localStorage.removeItem(STORAGE_KEY_API_URL);
    } else {
      const normalized = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
      localStorage.setItem(STORAGE_KEY_API_URL, normalized);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getServerBaseUrl() {
  return getApiBaseUrl().replace(/\/api\/?$/, '');
}

export function getFullUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:') || path.startsWith('data:')) {
    return path;
  }
  return `${getServerBaseUrl()}${path.startsWith('/') ? '' : '/'}${path}`;
}

export async function checkBackendHealth(customUrl) {
  const targetBase = customUrl
    ? customUrl.trim().replace(/\/+$/, '').replace(/\/api\/?$/, '')
    : getServerBaseUrl();
  const response = await fetch(`${targetBase}/health`, { method: 'GET' });
  if (!response.ok) {
    throw new Error(`Server responded with status ${response.status}`);
  }
  return response.json();
}

export const checkIsOnline = () => {
  return navigator.onLine;
};

export async function detectImage(file, onProgress) {
  if (!navigator.onLine) {
    throw new Error('Internet connection required for AI detection analysis.');
  }

  const formData = new FormData();
  formData.append('file', file);

  const xhr = new XMLHttpRequest();
  return new Promise((resolve, reject) => {
    xhr.open('POST', `${getApiBaseUrl()}/detect`);

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          resolve(data);
        } catch {
          reject(new Error('Invalid server response shape.'));
        }
      } else {
        try {
          const errData = JSON.parse(xhr.responseText);
          reject(new Error(errData.detail || 'Detection scan failed.'));
        } catch {
          reject(new Error(`Server error (${xhr.status})`));
        }
      }
    };

    xhr.onerror = () => reject(new Error('Network error. Check your Backend URL in API Settings.'));
    xhr.send(formData);
  });
}

export async function submitReport(payload) {
  const response = await fetch(`${getApiBaseUrl()}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Report submission failed' }));
    throw new Error(err.detail || 'Failed to submit report');
  }

  const data = await response.json();

  // Cache platform & legal info to localStorage for offline viewing per PRD
  if (data.platform_links) {
    localStorage.setItem('aegis_cached_platform_links', JSON.stringify(data.platform_links));
  }
  if (data.legal_info) {
    localStorage.setItem('aegis_cached_legal_info', JSON.stringify(data.legal_info));
  }

  return data;
}

export async function getReportDetails(reportId) {
  const response = await fetch(`${getApiBaseUrl()}/report/${reportId}`);
  if (!response.ok) throw new Error('Report not found');
  return response.json();
}

export async function submitImmunizeJob(file, maskFile = null) {
  if (!navigator.onLine) {
    const err = new Error("Can't reach server: you appear to be offline. Immunize requires a live server connection.");
    err.isNetworkError = true;
    throw err;
  }

  const formData = new FormData();
  formData.append('image', file);
  if (maskFile) {
    formData.append('mask', maskFile);
  }

  let response;
  try {
    response = await fetch(`${getServerBaseUrl()}/immunize`, {
      method: 'POST',
      body: formData,
    });
  } catch {
    const err = new Error(`Can't reach server at ${getServerBaseUrl()}. Check that the backend is running and reachable from this device.`);
    err.isNetworkError = true;
    throw err;
  }

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    const detail = errBody.detail || `Server error (${response.status})`;
    const err = new Error(detail);
    err.status = response.status;
    throw err;
  }

  return response.json(); // { job_id }
}

export async function pollImmunizeJob(jobId) {
  let response;
  try {
    response = await fetch(`${getServerBaseUrl()}/immunize/${encodeURIComponent(jobId)}`, {
      method: 'GET',
    });
  } catch {
    const err = new Error(`Can't reach server at ${getServerBaseUrl()} while checking job progress.`);
    err.isNetworkError = true;
    throw err;
  }

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    const err = new Error(errBody.detail || `Server error (${response.status})`);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export async function immunizeImage(file, { maskFile = null, onProgress = null, timeoutMs = 180000 } = {}) {
  const { job_id } = await submitImmunizeJob(file, maskFile);
  const started = Date.now();

  while (true) {
    if (Date.now() - started > timeoutMs) {
      const err = new Error('Processing timed out while waiting for the server. Please retry.');
      err.isTimeout = true;
      throw err;
    }

    const job = await pollImmunizeJob(job_id);
    if (onProgress) {
      onProgress(typeof job.progress === 'number' ? job.progress : 0, job.status);
    }

    if (job.status === 'done' || job.status === 'failed') {
      return job;
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
