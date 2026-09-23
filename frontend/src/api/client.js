const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export const SERVER_BASE_URL = 'http://localhost:8000';

export function getFullUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${SERVER_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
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
    xhr.open('POST', `${API_BASE_URL}/detect`);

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

    xhr.onerror = () => reject(new Error('Network error. Please check server connection.'));
    xhr.send(formData);
  });
}

export async function submitReport(payload) {
  const response = await fetch(`${API_BASE_URL}/report`, {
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
  const response = await fetch(`${API_BASE_URL}/report/${reportId}`);
  if (!response.ok) throw new Error('Report not found');
  return response.json();
}

export async function immunizeImage(file, maskMode = 'full-frame', onProgress) {
  if (!navigator.onLine) {
    throw new Error('Internet connection required for image immunization.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('mask_mode', maskMode);

  const xhr = new XMLHttpRequest();
  return new Promise((resolve, reject) => {
    xhr.open('POST', `${API_BASE_URL}/immunize`);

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
          reject(new Error('Invalid server response.'));
        }
      } else {
        try {
          const errData = JSON.parse(xhr.responseText);
          reject(new Error(errData.detail || 'Immunization failed.'));
        } catch {
          reject(new Error(`Server error (${xhr.status})`));
        }
      }
    };

    xhr.onerror = () => reject(new Error('Network error. Please check backend server.'));
    xhr.send(formData);
  });
}
