import { createServer } from 'node:http';
import { Buffer } from 'node:buffer';
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const POSTS_DIR = join(ROOT, 'src/content/posts');
const MEDIA_DIR = join(ROOT, 'public/images');
const PORT = Number(process.env.ADMIN_PORT || 8081);
const MAX_BODY = 8 * 1024 * 1024;
const TYPES = new Set(['essay', 'project', 'moment']);
const IMAGE_TYPES = new Map([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
]);

export function normalizeSlug(value) {
  const slug = String(value ?? '').trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('文章路径仅支持小写字母、数字和连字符');
  return slug;
}

export function resolveInside(root, value) {
  const target = resolve(root, value);
  if (target !== root && !target.startsWith(`${root}${sep}`)) throw new Error('文件路径无效');
  return target;
}

export function parsePostFile(source, slug = '') {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source);
  if (!match) throw new Error('文章缺少 YAML frontmatter');
  const data = YAML.parse(match[1]) ?? {};
  return { slug, ...data, date: String(data.date ?? '').slice(0, 10), body: match[2].trim() };
}

export function validatePost(input) {
  const post = {
    slug: normalizeSlug(input.slug),
    title: String(input.title ?? '').trim(),
    description: String(input.description ?? '').trim(),
    date: String(input.date ?? '').trim(),
    type: String(input.type ?? '').trim(),
    image: String(input.image ?? '').trim(),
    imageAlt: String(input.imageAlt ?? '').trim(),
    body: String(input.body ?? '').trim(),
  };
  if (!post.title || !post.description || !post.imageAlt || !post.body) throw new Error('标题、摘要、图片说明和正文不能为空');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date) || Number.isNaN(Date.parse(`${post.date}T00:00:00Z`))) throw new Error('发布日期格式无效');
  if (!TYPES.has(post.type)) throw new Error('文章类型无效');
  if (!/^\/images\/[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(post.image)) throw new Error('封面图片路径无效');
  if (input.featuredOrder !== '' && input.featuredOrder != null) {
    const order = Number(input.featuredOrder);
    if (!Number.isInteger(order) || order < 1 || order > 32) throw new Error('3D 球体顺序必须为 1 到 32');
    post.featuredOrder = order;
  }
  return post;
}

export function serializePost(input) {
  const post = validatePost(input);
  const { slug: _slug, body, ...frontmatter } = post;
  const yaml = YAML.stringify(frontmatter, {
    defaultKeyType: 'PLAIN',
    defaultStringType: 'QUOTE_SINGLE',
  }).trim();
  return `---\n${yaml}\n---\n\n${body}\n`;
}

async function listPosts() {
  const names = (await readdir(POSTS_DIR)).filter((name) => name.endsWith('.md'));
  const posts = await Promise.all(names.map(async (name) => parsePostFile(await readFile(join(POSTS_DIR, name), 'utf8'), name.slice(0, -3))));
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

async function readPost(slug) {
  return parsePostFile(await readFile(resolveInside(POSTS_DIR, `${normalizeSlug(slug)}.md`), 'utf8'), normalizeSlug(slug));
}

async function assertOrderAvailable(post, previousSlug = '') {
  if (!post.featuredOrder) return;
  const conflict = (await listPosts()).find((item) => item.slug !== previousSlug && item.featuredOrder === post.featuredOrder);
  if (conflict) throw Object.assign(new Error(`球体顺序 ${post.featuredOrder} 已由《${conflict.title}》使用`), { status: 409 });
}

async function atomicWrite(path, content) {
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temporary, content, { flag: 'wx' });
  await rename(temporary, path);
}

async function readBody(request, binary = false) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY) throw Object.assign(new Error('上传内容不能超过 8 MB'), { status: 413 });
    chunks.push(chunk);
  }
  const buffer = Buffer.concat(chunks);
  return binary ? buffer : JSON.parse(buffer.toString('utf8') || '{}');
}

function send(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': response.origin });
  response.end(JSON.stringify(payload));
}

async function handle(request, response) {
  const origin = request.headers.origin || '';
  response.origin = /^http:\/\/(127\.0\.0\.1|localhost):(4321|4322)$/.test(origin) ? origin : 'http://127.0.0.1:4322';
  if (request.method === 'OPTIONS') {
    response.writeHead(204, { 'Access-Control-Allow-Origin': response.origin, 'Access-Control-Allow-Headers': 'Content-Type, X-File-Name', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS' });
    return response.end();
  }
  const url = new URL(request.url, 'http://127.0.0.1');
  if (request.method === 'GET' && url.pathname === '/api/health') return send(response, 200, { ok: true });
  if (request.method === 'GET' && url.pathname === '/api/posts') return send(response, 200, await listPosts());
  if (request.method === 'GET' && url.pathname === '/api/media') {
    const media = await Promise.all((await readdir(MEDIA_DIR)).filter((name) => IMAGE_TYPES.has(mimeFor(name))).map(async (name) => ({ name, path: `/images/${name}`, size: (await stat(join(MEDIA_DIR, name))).size })));
    return send(response, 200, media);
  }
  const postMatch = /^\/api\/posts\/([^/]+)$/.exec(url.pathname);
  if (request.method === 'GET' && postMatch) return send(response, 200, await readPost(postMatch[1]));
  if (request.method === 'POST' && url.pathname === '/api/posts') {
    const post = validatePost(await readBody(request));
    await assertOrderAvailable(post);
    const path = resolveInside(POSTS_DIR, `${post.slug}.md`);
    try { await stat(path); throw Object.assign(new Error('文章路径已存在'), { status: 409 }); } catch (error) { if (error.status) throw error; if (error.code !== 'ENOENT') throw error; }
    await atomicWrite(path, serializePost(post));
    return send(response, 201, post);
  }
  if (request.method === 'PUT' && postMatch) {
    const oldSlug = normalizeSlug(postMatch[1]);
    await readPost(oldSlug);
    const post = validatePost(await readBody(request));
    await assertOrderAvailable(post, oldSlug);
    const oldPath = resolveInside(POSTS_DIR, `${oldSlug}.md`);
    const newPath = resolveInside(POSTS_DIR, `${post.slug}.md`);
    if (post.slug !== oldSlug) {
      try { await stat(newPath); throw Object.assign(new Error('新的文章路径已存在'), { status: 409 }); } catch (error) { if (error.status) throw error; if (error.code !== 'ENOENT') throw error; }
    }
    await atomicWrite(newPath, serializePost(post));
    if (newPath !== oldPath) await rm(oldPath);
    return send(response, 200, post);
  }
  if (request.method === 'DELETE' && postMatch) {
    const slug = normalizeSlug(postMatch[1]);
    await rm(resolveInside(POSTS_DIR, `${slug}.md`));
    return send(response, 200, { ok: true });
  }
  if (request.method === 'POST' && url.pathname === '/api/media') {
    const type = String(request.headers['content-type'] || '').split(';')[0];
    if (!IMAGE_TYPES.has(type)) throw Object.assign(new Error('仅支持 PNG、JPEG 和 WebP 图片'), { status: 415 });
    const requested = decodeURIComponent(String(request.headers['x-file-name'] || ''));
    const safeStem = basename(requested, extname(requested)).replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '') || `image-${Date.now()}`;
    const name = `${safeStem}${IMAGE_TYPES.get(type)}`;
    const path = resolveInside(MEDIA_DIR, name);
    await writeFile(path, await readBody(request, true), { flag: 'wx' });
    return send(response, 201, { name, path: `/images/${name}` });
  }
  const mediaMatch = /^\/api\/media\/([^/]+)$/.exec(url.pathname);
  if (request.method === 'DELETE' && mediaMatch) {
    const name = basename(decodeURIComponent(mediaMatch[1]));
    const imagePath = `/images/${name}`;
    if ((await listPosts()).some((post) => post.image === imagePath)) throw Object.assign(new Error('该图片仍被文章引用'), { status: 409 });
    await rm(resolveInside(MEDIA_DIR, name));
    return send(response, 200, { ok: true });
  }
  send(response, 404, { error: '接口不存在' });
}

function mimeFor(name) {
  return ({ '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' })[extname(name).toLowerCase()] || '';
}

export function createAdminServer() {
  return createServer((request, response) => handle(request, response).catch((error) => send(response, error.status || (error.code === 'ENOENT' ? 404 : 400), { error: error.message || '请求失败' })));
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || '')) {
  await mkdir(POSTS_DIR, { recursive: true });
  await mkdir(MEDIA_DIR, { recursive: true });
  createAdminServer().listen(PORT, '127.0.0.1', () => console.log(`BLUE FIELD admin API: http://127.0.0.1:${PORT}`));
}
