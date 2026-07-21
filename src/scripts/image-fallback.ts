for (const image of document.querySelectorAll<HTMLImageElement>('img[src*="/images/"]')) {
  const container = image.closest<HTMLElement>(
    '[data-plane-index], [data-gallery-tile], .post-feed__media, .article-hero',
  );
  if (!container) continue;

  const showFallback = () => {
    container.dataset.imageState = 'fallback';
  };
  image.addEventListener('error', showFallback, { once: true });
  if (image.complete && image.naturalWidth === 0) showFallback();
}
