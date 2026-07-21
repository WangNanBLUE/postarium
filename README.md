# Postarium

中文 | [English](#english)

Postarium 是一个把文章放进可旋转 3D 球面的创意个人博客。它结合了 iOS Liquid Glass 风格、空间化内容导航、二进制字符瀑布和整屏动态海报画廊，同时保留完整的静态降级、移动端适配与无障碍体验。

## 特性

- 文章均匀分布在透明 3D 球面，支持自动旋转、拖拽和触控操作。
- 首次点击聚焦文章，周围文章以波纹方式散开；再次点击进入详情页。
- 球面使用星尘光点和纵向 `0/1` 字符瀑布营造空间纵深。
- 最近更新采用整屏动态海报画廊，悬停时同步切换标题和背景。
- 自定义本地后台支持新增、修改、删除、置顶文章及管理封面图片。
- Markdown 是内容唯一数据源，可生成完整静态站点。
- 支持键盘导航、减少动态效果、图片失败降级和响应式布局。

## 技术栈

- [Astro](https://astro.build/)：静态站点与内容集合
- [Three.js](https://threejs.org/)：WebGL 星球与 CSS3D 文章卡片
- TypeScript、原生 CSS 与原生浏览器 API
- Vitest 与 Playwright

## 本地运行

需要 Node.js 22.12.0 或更高版本。

```bash
git clone git@github.com:WangNanBLUE/postarium.git
cd postarium
npm install
npm run dev:admin
```

启动后访问：

- 博客前台：<http://127.0.0.1:4322/>
- 内容后台：<http://127.0.0.1:4322/admin>
- 本地内容 API：<http://127.0.0.1:8081/api/health>

后台服务只监听本机地址，用于直接读写仓库中的 Markdown 和图片文件。它没有身份认证，不应直接暴露到公网。

只运行前台开发服务器：

```bash
npm run dev
```

## 写作与发布

你可以通过 `/admin` 管理文章，也可以直接在 `src/content/posts/` 中创建 Markdown 文件：

```yaml
---
title: '文章标题'
description: '用于首页和归档页的文章摘要'
date: '2026-07-21'
type: 'essay'
image: '/images/cover.webp'
imageAlt: '准确描述封面画面的替代文本'
featuredOrder: 1
---

从这里开始写 Markdown 正文。
```

`type` 支持 `essay`、`project` 和 `moment`。`featuredOrder` 可选，取值范围为 `1-32`；设置后文章会按照数值顺序出现在首页 3D 球面。封面图片存放在 `public/images/`。

内容修改后，生成新的静态站点：

```bash
npm run build
```

构建结果位于 `dist/`。推送到 `main` 后，GitHub Actions 会自动构建并发布到 <https://wangnanblue.github.io/postarium/>。本地构建保持根路径，GitHub Pages 构建会自动使用 `/postarium/` 基础路径。

## 验证

```bash
npm test
npm run check
npm run test:e2e -- --project=chromium --workers=1
```

## 许可

源代码使用 [MIT License](./LICENSE)。`public/images/` 中的示例图片使用各自的 Creative Commons 许可，来源和署名记录在 [public/image-credits.md](./public/image-credits.md)。这些第三方图片不因本项目采用 MIT License 而改变原有授权。

---

## English

Postarium is a creative personal blog that places articles on a rotatable 3D sphere. It combines an iOS-inspired Liquid Glass interface, spatial content navigation, a binary character waterfall, and a full-screen dynamic poster gallery while retaining static fallbacks, mobile support, and accessible interactions.

## Features

- Articles are distributed across a transparent 3D sphere with automatic rotation, dragging, and touch input.
- The first click focuses an article and spreads the others into a ripple; the second click opens the article.
- A star-particle shell and vertical `0/1` streams add visible spatial depth.
- The recent-post section is a full-screen poster gallery whose title and background follow the active image.
- A custom local admin supports creating, editing, deleting, pinning, and assigning cover images.
- Markdown remains the single source of truth and builds into a fully static site.
- Keyboard navigation, reduced motion, image fallbacks, and responsive layouts are included.

## Stack

- [Astro](https://astro.build/) for static pages and content collections
- [Three.js](https://threejs.org/) for the WebGL star field and CSS3D article cards
- TypeScript, native CSS, and browser APIs
- Vitest and Playwright

## Local Development

Node.js 22.12.0 or newer is required.

```bash
git clone git@github.com:WangNanBLUE/postarium.git
cd postarium
npm install
npm run dev:admin
```

Then open:

- Blog: <http://127.0.0.1:4322/>
- Admin: <http://127.0.0.1:4322/admin>
- Local content API: <http://127.0.0.1:8081/api/health>

The content API only listens on the loopback interface and writes directly to the repository's Markdown and image files. It has no authentication and must not be exposed publicly.

To run only the frontend development server:

```bash
npm run dev
```

## Writing and Publishing

Manage posts through `/admin`, or add Markdown files directly under `src/content/posts/` using the frontmatter shown in the Chinese section above.

`type` accepts `essay`, `project`, or `moment`. The optional `featuredOrder` accepts values from `1` to `32` and controls the order of articles on the 3D sphere. Cover images live in `public/images/`.

Build the static site after changing content:

```bash
npm run build
```

The generated site is written to `dist/`. A push to `main` triggers GitHub Actions and publishes the site to <https://wangnanblue.github.io/postarium/>. Local builds stay at the root path, while GitHub Pages builds automatically use `/postarium/` as their base path.

## Verification

```bash
npm test
npm run check
npm run test:e2e -- --project=chromium --workers=1
```

## License

Source code is available under the [MIT License](./LICENSE). Sample images under `public/images/` retain their respective Creative Commons licenses; attribution and source details are listed in [public/image-credits.md](./public/image-credits.md).
