import api from './api';

const get = (url, params) => api.get(url, { params }).then((r) => r.data);
const unwrap = (p) => p.then((r) => r.data.data);

export const authApi = {
  login: (b) => unwrap(api.post('/auth/login', b)),
  register: (b) => unwrap(api.post('/auth/register', b)),
  refresh: () => unwrap(api.post('/auth/refresh')),
  logout: () => api.post('/auth/logout'),
  me: () => unwrap(api.get('/auth/me')),
  changePassword: (b) => api.patch('/auth/change-password', b),
};
export const metaApi = {
  departments: () => get('/departments').then((r) => r.data),
  years: () => get('/academic-years').then((r) => r.data),
  createDepartment: (b) => unwrap(api.post('/departments', b)),
  deleteDepartment: (id) => api.delete(`/departments/${id}`),
  createYear: (b) => unwrap(api.post('/academic-years', b)),
  updateYear: (id, b) => unwrap(api.put(`/academic-years/${id}`, b)),
  deleteYear: (id) => api.delete(`/academic-years/${id}`),
  config: () => get('/config').then((r) => r.data),
  saveConfig: (b) => unwrap(api.put('/config', b)),
};
export const projectApi = {
  list: (params) => get('/projects', params),
  get: (id) => get(`/projects/${id}`).then((r) => r.data),
  create: (b) => unwrap(api.post('/projects', b)),
  update: (id, b) => unwrap(api.put(`/projects/${id}`, b)),
  transition: (id, b) => unwrap(api.post(`/projects/${id}/transition`, b)),
  assign: (id, guideId) => unwrap(api.post(`/projects/${id}/assign`, { guideId })),
  upload: (id, kind, files, onProgress) => {
    const fd = new FormData();
    fd.append('kind', kind); // text fields before files
    files.forEach((f) => fd.append('files', f));
    return unwrap(api.post(`/projects/${id}/documents`, fd, { onUploadProgress: (e) => onProgress?.(Math.round((e.loaded * 100) / (e.total || 1))) }));
  },
  similarity: (id, percent, file) => {
    const fd = new FormData();
    fd.append('percent', percent);
    if (file) fd.append('report', file);
    return unwrap(api.post(`/projects/${id}/similarity`, fd));
  },
  progress: (id, progressPercent) => unwrap(api.patch(`/projects/${id}/progress`, { progressPercent })),
  deadline: (id, deadline) => unwrap(api.patch(`/projects/${id}/deadline`, { deadline })),
};
export const documentApi = { remove: (id) => api.delete(`/documents/${id}`) };
export const userApi = {
  list: (params) => get('/users', params),
  create: (b) => unwrap(api.post('/users', b)),
  update: (id, b) => unwrap(api.patch(`/users/${id}`, b)),
};
export const notificationApi = {
  list: (params) => get('/notifications', params),
  read: (id) => api.patch(`/notifications/${id}/read`),
  readAll: () => api.patch('/notifications/read-all'),
};
export const reportApi = {
  summary: () => get('/reports/summary').then((r) => r.data),
  department: (params) => get('/reports/department', params).then((r) => r.data),
  year: (id) => get(`/reports/academic-year/${id}`).then((r) => r.data),
};
export const auditApi = { list: (params) => get('/audit-logs', params) };

/** Authenticated file fetch -> Blob URL (the API needs the Bearer token, so plain links will not work). */
export async function fetchBlob(url, params) {
  const res = await api.get(url, { params, responseType: 'blob' });
  return { blob: res.data, type: res.headers['content-type'] };
}
export async function downloadFile(url, filename, params) {
  const { blob } = await fetchBlob(url, params);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export async function previewPdf(docId) {
  const { blob } = await fetchBlob(`/documents/${docId}/download`, { inline: 1 });
  window.open(URL.createObjectURL(new Blob([blob], { type: 'application/pdf' })), '_blank', 'noopener');
}
