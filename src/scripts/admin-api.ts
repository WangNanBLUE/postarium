export type PostDraft = {
  slug: string;
  title: string;
  description: string;
  date: string;
  type: 'essay' | 'project' | 'moment';
  image: string;
  imageAlt: string;
  featuredOrder?: number;
  body: string;
};

export type MediaAsset = { name: string; path: string; size: number };

const API = 'http://127.0.0.1:8081/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, init);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `请求失败 (${response.status})`);
  return payload as T;
}

export const adminApi = {
  listPosts: () => request<PostDraft[]>('/posts'),
  listMedia: () => request<MediaAsset[]>('/media'),
  createPost: (post: PostDraft) => request<PostDraft>('/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(post) }),
  updatePost: (originalSlug: string, post: PostDraft) => request<PostDraft>(`/posts/${encodeURIComponent(originalSlug)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(post) }),
  deletePost: (slug: string) => request<{ ok: true }>(`/posts/${encodeURIComponent(slug)}`, { method: 'DELETE' }),
  uploadMedia: (file: File) => request<MediaAsset>('/media', { method: 'POST', headers: { 'Content-Type': file.type, 'X-File-Name': encodeURIComponent(file.name) }, body: file }),
  deleteMedia: (name: string) => request<{ ok: true }>(`/media/${encodeURIComponent(name)}`, { method: 'DELETE' }),
};
