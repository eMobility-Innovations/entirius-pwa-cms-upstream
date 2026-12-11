import { videoApi } from './client'

// Video library admin API (module key `video`). The backend converts an upload in the background and answers the
// file URLs with the video; the CMS never builds a file URL itself, so the delivery host stays a backend setting.
const BASE = '/api/video/v2/admin/videos'

export const GET_Videos = (params) => videoApi.get(`${BASE}/`, { params })

export const GET_Video = (key) => videoApi.get(`${BASE}/${encodeURIComponent(key)}/`)

// `onUploadProgress` reports the bytes sent; `signal` (AbortController) cancels the upload.
export const POST_Video = (formData, { onUploadProgress, signal } = {}) =>
  videoApi.post(`${BASE}/`, formData, { onUploadProgress, signal })

export const POST_VideoFile = (key, formData, { onUploadProgress, signal } = {}) =>
  videoApi.post(`${BASE}/${encodeURIComponent(key)}/file/`, formData, { onUploadProgress, signal })
