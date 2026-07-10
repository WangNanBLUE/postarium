import { rankPosts, type PostSummary, type PostType } from '../lib/posts';

interface SearchEntry extends PostSummary {
  url: string;
}

const typeLabels: Record<PostType, string> = {
  essay: '文章',
  project: '项目',
  moment: '随记',
};

const escapeHtml = (value: string) => {
  const element = document.createElement('span');
  element.textContent = value;
  return element.innerHTML;
};

function initializeSearch(root: HTMLElement) {
  const trigger = root.querySelector<HTMLButtonElement>('[data-search-trigger]');
  const dialog = root.querySelector<HTMLDialogElement>('[data-search-dialog]');
  const input = root.querySelector<HTMLInputElement>('[data-search-input]');
  const results = root.querySelector<HTMLOListElement>('[data-search-results]');
  const status = root.querySelector<HTMLElement>('[data-search-status]');
  const clear = root.querySelector<HTMLButtonElement>('[data-search-clear]');
  const close = root.querySelector<HTMLButtonElement>('[data-search-close]');
  const index = root.querySelector<HTMLScriptElement>('[data-search-index]');
  if (!trigger || !dialog || !input || !results || !status || !clear || !close || !index) return;

  const serialized = JSON.parse(index.textContent ?? '[]') as Array<Omit<SearchEntry, 'slug'>>;
  const posts: SearchEntry[] = serialized.map((post) => ({ ...post, slug: post.url }));
  let returnFocus: HTMLElement = trigger;

  const render = () => {
    const query = input.value.trim();
    const matches = query ? rankPosts(posts, query) : [];
    clear.hidden = query.length === 0;
    results.replaceChildren();

    if (!query) {
      status.textContent = '输入关键词开始搜索';
      return;
    }
    if (matches.length === 0) {
      status.textContent = '没有找到匹配内容';
      return;
    }

    status.textContent = `${matches.length} 条匹配内容`;
    results.innerHTML = matches
      .map(
        (post) => `<li><a href="${escapeHtml(post.url)}"><strong>${escapeHtml(post.title)}</strong><span>${escapeHtml(typeLabels[post.type])} · ${escapeHtml(post.description)}</span></a></li>`,
      )
      .join('');
  };

  trigger.hidden = false;
  trigger.addEventListener('click', () => {
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : trigger;
    input.value = '';
    render();
    dialog.showModal();
    input.focus();
  });
  input.addEventListener('input', render);
  clear.addEventListener('click', () => {
    input.value = '';
    render();
    input.focus();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => returnFocus.focus());
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(
      dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])'),
    ).filter((element) => !element.hidden && element.getClientRects().length > 0);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable.at(-1)!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

function initializeArchive(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-archive-controls]');
  const input = root.querySelector<HTMLInputElement>('[data-archive-query]');
  const list = root.querySelector<HTMLOListElement>('[data-archive-list]');
  const empty = root.querySelector<HTMLElement>('[data-archive-empty]');
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-post-entry]'));
  if (!form || !input || !list || !empty || items.length === 0) return;

  const validTypes: PostType[] = ['essay', 'project', 'moment'];
  const params = new URLSearchParams(window.location.search);
  const initialType = params.get('type');
  const selectedType = validTypes.includes(initialType as PostType) ? initialType! : '';
  const selectedRadio = form.querySelector<HTMLInputElement>(`input[name="type"][value="${selectedType}"]`);
  if (selectedRadio) selectedRadio.checked = true;
  input.value = params.get('q') ?? '';

  const posts = items.map((item) => ({
    slug: item.dataset.postSlug!,
    title: item.dataset.postTitle!,
    description: item.dataset.postDescription!,
    type: item.dataset.postType as PostType,
    date: item.dataset.postDate!,
    item,
  }));

  const apply = (updateUrl: boolean) => {
    const typeValue = new FormData(form).get('type');
    const type = validTypes.includes(typeValue as PostType) ? (typeValue as PostType) : undefined;
    const query = input.value.trim();
    const matches = rankPosts(posts, query, type);
    const visible = new Set(matches.map((post) => post.item));

    for (const post of matches) list.append(post.item);
    for (const post of posts) {
      post.item.hidden = !visible.has(post.item);
      if (!visible.has(post.item)) list.append(post.item);
    }
    empty.hidden = matches.length > 0;

    if (updateUrl) {
      const nextParams = new URLSearchParams();
      if (type) nextParams.set('type', type);
      if (query) nextParams.set('q', query);
      const search = nextParams.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    apply(true);
  });
  input.addEventListener('input', () => apply(true));
  form.addEventListener('change', () => apply(true));
  apply(false);
}

for (const root of document.querySelectorAll<HTMLElement>('[data-search-root]')) {
  initializeSearch(root);
}
for (const root of document.querySelectorAll<HTMLElement>('[data-archive]')) {
  initializeArchive(root);
}
