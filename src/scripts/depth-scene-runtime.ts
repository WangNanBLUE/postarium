import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  Euler,
  Fog,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';

const CAMERA_Z = 1500;
const MOTION_DAMPING = 9;
const DRAG_THRESHOLD = 7;
const AUTO_ROTATION_SPEED = 0.1;
const STAR_COUNT = 640;
const MAX_SPHERE_POSTS = 32;
const DESKTOP_SPHERE_RADIUS = 550;
const MOBILE_SPHERE_RADIUS = 300;
const DESKTOP_FRONT_SCALE = 0.64;
const DESKTOP_BACK_SCALE = 0.42;
const MOBILE_FRONT_SCALE = 0.62;
const MOBILE_BACK_SCALE = 0.32;
const STAR_PALETTE = [0xf4ead8, 0xffc9a8, 0xf6d98b, 0xf2b6c8, 0xd7d0f4, 0xcbe6c7] as const;
const FRONT = new Vector3(0, 0, 1);
const CUBE_POINTS = [
  new Vector3(-1, -1, 1).normalize(),
  new Vector3(-1, 1, 1).normalize(),
  new Vector3(1, -1, 1).normalize(),
  new Vector3(1, 1, 1).normalize(),
  new Vector3(-1, -1, -1).normalize(),
  new Vector3(-1, 1, -1).normalize(),
  new Vector3(1, -1, -1).normalize(),
  new Vector3(1, 1, -1).normalize(),
] as const;

const createSpherePoints = (count: number) => {
  if (count === CUBE_POINTS.length) return CUBE_POINTS.map((point) => point.clone());
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, index) => {
    const y = 1 - ((index + 0.5) * 2) / count;
    const radius = Math.sqrt(1 - y * y);
    const angle = index * goldenAngle;
    return new Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  });
};

interface Pose {
  position: Vector3;
  quaternion: Quaternion;
  scale: number;
  opacity: number;
}

export function enhanceDepthScene(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-scene-stage]');
  const planeLayer = root.querySelector<HTMLElement>('[data-plane-layer]');
  const backdrop = root.querySelector<HTMLButtonElement>('[data-scene-backdrop]');
  const announcement = root.querySelector<HTMLElement>('[data-depth-announcement]');
  const planes = Array.from(root.querySelectorAll<HTMLElement>('[data-plane-index]')).slice(0, MAX_SPHERE_POSTS);
  const spherePoints = createSpherePoints(planes.length);

  if (!stage || !planeLayer || !backdrop || !announcement || planes.length === 0) {
    root.dataset.sceneState = 'fallback';
    return;
  }

  const cleanups: Array<() => void> = [];
  let disposed = false;
  const onCleanup = (task: () => void) => cleanups.push(task);
  const listen = (
    target: HTMLElement | Window | Document,
    type: string,
    listener: EventListener,
    options?: AddEventListenerOptions,
  ) => {
    target.addEventListener(type, listener, options);
    onCleanup(() => target.removeEventListener(type, listener, options));
  };

  const restoreFallback = () => {
    for (let index = 0; index < planes.length; index += 1) {
      const plane = planes[index];
      planeLayer.append(plane);
      plane.dataset.active = String(index === 0);
      plane.dataset.depthVisible = String(index < 2);
      plane.removeAttribute('style');
      delete plane.dataset.layoutRole;
      delete plane.dataset.spherePoint;
      delete plane.dataset.sphereSide;
      const link = plane.querySelector<HTMLAnchorElement>('.depth-plane__link');
      link?.removeAttribute('aria-hidden');
      link?.removeAttribute('tabindex');
    }
    root.classList.remove('is-enhanced', 'is-dragging');
    root.dataset.sceneState = 'fallback';
    root.dataset.sceneMode = 'sphere';
    root.dataset.selectedIndex = '-1';
    root.dataset.renderState = 'settled';
    backdrop.hidden = true;
  };
  onCleanup(restoreFallback);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    for (let index = cleanups.length - 1; index >= 0; index -= 1) {
      try { cleanups[index](); } catch { /* release remaining resources */ }
    }
    cleanups.length = 0;
  };

  try {
    const scene = new Scene();
    scene.background = new Color(0x07090c);
    scene.fog = new Fog(0x07090c, 950, 4200);
    onCleanup(() => scene.clear());

    const camera = new PerspectiveCamera(42, 1, 1, 6000);
    camera.position.z = CAMERA_Z;
    const webglRenderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    webglRenderer.setClearColor(0x07090c, 1);
    webglRenderer.domElement.setAttribute('aria-hidden', 'true');
    onCleanup(() => { webglRenderer.dispose(); webglRenderer.forceContextLoss(); });

    const webglLayer = document.createElement('div');
    webglLayer.className = 'depth-scene__webgl';
    webglLayer.append(webglRenderer.domElement);
    stage.append(webglLayer);
    onCleanup(() => webglLayer.remove());

    const cssRenderer = new CSS3DRenderer();
    cssRenderer.domElement.className = 'depth-scene__css3d';
    stage.append(cssRenderer.domElement);
    onCleanup(() => cssRenderer.domElement.remove());

    const gridPoints: Vector3[] = [];
    for (let index = -36; index <= 36; index += 1) {
      const offset = index * 100;
      gridPoints.push(
        new Vector3(-3600, -430, offset - 2000), new Vector3(3600, -430, offset - 2000),
        new Vector3(offset, -430, -5600), new Vector3(offset, -430, 1600),
      );
    }
    const gridGeometry = new BufferGeometry().setFromPoints(gridPoints);
    const gridMaterial = new LineBasicMaterial({ color: 0x153238, transparent: true, opacity: 0.32 });
    scene.add(new LineSegments(gridGeometry, gridMaterial));
    onCleanup(() => { gridGeometry.dispose(); gridMaterial.dispose(); });

    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 64;
    glowCanvas.height = 64;
    const glowContext = glowCanvas.getContext('2d');
    if (!glowContext) throw new Error('Unable to create star glow texture');
    const glowGradient = glowContext.createRadialGradient(32, 32, 0, 32, 32, 32);
    glowGradient.addColorStop(0, 'rgba(255,255,255,1)');
    glowGradient.addColorStop(0.16, 'rgba(255,255,255,0.96)');
    glowGradient.addColorStop(0.48, 'rgba(255,255,255,0.36)');
    glowGradient.addColorStop(1, 'rgba(255,255,255,0)');
    glowContext.fillStyle = glowGradient;
    glowContext.fillRect(0, 0, 64, 64);
    const glowTexture = new CanvasTexture(glowCanvas);
    onCleanup(() => glowTexture.dispose());

    const starRadius = 560;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const starPoints: Vector3[] = [];
    const starColors: number[] = [];
    for (let index = 0; index < STAR_COUNT; index += 1) {
      const y = 1 - (index / (STAR_COUNT - 1)) * 2;
      const radial = Math.sqrt(1 - y * y);
      const angle = index * goldenAngle;
      starPoints.push(
        new Vector3(
          Math.cos(angle) * radial * starRadius,
          y * starRadius,
          Math.sin(angle) * radial * starRadius,
        ),
      );
      const color = new Color(STAR_PALETTE[(index * 5 + Math.floor(index / 17)) % STAR_PALETTE.length]);
      starColors.push(color.r, color.g, color.b);
    }
    const starGeometry = new BufferGeometry().setFromPoints(starPoints);
    starGeometry.setAttribute('color', new Float32BufferAttribute(starColors, 3));
    const starMaterial = new PointsMaterial({
      color: 0xffffff,
      vertexColors: true,
      size: 5,
      map: glowTexture,
      transparent: true,
      opacity: 0.82,
      alphaTest: 0.01,
      depthWrite: false,
      sizeAttenuation: true,
      blending: AdditiveBlending,
    });
    const starHaloMaterial = new PointsMaterial({
      color: 0xffffff,
      vertexColors: true,
      size: 28,
      map: glowTexture,
      transparent: true,
      opacity: 0.2,
      alphaTest: 0.001,
      depthWrite: false,
      sizeAttenuation: true,
      blending: AdditiveBlending,
    });
    const starHalo = new Points(starGeometry, starHaloMaterial);
    const starShell = new Points(starGeometry, starMaterial);
    starShell.renderOrder = 1;
    scene.add(starHalo, starShell);
    onCleanup(() => {
      starGeometry.dispose();
      starMaterial.dispose();
      starHaloMaterial.dispose();
    });

    const spatialPlanes = planes.map((element, index) => {
      const cssObject = new CSS3DObject(element);
      scene.add(cssObject);
      element.dataset.spherePoint = spherePoints[index].toArray().map((value) => value.toFixed(3)).join(',');
      return {
        element,
        cssObject,
        target: { position: new Vector3(), quaternion: new Quaternion(), scale: 1, opacity: 1 } as Pose,
      };
    });

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sphereRotation = new Euler(-0.08, 0.14, 0, 'YXZ');
    const sphereQuaternion = new Quaternion();
    let selectedIndex = -1;
    let animationFrame: number | null = null;
    let previousTime: number | null = null;
    let dragPointer: number | null = null;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragX = 0;
    let dragY = 0;
    let dragMoved = false;
    let interactionActive = false;
    onCleanup(() => {
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    });

    const syncLinks = () => {
      for (let index = 0; index < planes.length; index += 1) {
        const link = planes[index].querySelector<HTMLAnchorElement>('.depth-plane__link');
        const readable = index === selectedIndex;
        if (link) {
          link.tabIndex = readable ? 0 : -1;
          link.setAttribute('aria-hidden', String(!readable));
          link.style.pointerEvents = readable ? 'auto' : 'none';
        }
      }
    };

    const autoRotationRunning = () =>
      selectedIndex === -1 && !interactionActive && !reducedMotion.matches;
    const syncAutoRotationState = () => {
      root.dataset.autoRotationState = reducedMotion.matches
        ? 'off'
        : autoRotationRunning()
          ? 'running'
          : 'paused';
    };

    const setSphereTargets = (snap = false) => {
      const mobile = root.clientWidth < 768;
      const radius = mobile ? MOBILE_SPHERE_RADIUS : DESKTOP_SPHERE_RADIUS;
      root.dataset.sphereRadius = String(radius);
      sphereQuaternion.setFromEuler(sphereRotation);
      starHalo.scale.setScalar(radius / 560);
      starHalo.quaternion.copy(sphereQuaternion);
      starShell.scale.setScalar(radius / 560);
      starShell.quaternion.copy(sphereQuaternion);
      starMaterial.opacity = 0.82;
      starHaloMaterial.opacity = 0.2;
      for (let index = 0; index < spatialPlanes.length; index += 1) {
        const item = spatialPlanes[index];
        const normal = spherePoints[index].clone().applyQuaternion(sphereQuaternion);
        const frontFacing = normal.z > 0;
        const facingNormal = frontFacing ? normal : normal.clone().negate();
        item.target.position.copy(normal).multiplyScalar(radius);
        item.target.quaternion.setFromUnitVectors(FRONT, facingNormal);
        item.target.scale = frontFacing
          ? mobile
            ? MOBILE_FRONT_SCALE
            : DESKTOP_FRONT_SCALE
          : mobile
            ? MOBILE_BACK_SCALE
            : DESKTOP_BACK_SCALE;
        item.target.opacity = frontFacing
          ? MathUtils.lerp(0.16, 1, normal.z)
          : MathUtils.lerp(0.1, 0.32, -normal.z);
        item.element.dataset.depthVisible = 'true';
        item.element.dataset.sphereSide = frontFacing ? 'front' : 'back';
        item.element.dataset.sphereScale = item.target.scale.toFixed(2);
        item.element.dataset.active = 'false';
        item.element.dataset.layoutRole = 'sphere';
        item.element.style.pointerEvents = frontFacing ? 'auto' : 'none';
        item.element.style.removeProperty('z-index');
      }
      root.dataset.sphereRotation = `${sphereRotation.x.toFixed(3)},${sphereRotation.y.toFixed(3)}`;
      root.dataset.activeIndex = '-1';
      root.dataset.layoutState = snap || reducedMotion.matches ? 'settled' : 'transitioning';
      if (snap || reducedMotion.matches) snapToTargets();
    };

    const setFocusTargets = (index: number, snap = false) => {
      selectedIndex = index;
      syncAutoRotationState();
      root.dataset.sceneMode = 'focus';
      root.dataset.selectedIndex = String(index);
      root.dataset.activeIndex = String(index);
      root.dataset.waveState = snap || reducedMotion.matches ? 'settled' : 'spreading';
      starMaterial.opacity = 0.18;
      starHaloMaterial.opacity = 0.05;
      backdrop.hidden = false;
      const mobile = root.clientWidth < 768;
      const ringRadiusX = mobile ? 250 : 550;
      const ringRadiusY = mobile ? 235 : 310;
      const ringCount = spatialPlanes.length - 1;
      let ringIndex = 0;
      for (let planeIndex = 0; planeIndex < spatialPlanes.length; planeIndex += 1) {
        const item = spatialPlanes[planeIndex];
        const selected = planeIndex === index;
        if (selected) {
          item.target.position.set(0, mobile ? -20 : 0, 260);
          item.target.quaternion.identity();
          item.target.scale = mobile ? 1.02 : 0.92;
          item.target.opacity = 1;
          item.element.dataset.layoutRole = 'selected';
          item.element.dataset.active = 'true';
          item.element.style.pointerEvents = 'auto';
          item.element.style.zIndex = '4';
        } else {
          const angle = -Math.PI / 2 + ringIndex * (Math.PI * 2 / ringCount);
          item.target.position.set(Math.cos(angle) * ringRadiusX, Math.sin(angle) * ringRadiusY, -60 - ringIndex * 35);
          item.target.quaternion.setFromEuler(new Euler(0, 0, (ringIndex - 1) * 0.12));
          item.target.scale = mobile ? 0.32 : 0.42;
          item.target.opacity = 0.56;
          item.element.dataset.layoutRole = 'ring';
          item.element.dataset.active = 'false';
          item.element.style.pointerEvents = 'auto';
          item.element.style.zIndex = String(3 - ringIndex);
          ringIndex += 1;
        }
        item.element.dataset.depthVisible = 'true';
      }
      syncLinks();
      announcement.textContent = planes[index].querySelector('h1, h2')?.textContent ?? '';
      root.dataset.layoutState = snap || reducedMotion.matches ? 'settled' : 'transitioning';
      if (snap || reducedMotion.matches) {
        snapToTargets();
      }
    };

    function snapToTargets() {
      for (const item of spatialPlanes) {
        item.cssObject.position.copy(item.target.position);
        item.cssObject.quaternion.copy(item.target.quaternion);
        item.cssObject.scale.setScalar(item.target.scale);
        item.element.style.opacity = String(item.target.opacity);
      }
    }

    const render = () => {
      webglRenderer.render(scene, camera);
      cssRenderer.render(scene, camera);
    };

    const tick = (time: number) => {
      animationFrame = null;
      if (disposed || document.hidden) return;
      const delta = previousTime === null ? 1 / 60 : Math.min((time - previousTime) / 1000, 1 / 30);
      previousTime = time;
      const autoRotating = autoRotationRunning();
      if (autoRotating) {
        sphereRotation.y = MathUtils.euclideanModulo(
          sphereRotation.y + AUTO_ROTATION_SPEED * delta + Math.PI,
          Math.PI * 2,
        ) - Math.PI;
        setSphereTargets();
      }
      let moving = false;
      for (const item of spatialPlanes) {
        if (reducedMotion.matches) {
          item.cssObject.position.copy(item.target.position);
          item.cssObject.quaternion.copy(item.target.quaternion);
          item.cssObject.scale.setScalar(item.target.scale);
        } else {
          item.cssObject.position.lerp(item.target.position, 1 - Math.exp(-MOTION_DAMPING * delta));
          item.cssObject.quaternion.slerp(item.target.quaternion, 1 - Math.exp(-MOTION_DAMPING * delta));
          const scale = MathUtils.damp(item.cssObject.scale.x, item.target.scale, MOTION_DAMPING, delta);
          item.cssObject.scale.setScalar(scale);
        }
        const opacity = MathUtils.damp(Number(item.element.style.opacity || 1), item.target.opacity, MOTION_DAMPING, delta);
        item.element.style.opacity = String(opacity);
        moving ||= item.cssObject.position.distanceTo(item.target.position) > 0.2 || Math.abs(item.cssObject.scale.x - item.target.scale) > 0.001 || Math.abs(opacity - item.target.opacity) > 0.002;
      }
      render();
      root.dataset.layoutState = moving ? 'transitioning' : 'settled';
      if (!moving && selectedIndex !== -1) root.dataset.waveState = 'settled';
      root.dataset.renderState = moving || autoRotating ? 'rendering' : 'settled';
      if (moving || autoRotating) animationFrame = requestAnimationFrame(tick);
      else previousTime = null;
    };

    const requestRender = () => {
      if (animationFrame === null && !disposed && !document.hidden) {
        root.dataset.renderState = 'rendering';
        animationFrame = requestAnimationFrame(tick);
      }
    };

    const enterSphere = (snap = false) => {
      selectedIndex = -1;
      syncAutoRotationState();
      root.dataset.sceneMode = 'sphere';
      root.dataset.selectedIndex = '-1';
      root.dataset.waveState = 'idle';
      backdrop.hidden = true;
      syncLinks();
      setSphereTargets(snap);
      requestRender();
    };

    const focusPlane = (index: number) => {
      setFocusTargets(index);
      requestRender();
    };

    const onPlaneClick = (event: MouseEvent) => {
      const index = Number((event.currentTarget as HTMLElement).dataset.planeIndex);
      if (dragMoved) {
        event.preventDefault();
        dragMoved = false;
        return;
      }
      if (selectedIndex === index) {
        event.preventDefault();
        const href = planes[index].querySelector<HTMLAnchorElement>('.depth-plane__link')?.href;
        if (href) window.location.assign(href);
        return;
      }
      event.preventDefault();
      focusPlane(index);
    };

    const onSceneClick = (event: MouseEvent) => {
      if (
        selectedIndex !== -1 &&
        !(event.target as HTMLElement).closest('[data-plane-index]')
      ) enterSphere();
    };

    const rotateBy = (x: number, y: number) => {
      if (selectedIndex !== -1) return;
      sphereRotation.x = MathUtils.euclideanModulo(
        sphereRotation.x + y + Math.PI,
        Math.PI * 2,
      ) - Math.PI;
      sphereRotation.y += x;
      setSphereTargets();
      requestRender();
    };

    const onPointerDown = (event: PointerEvent) => {
      interactionActive = true;
      syncAutoRotationState();
      if (
        selectedIndex !== -1 ||
        (event.target as HTMLElement).closest('[data-plane-index], button, a')
      ) return;
      dragPointer = event.pointerId;
      dragStartX = dragX = event.clientX;
      dragStartY = dragY = event.clientY;
      dragMoved = false;
      root.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (dragPointer !== event.pointerId) return;
      const total = Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY);
      if (total >= DRAG_THRESHOLD) {
        dragMoved = true;
        root.classList.add('is-dragging');
        rotateBy((event.clientX - dragX) * 0.006, (event.clientY - dragY) * 0.006);
      }
      dragX = event.clientX;
      dragY = event.clientY;
    };
    const onPointerUp = (event: PointerEvent) => {
      interactionActive = false;
      syncAutoRotationState();
      requestRender();
      if (dragPointer !== event.pointerId) return;
      dragPointer = null;
      root.classList.remove('is-dragging');
      if (root.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId);
    };
    const onResize = () => {
      const width = root.clientWidth;
      const height = root.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      webglRenderer.setSize(width, height, false);
      cssRenderer.setSize(width, height);
      if (selectedIndex === -1) setSphereTargets(true);
      else setFocusTargets(selectedIndex, true);
      render();
      root.dataset.renderState = 'settled';
    };
    const onVisibility = () => {
      if (document.hidden) {
        if (animationFrame !== null) cancelAnimationFrame(animationFrame);
        animationFrame = null;
        previousTime = null;
        root.dataset.renderState = 'paused';
        root.dataset.autoRotationState = 'paused';
      } else {
        syncAutoRotationState();
        requestRender();
      }
    };

    for (const plane of planes) listen(plane, 'click', onPlaneClick as EventListener);
    listen(root, 'click', onSceneClick as EventListener);
    listen(root, 'pointerdown', onPointerDown as EventListener);
    listen(root, 'pointermove', onPointerMove as EventListener);
    listen(root, 'pointerup', onPointerUp as EventListener);
    listen(root, 'pointercancel', onPointerUp as EventListener);
    listen(backdrop, 'click', (() => enterSphere()) as EventListener);
    listen(window, 'resize', onResize as EventListener);
    listen(document, 'visibilitychange', onVisibility as EventListener);
    listen(window, 'pagehide', dispose as EventListener, { once: true });

    root.classList.add('is-enhanced');
    root.dataset.layoutVariant = 'sphere';
    root.dataset.spherePoints = String(spherePoints.length);
    root.dataset.spherePerspective = 'through';
    root.dataset.starShell = 'surface';
    root.dataset.sphereStars = String(STAR_COUNT);
    root.dataset.starPalette = 'muted-spectrum';
    root.dataset.starColors = String(STAR_PALETTE.length);
    root.dataset.starLayers = '2';
    root.dataset.autoRotation = 'y';
    root.dataset.autoRotationSpeed = String(AUTO_ROTATION_SPEED);
    root.dataset.cameraPosition = CAMERA_Z.toFixed(2);
    root.dataset.cameraOffset = '0.00,0.00';
    enterSphere(true);
    onResize();
    root.dataset.sceneState = 'ready';
  } catch {
    dispose();
  }
}
