import { adminApi, type PostDraft } from './admin-api';
import { renderPreview } from './admin-preview';

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const $$ = <T extends Element>(selector: string) => [...document.querySelectorAll<T>(selector)];
const form = $('#post-form') as HTMLFormElement;
const listView = $('[data-list-view]') as HTMLElement;
const editorView = $('[data-editor-view]') as HTMLElement;
const preview = $('[data-preview]') as HTMLElement;
const mediaDialog = $('[data-media-dialog]') as HTMLDialogElement;
const confirmDialog = $('[data-confirm-dialog]') as HTMLDialogElement;
const toast = $('[data-toast]') as HTMLElement;

let posts: PostDraft[] = [];
let active: PostDraft | null = null;
let originalSlug = '';
let dirty = false;
let view: 'all' | 'pinned' = 'all';
let typeFilter = 'all';

function blankPost(): PostDraft {
  return { slug: '', title: '', description: '', date: new Date().toISOString().slice(0, 10), type: 'essay', image: '', imageAlt: '', body: '' };
}

function message(text: string, error = false) {
  toast.textContent = text;
  toast.style.borderColor = error ? 'oklch(0.74 0.17 35 / .55)' : '';
  toast.hidden = false;
  window.setTimeout(() => { toast.hidden = true; }, 3200);
}

function setConnected(ok: boolean) {
  $('[data-api-state]').textContent = ok ? '内容服务已连接' : '内容服务未启动';
  $('.api-state i').toggleAttribute('data-error', !ok);
}

function draftFromForm(): PostDraft {
  const data = new FormData(form);
  const order = String(data.get('featuredOrder') ?? '');
  return {
    slug: String(data.get('slug') ?? '').trim(), title: String(data.get('title') ?? '').trim(),
    description: String(data.get('description') ?? '').trim(), date: String(data.get('date') ?? ''),
    type: String(data.get('type') ?? 'essay') as PostDraft['type'], image: String(data.get('image') ?? ''),
    imageAlt: String(data.get('imageAlt') ?? '').trim(), body: String(data.get('body') ?? ''),
    ...(order ? { featuredOrder: Number(order) } : {}),
  };
}

function fillForm(post: PostDraft) {
  for (const [key, value] of Object.entries(post)) {
    const field = form.elements.namedItem(key) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    if (field) field.value = String(value ?? '');
  }
  if (!post.featuredOrder) (form.elements.namedItem('featuredOrder') as HTMLInputElement).value = '';
}

function showEditor(post: PostDraft, isNew = false) {
  active = structuredClone(post); originalSlug = isNew ? '' : post.slug; dirty = false;
  fillForm(post); listView.hidden = true; editorView.hidden = false;
  $<HTMLElement>('[data-save]').hidden = false; $<HTMLElement>('[data-cancel]').hidden = false; $<HTMLElement>('[data-delete]').hidden = isNew;
  $('[data-context]').textContent = isNew ? '新建文章' : post.title;
  $('[data-editor-title]').textContent = isNew ? '新建文章' : '编辑文章';
  $('[data-save-state]').textContent = '未修改';
  void renderPreview(post, preview);
}

function showList() {
  editorView.hidden = true; listView.hidden = false; active = null; originalSlug = ''; dirty = false;
  $<HTMLElement>('[data-save]').hidden = true; $<HTMLElement>('[data-cancel]').hidden = true; $<HTMLElement>('[data-delete]').hidden = true;
  $('[data-context]').textContent = '文章工作台'; renderList();
}

function renderList() {
  const query = ($('[data-search]') as HTMLInputElement).value.trim().toLowerCase();
  const visible = posts.filter((post) => (view === 'all' || post.featuredOrder) && (typeFilter === 'all' || post.type === typeFilter) && (!query || `${post.title} ${post.description}`.toLowerCase().includes(query)));
  $('[data-count]').textContent = String(posts.length);
  $('[data-pinned-count]').textContent = String(posts.filter((post) => post.featuredOrder).length);
  $('[data-empty]').toggleAttribute('hidden', visible.length > 0);
  $('[data-post-list]').innerHTML = visible.map((post, index) => `<article class="post-row" tabindex="0" data-slug="${escapeHtml(post.slug)}"><span class="post-index">${String(index + 1).padStart(2, '0')}</span><div><h2 class="post-title">${escapeHtml(post.title)}</h2><div class="post-meta"><span>${escapeHtml(post.date)}</span><span>${escapeHtml(post.type)}</span></div></div>${post.featuredOrder ? `<span class="pin-badge">置顶 ${post.featuredOrder}</span>` : ''}</article>`).join('');
  $$<HTMLElement>('[data-slug]').forEach((row) => {
    const open = () => { const post = posts.find((item) => item.slug === row.dataset.slug); if (post) showEditor(post); };
    row.addEventListener('click', open); row.addEventListener('keydown', (event) => { if (event.key === 'Enter') open(); });
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]!);
}

async function refresh() {
  posts = await adminApi.listPosts(); setConnected(true); renderList();
}

async function savePost(event: SubmitEvent) {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const draft = draftFromForm(); $('[data-save-state]').textContent = '正在保存...';
  try {
    const saved = originalSlug ? await adminApi.updatePost(originalSlug, draft) : await adminApi.createPost(draft);
    await refresh(); active = saved; originalSlug = saved.slug; dirty = false; fillForm(saved);
    $<HTMLElement>('[data-delete]').hidden = false; $('[data-save-state]').textContent = `已保存 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
    message('文章已保存');
  } catch (error) { $('[data-save-state]').textContent = '保存失败'; message((error as Error).message, true); }
}

async function openMedia() {
  mediaDialog.showModal();
  try {
    const media = await adminApi.listMedia();
    $('[data-media-grid]').innerHTML = media.map((asset) => `<button class="media-item" type="button" data-media="${escapeHtml(asset.path)}"><img src="${escapeHtml(asset.path)}" alt=""><span>${escapeHtml(asset.name)}</span></button>`).join('');
    $$<HTMLButtonElement>('[data-media]').forEach((button) => button.addEventListener('click', () => { const field = $('#image') as HTMLInputElement; field.value = button.dataset.media!; field.dispatchEvent(new Event('input', { bubbles: true })); mediaDialog.close(); }));
  } catch (error) { message((error as Error).message, true); }
}

form.addEventListener('submit', savePost);
form.addEventListener('input', () => { if (!editorView.hidden) { active = draftFromForm(); dirty = true; $('[data-save-state]').textContent = '尚未保存'; void renderPreview(active, preview); } });
$('[data-new]').addEventListener('click', () => showEditor(blankPost(), true));
$('[data-cancel]').addEventListener('click', () => { if (!dirty || window.confirm('放弃尚未保存的修改？')) showList(); });
$('[data-delete]').addEventListener('click', () => { if (!active) return; $('[data-confirm-copy]').textContent = `《${active.title}》将从本地内容中删除。`; confirmDialog.showModal(); });
$('[data-confirm-cancel]').addEventListener('click', () => confirmDialog.close());
$('[data-confirm-delete]').addEventListener('click', async () => { if (!originalSlug) return; try { await adminApi.deletePost(originalSlug); confirmDialog.close(); await refresh(); showList(); message('文章已删除'); } catch (error) { message((error as Error).message, true); } });
$('[data-open-media]').addEventListener('click', openMedia); $('[data-choose-image]').addEventListener('click', openMedia); $('[data-close-media]').addEventListener('click', () => mediaDialog.close());
($('[data-upload]') as HTMLInputElement).addEventListener('change', async (event) => { const file = (event.currentTarget as HTMLInputElement).files?.[0]; if (!file) return; try { const asset = await adminApi.uploadMedia(file); await openMedia(); const field = $('#image') as HTMLInputElement; field.value = asset.path; field.dispatchEvent(new Event('input', { bubbles: true })); message('图片已上传'); } catch (error) { message((error as Error).message, true); } });
($('[data-search]') as HTMLInputElement).addEventListener('input', renderList);
$$<HTMLButtonElement>('[data-type]').forEach((button) => button.addEventListener('click', () => { typeFilter = button.dataset.type!; $$('[data-type]').forEach((item) => item.classList.toggle('is-active', item === button)); renderList(); }));
$$<HTMLButtonElement>('[data-view]').forEach((button) => button.addEventListener('click', () => { view = button.dataset.view as typeof view; $$('[data-view]').forEach((item) => item.classList.toggle('is-active', item === button)); renderList(); }));
window.addEventListener('beforeunload', (event) => { if (dirty) event.preventDefault(); });

refresh().catch((error) => { setConnected(false); message(`${(error as Error).message}。请运行 npm run admin`, true); });
