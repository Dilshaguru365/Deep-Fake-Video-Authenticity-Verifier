const BASE_URL = 'http://127.0.0.1:5000/api'

function getToken(): string {
  return localStorage.getItem('token') || ''
}

function authHeaders(): Record<string, string> {
  return { 'Authorization': 'Bearer ' + getToken() }
}

async function handleResponse(res: Response) {
  const data = await res.json()
  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    throw new Error(data.error || 'Request failed with status ' + res.status)
  }
  return data
}

export const api = {
  register: (data: object) =>
    fetch(BASE_URL + '/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(handleResponse),

  login: (data: object) =>
    fetch(BASE_URL + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(handleResponse),

  getUser: (userId: number) =>
    fetch(BASE_URL + '/auth/user/' + userId, {
      headers: authHeaders()
    }).then(handleResponse),

  updateUser: (userId: number, data: object) =>
    fetch(BASE_URL + '/auth/user/' + userId, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(data)
    }).then(handleResponse),

  uploadVideo: (formData: FormData) =>
    fetch(BASE_URL + '/video/upload', {
      method: 'POST',
      headers: authHeaders(),
      body: formData
    }).then(handleResponse),

  getVideos: (userId: number) =>
    fetch(BASE_URL + '/video/list/' + userId, {
      headers: authHeaders()
    }).then(handleResponse),

  deleteVideo: (videoId: number) =>
    fetch(BASE_URL + '/video/' + videoId, {
      method: 'DELETE',
      headers: authHeaders()
    }).then(handleResponse),

  analyzeVideo: (videoId: number) =>
    fetch(BASE_URL + '/analysis/analyze/' + videoId, {
      method: 'POST',
      headers: authHeaders()
    }).then(handleResponse),

  getResult: (videoId: number) =>
    fetch(BASE_URL + '/analysis/result/' + videoId, {
      headers: authHeaders()
    }).then(handleResponse),

  getHistory: (userId: number) =>
    fetch(BASE_URL + '/analysis/history/' + userId, {
      headers: authHeaders()
    }).then(handleResponse),

  getThumbnailUrl: (videoId: number) =>
    BASE_URL + '/analysis/thumbnail/' + videoId,
}
