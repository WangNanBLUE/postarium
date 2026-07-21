import DOMPurify from 'dompurify';
import { marked } from 'marked';
import type { PostDraft } from './admin-api';

marked.setOptions({ gfm: true, breaks: false });

export async function renderPreview(post: PostDraft, root: HTMLElement) {
  root.querySelector<HTMLElement>('[data-preview-date]')!.textContent = post.date || '未设置日期';
  root.querySelector<HTMLElement>('[data-preview-type]')!.textContent = post.type || 'essay';
  root.querySelector<HTMLElement>('[data-preview-title]')!.textContent = post.title || '未命名文章';
  const image = root.querySelector<HTMLImageElement>('[data-preview-image]')!;
  image.src = post.image || '/images/before-the-light.webp';
  image.alt = post.imageAlt || '';
  root.querySelector<HTMLElement>('[data-preview-body]')!.innerHTML = DOMPurify.sanitize(await marked.parse(post.body || '开始写作，内容会在这里实时呈现。'));
}
