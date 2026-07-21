import { shuffleAssignments } from '../lib/recent-gallery';

interface TilePayload {
  href: string;
  label: string;
  slug: string;
  title: string;
  src: string;
  alt: string;
}

const gallery = document.querySelector<HTMLElement>('[data-recent-gallery]');

if (gallery) {
  const tiles = Array.from(gallery.querySelectorAll<HTMLAnchorElement>('[data-gallery-tile]'));
  const titleElement = gallery.querySelector<HTMLElement>('[data-recent-title]');
  const backgroundLayers = Array.from(
    gallery.querySelectorAll<HTMLElement>('[data-gallery-background-layer]'),
  );
  const defaultTitle = titleElement?.textContent ?? '最近更新';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let hoveredTile: HTMLAnchorElement | null = null;
  let focusedTile: HTMLAnchorElement | null = null;
  let titleAnimation: Animation | null = null;
  let visibleBackgroundLayer = 0;
  let activeBackgroundSource = '';

  const syncTitle = () => {
    const activeTile = hoveredTile ?? focusedTile;
    const nextTitle = activeTile?.dataset.postTitle ?? defaultTitle;
    const nextBackgroundSource =
      activeTile?.querySelector<HTMLImageElement>('img')?.getAttribute('src') ?? '';

    if (nextBackgroundSource !== activeBackgroundSource) {
      activeBackgroundSource = nextBackgroundSource;
      if (nextBackgroundSource && backgroundLayers.length === 2) {
        visibleBackgroundLayer = 1 - visibleBackgroundLayer;
        const nextLayer = backgroundLayers[visibleBackgroundLayer];
        const previousLayer = backgroundLayers[1 - visibleBackgroundLayer];
        nextLayer.style.backgroundImage = `url(${JSON.stringify(nextBackgroundSource)})`;
        nextLayer.dataset.visible = 'true';
        delete previousLayer.dataset.visible;
        gallery.dataset.backgroundActive = 'true';
        gallery.dataset.backgroundSource = nextBackgroundSource;
      } else {
        backgroundLayers.forEach((layer) => delete layer.dataset.visible);
        delete gallery.dataset.backgroundActive;
        delete gallery.dataset.backgroundSource;
      }
    }

    if (!titleElement) return;
    if (titleElement.textContent === nextTitle) return;
    titleElement.textContent = nextTitle;
    if (reducedMotion) return;
    titleAnimation?.cancel();
    titleAnimation = titleElement.animate(
      [{ opacity: 0.35 }, { opacity: 1 }],
      { duration: 180, easing: 'ease-out' },
    );
  };

  const payloads = tiles.map<TilePayload>((tile) => {
    const image = tile.querySelector<HTMLImageElement>('img');
    if (!image) throw new Error('Recent gallery tile is missing its image');
    return {
      href: tile.getAttribute('href') ?? '/',
      label: tile.getAttribute('aria-label') ?? '',
      slug: tile.dataset.postSlug ?? '',
      title: tile.dataset.postTitle ?? '',
      src: image.getAttribute('src') ?? '',
      alt: image.alt,
    };
  });

  shuffleAssignments(payloads).forEach((payload, index) => {
    const tile = tiles[index];
    const image = tile.querySelector<HTMLImageElement>('img');
    if (!image) return;
    tile.href = payload.href;
    tile.setAttribute('aria-label', payload.label);
    tile.dataset.postSlug = payload.slug;
    tile.dataset.postTitle = payload.title;
    image.src = payload.src;
    image.alt = payload.alt;
  });

  tiles.forEach((tile) => {
    tile.addEventListener('pointerenter', () => {
      hoveredTile = tile;
      syncTitle();
    });
    tile.addEventListener('pointerleave', () => {
      if (hoveredTile === tile) hoveredTile = null;
      syncTitle();
    });
    tile.addEventListener('focus', () => {
      focusedTile = tile;
      syncTitle();
    });
    tile.addEventListener('blur', () => {
      if (focusedTile === tile) focusedTile = null;
      syncTitle();
    });
  });
  gallery.dataset.galleryEnhanced = 'true';
}
