import { moveDepth, shouldHandleArrow, swipeDirection } from '../lib/depth-state';
import {
  BufferGeometry,
  Color,
  Fog,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';

const CAMERA_DISTANCE = 1180;
const PLANE_GAP = 880;
const CORRIDOR_FRAME_COUNT = 10;

export function enhanceDepthScene(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-scene-stage]');
  const planeLayer = root.querySelector<HTMLElement>('[data-plane-layer]');
  const controls = root.querySelector<HTMLElement>('[data-scene-controls]');
  const previousButton = root.querySelector<HTMLButtonElement>('[data-depth-previous]');
  const nextButton = root.querySelector<HTMLButtonElement>('[data-depth-next]');
  const announcement = root.querySelector<HTMLElement>('[data-depth-announcement]');
  const planes = Array.from(root.querySelectorAll<HTMLElement>('[data-plane-index]')).slice(0, 4);

  if (
    !stage ||
    !planeLayer ||
    !controls ||
    !previousButton ||
    !nextButton ||
    !announcement ||
    planes.length !== 4
  ) {
    root.dataset.sceneState = 'fallback';
    return;
  }

  const cleanupTasks: Array<() => void> = [];
  let disposed = false;
  const registerCleanup = (cleanup: () => void) => cleanupTasks.push(cleanup);
  const restoreFallback = () => {
    for (let index = 0; index < planes.length; index += 1) {
      const plane = planes[index];
      planeLayer.append(plane);
      plane.dataset.active = String(index === 0);
      plane.dataset.depthVisible = String(index < 2);
      plane.removeAttribute('draggable');
      for (const property of [
        'opacity',
        'pointer-events',
        'position',
        'transform',
        'user-select',
        'z-index',
      ]) {
        plane.style.removeProperty(property);
      }
      const link = plane.querySelector<HTMLAnchorElement>('.depth-plane__link');
      link?.removeAttribute('aria-hidden');
      link?.removeAttribute('tabindex');
      link?.style.removeProperty('pointer-events');
    }
    root.classList.remove('is-enhanced');
    root.dataset.activeIndex = '0';
    root.dataset.cameraPosition = CAMERA_DISTANCE.toFixed(2);
    root.dataset.cameraOffset = '0.00,0.00';
    root.dataset.sceneState = 'fallback';
    root.dataset.renderState = 'settled';
    delete root.dataset.corridorFrames;
    controls.hidden = true;
    announcement.textContent = '';
  };
  registerCleanup(restoreFallback);

  const cleanupScene = () => {
    if (disposed) return;
    disposed = true;
    for (let index = cleanupTasks.length - 1; index >= 0; index -= 1) {
      try {
        cleanupTasks[index]();
      } catch {
        // Continue releasing independently owned resources.
      }
    }
    cleanupTasks.length = 0;
  };

  try {
    const scene = new Scene();
    registerCleanup(() => scene.clear());
    scene.background = new Color(0x07090c);
    scene.fog = new Fog(0x07090c, 850, 5000);

    const camera = new PerspectiveCamera(42, 1, 1, 8000);
    const lookTarget = new Vector3();
    const webglRenderer = new WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    registerCleanup(() => {
      webglRenderer.dispose();
      webglRenderer.forceContextLoss();
    });
    webglRenderer.setClearColor(0x07090c, 1);
    webglRenderer.domElement.setAttribute('aria-hidden', 'true');

    const webglLayer = document.createElement('div');
    webglLayer.className = 'depth-scene__webgl';
    webglLayer.append(webglRenderer.domElement);
    stage.append(webglLayer);
    registerCleanup(() => webglLayer.remove());

    const cssRenderer = new CSS3DRenderer();
    cssRenderer.domElement.className = 'depth-scene__css3d';
    cssRenderer.domElement.setAttribute('aria-hidden', 'false');
    stage.append(cssRenderer.domElement);
    registerCleanup(() => cssRenderer.domElement.remove());

    const gridPoints: Vector3[] = [];
    const gridHalfSize = 3600;
    const gridCenterZ = -2200;
    for (let index = 0; index <= 72; index += 1) {
      const offset = -gridHalfSize + index * 100;
      gridPoints.push(
        new Vector3(-gridHalfSize, -350, gridCenterZ + offset),
        new Vector3(gridHalfSize, -350, gridCenterZ + offset),
        new Vector3(offset, -350, gridCenterZ - gridHalfSize),
        new Vector3(offset, -350, gridCenterZ + gridHalfSize),
      );
    }
    const gridGeometry = new BufferGeometry().setFromPoints(gridPoints);
    registerCleanup(() => gridGeometry.dispose());
    const gridMaterial = new LineBasicMaterial({
      color: 0x153238,
      transparent: true,
      opacity: 0.32,
    });
    registerCleanup(() => gridMaterial.dispose());
    const grid = new LineSegments(gridGeometry, gridMaterial);
    scene.add(grid);

    const corridorGeometry = new BufferGeometry().setFromPoints([
      new Vector3(-950, -430, 0),
      new Vector3(950, -430, 0),
      new Vector3(950, 470, 0),
      new Vector3(-950, 470, 0),
    ]);
    registerCleanup(() => corridorGeometry.dispose());
    const corridorMaterial = new LineBasicMaterial({
      color: 0x2b7b84,
      transparent: true,
      opacity: 0.2,
    });
    registerCleanup(() => corridorMaterial.dispose());
    for (let index = 0; index < CORRIDOR_FRAME_COUNT; index += 1) {
      const corridorFrame = new LineLoop(corridorGeometry, corridorMaterial);
      corridorFrame.position.z = 420 - index * 620;
      scene.add(corridorFrame);
    }
    root.dataset.corridorFrames = String(CORRIDOR_FRAME_COUNT);

    const planeFrameGeometry = new BufferGeometry().setFromPoints([
      new Vector3(-350, -225, 0),
      new Vector3(350, -225, 0),
      new Vector3(350, 225, 0),
      new Vector3(-350, 225, 0),
    ]);
    registerCleanup(() => planeFrameGeometry.dispose());
    const planeFrameMaterial = new LineBasicMaterial({
      color: 0x65d5df,
      transparent: true,
      opacity: 0.46,
    });
    registerCleanup(() => planeFrameMaterial.dispose());

    const spatialPlanes: Array<{
      element: HTMLElement;
      cssObject: CSS3DObject;
      frame: LineLoop;
    }> = [];

    for (const element of planes) {
      const cssObject = new CSS3DObject(element);
      scene.add(cssObject);

      const frame = new LineLoop(planeFrameGeometry, planeFrameMaterial);
      scene.add(frame);
      spatialPlanes.push({ element, cssObject, frame });
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let activeIndex = 0;
    let cameraZ = CAMERA_DISTANCE;
    let targetCameraZ = CAMERA_DISTANCE;
    let pointerX = 0;
    let pointerY = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let baseCameraX = 0;
    let animationFrame: number | null = null;
    registerCleanup(() => {
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    });
    let touchStartX: number | null = null;

    const relativeSlot = (index: number) => {
      const forward = (index - activeIndex + planes.length) % planes.length;
      return forward === planes.length - 1 ? -1 : forward;
    };

    const placePlanes = () => {
      const activeZ = -activeIndex * PLANE_GAP;
      const mobile = root.clientWidth < 768;
      for (let index = 0; index < spatialPlanes.length; index += 1) {
        const slot = relativeSlot(index);
        const placement =
          slot === -1
            ? { x: mobile ? -300 : -660, y: 54, z: activeZ + 720, rotation: 0.045, opacity: 0.32 }
            : slot === 0
              ? { x: mobile ? -90 : 120, y: 0, z: activeZ, rotation: -0.012, opacity: 1 }
              : slot === 1
                ? { x: mobile ? 320 : 760, y: -34, z: activeZ - PLANE_GAP, rotation: -0.035, opacity: 0.54 }
                : { x: mobile ? 650 : -750, y: 36, z: activeZ - PLANE_GAP * 2, rotation: 0.028, opacity: 0.24 };
        const { element, cssObject, frame } = spatialPlanes[index];
        element.dataset.depthVisible = String(!mobile || slot === 0 || slot === 1);
        cssObject.position.set(placement.x, placement.y, placement.z);
        cssObject.rotation.y = placement.rotation;
        frame.position.set(placement.x, placement.y, placement.z - 2);
        frame.rotation.y = placement.rotation;
        frame.scale.set(mobile ? 368 / 700 : 832 / 700, mobile ? 240 / 450 : 464 / 450, 1);
        element.style.opacity = String(placement.opacity);
      }
    };

    const syncActiveState = () => {
      root.dataset.activeIndex = String(activeIndex);
      for (let index = 0; index < planes.length; index += 1) {
        const active = index === activeIndex;
        const plane = planes[index];
        const link = plane.querySelector<HTMLAnchorElement>('.depth-plane__link');
        plane.dataset.active = String(active);
        plane.style.pointerEvents = active ? 'none' : 'auto';
        if (link) {
          link.tabIndex = active ? 0 : -1;
          link.setAttribute('aria-hidden', String(!active));
          link.style.pointerEvents = active ? 'auto' : 'none';
        }
      }
      announcement.textContent = planes[activeIndex].querySelector('h1, h2')?.textContent ?? '';
      placePlanes();
    };

    const render = () => {
      camera.position.set(baseCameraX + pointerX, pointerY, cameraZ);
      lookTarget.set(baseCameraX + pointerX * 0.18, pointerY * 0.18, cameraZ - 1700);
      camera.lookAt(lookTarget);
      root.dataset.cameraPosition = cameraZ.toFixed(2);
      root.dataset.cameraOffset = `${pointerX.toFixed(2)},${pointerY.toFixed(2)}`;
      webglRenderer.render(scene, camera);
      cssRenderer.render(scene, camera);
    };

    const tick = () => {
      animationFrame = null;
      if (disposed || document.hidden) return;

      if (reducedMotion.matches) {
        cameraZ = targetCameraZ;
        pointerX = 0;
        pointerY = 0;
      } else {
        cameraZ += (targetCameraZ - cameraZ) * 0.14;
        pointerX += (targetPointerX - pointerX) * 0.16;
        pointerY += (targetPointerY - pointerY) * 0.16;
      }

      render();
      const moving =
        Math.abs(targetCameraZ - cameraZ) > 0.05 ||
        Math.abs(targetPointerX - pointerX) > 0.05 ||
        Math.abs(targetPointerY - pointerY) > 0.05;
      if (moving) {
        root.dataset.renderState = 'rendering';
        animationFrame = requestAnimationFrame(tick);
      } else {
        root.dataset.renderState = 'settled';
      }
    };

    const requestRender = () => {
      if (animationFrame === null && !document.hidden && !disposed) {
        root.dataset.renderState = 'rendering';
        animationFrame = requestAnimationFrame(tick);
      }
    };

    const setActive = (nextIndex: number) => {
      activeIndex = nextIndex;
      targetCameraZ = -activeIndex * PLANE_GAP + CAMERA_DISTANCE;
      if (reducedMotion.matches) cameraZ = targetCameraZ;
      syncActiveState();
      requestRender();
    };

    const move = (direction: -1 | 1) => setActive(moveDepth(activeIndex, direction, planes.length));
    const onPrevious = () => move(-1);
    const onNext = () => move(1);
    const onPlaneClick = (event: MouseEvent) => {
      const plane = (event.currentTarget as HTMLElement);
      const index = Number(plane.dataset.planeIndex);
      if (index !== activeIndex) {
        event.preventDefault();
        setActive(index);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const focusOwner = document.activeElement;
      if (
        (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') ||
        (focusOwner !== document.body && focusOwner !== root) ||
        !shouldHandleArrow(focusOwner, document.querySelector('dialog[open]') !== null)
      ) {
        return;
      }
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (reducedMotion.matches || event.pointerType === 'touch') return;
      const bounds = root.getBoundingClientRect();
      targetPointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 28;
      targetPointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * -16;
      requestRender();
    };
    const onPointerLeave = () => {
      targetPointerX = 0;
      targetPointerY = 0;
      requestRender();
    };
    const onTouchStart = (event: TouchEvent) => {
      touchStartX = event.touches[0]?.clientX ?? null;
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (touchStartX === null) return;
      const endX = event.changedTouches[0]?.clientX;
      if (endX !== undefined) {
        const direction = swipeDirection(touchStartX - endX);
        if (direction) move(direction);
      }
      touchStartX = null;
    };
    const onResize = () => {
      const width = root.clientWidth;
      const height = root.clientHeight;
      if (!width || !height) return;
      baseCameraX = width < 768 ? -58 : 0;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      webglRenderer.setSize(width, height, false);
      cssRenderer.setSize(width, height);
      placePlanes();
      requestRender();
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        root.dataset.renderState = 'paused';
        if (animationFrame !== null) {
          cancelAnimationFrame(animationFrame);
          animationFrame = null;
        }
      } else if (!document.hidden) {
        requestRender();
      }
    };

    previousButton.addEventListener('click', onPrevious);
    registerCleanup(() => previousButton.removeEventListener('click', onPrevious));
    nextButton.addEventListener('click', onNext);
    registerCleanup(() => nextButton.removeEventListener('click', onNext));
    for (const plane of planes) {
      plane.addEventListener('click', onPlaneClick);
      registerCleanup(() => plane.removeEventListener('click', onPlaneClick));
    }
    window.addEventListener('keydown', onKeyDown);
    registerCleanup(() => window.removeEventListener('keydown', onKeyDown));
    root.addEventListener('pointermove', onPointerMove);
    registerCleanup(() => root.removeEventListener('pointermove', onPointerMove));
    root.addEventListener('pointerleave', onPointerLeave);
    registerCleanup(() => root.removeEventListener('pointerleave', onPointerLeave));
    root.addEventListener('touchstart', onTouchStart, { passive: true });
    registerCleanup(() => root.removeEventListener('touchstart', onTouchStart));
    root.addEventListener('touchend', onTouchEnd, { passive: true });
    registerCleanup(() => root.removeEventListener('touchend', onTouchEnd));
    window.addEventListener('resize', onResize);
    registerCleanup(() => window.removeEventListener('resize', onResize));
    document.addEventListener('visibilitychange', onVisibilityChange);
    registerCleanup(() => document.removeEventListener('visibilitychange', onVisibilityChange));
    window.addEventListener('pagehide', cleanupScene, { once: true });
    registerCleanup(() => window.removeEventListener('pagehide', cleanupScene));
    root.classList.add('is-enhanced');
    controls.hidden = false;
    syncActiveState();
    onResize();
    render();
    root.dataset.renderState = 'settled';
    root.dataset.sceneState = 'ready';
  } catch {
    cleanupScene();
  }
}
