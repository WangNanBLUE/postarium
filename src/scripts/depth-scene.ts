const sceneRoots = Array.from(document.querySelectorAll<HTMLElement>('[data-depth-scene]'));

if (sceneRoots.length > 0) {
  void import('./depth-scene-runtime')
    .then(({ enhanceDepthScene }) => {
      for (const sceneRoot of sceneRoots) enhanceDepthScene(sceneRoot);
    })
    .catch(() => {
      for (const sceneRoot of sceneRoots) sceneRoot.dataset.sceneState = 'fallback';
    });
}
