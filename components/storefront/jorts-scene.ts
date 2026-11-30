import {
  AmbientLight,
  CanvasTexture,
  DirectionalLight,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import gsap from "gsap";
import { createPhotoVolume } from "./jorts-geometry";
import { productTexturePath } from "@/lib/product-texture";

export interface JortsScene {
  setMotion: (enabled: boolean, reduced?: boolean) => void;
  setProgress: (progress: number) => void;
  turn: (angle?: number) => void;
  reset: () => void;
  dispose: () => void;
}

interface SceneOptions {
  host: HTMLElement;
  source: string;
  backSource?: string;
  motion: boolean;
  reduced: boolean;
  onReady: () => void;
  onFailure: () => void;
}

/** Loaded on the client in a separate chunk; the product photo is the fallback. */
export function createJortsScene(options: SceneOptions): JortsScene {
  const { host, source, backSource, onReady, onFailure } = options;
  let reduced = options.reduced;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.dataset.engine = "threejs";
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new OrthographicCamera(-3, 3, 2.4, -2.4, 0.1, 40);
  camera.position.set(0, 0, 8);
  const garment = new Group();
  scene.add(garment);
  const key = new DirectionalLight(0xffffff, 2.1);
  key.position.set(-2, 3, 5);
  const fill = new DirectionalLight(0xdfefff, 1.4);
  fill.position.set(3, 1, -4);
  scene.add(new AmbientLight(0xffffff, 1.8), key, fill);

  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  const state = { x: 0, y: 0, turn: 0, phase: 0, progress: 0, entrance: 0 };
  let enabled = options.motion;
  let visible = false;
  let loaded = false;
  let garmentWidth = 2.8;
  let disposed = false;
  let running = false;
  let pendingFrame = 0;
  let turnTween: gsap.core.Tween | null = null;
  let drag: {
    id: number;
    x: number;
    y: number;
    turn: number;
    horizontal: boolean;
  } | null = null;

  const draw = () => {
    pendingFrame = 0;
    if (disposed || !loaded) return;
    const floating = Math.sin(state.phase);
    garment.position.set(0, floating * 0.12 + (1 - state.entrance) * -0.4, 0);
    garment.rotation.set(
      state.y + Math.sin(state.progress * Math.PI) * 0.12,
      state.turn + state.x + state.progress * 0.85,
      -0.11 + floating * 0.035 + state.progress * 0.18,
    );
    garment.scale.setScalar(
      (0.85 + state.entrance * 0.15) * (1 - state.progress * 0.06),
    );
    const angle = String(
      Math.round(((((garment.rotation.y * 180) / Math.PI) % 360) + 360) % 360),
    );
    if (host.getAttribute("aria-valuenow") !== angle) {
      host.setAttribute("aria-valuenow", angle);
      host.setAttribute("aria-valuetext", `Rotation: ${angle} degrees`);
    }
    renderer.render(scene, camera);
  };
  const invalidate = () => {
    if (!running && !pendingFrame && !disposed && visible && !document.hidden) {
      pendingFrame = requestAnimationFrame(draw);
    }
  };
  const float = gsap.to(state, {
    phase: Math.PI * 2,
    duration: 7,
    repeat: -1,
    ease: "none",
    paused: true,
  });
  const updateLoop = () => {
    const next = enabled && visible && !document.hidden && loaded && !disposed;
    if (next && !running) {
      running = true;
      float.resume();
      gsap.ticker.add(draw);
    } else if (!next && running) {
      running = false;
      float.pause();
      gsap.ticker.remove(draw);
    }
    invalidate();
  };

  const xTo = gsap.quickTo(state, "x", {
    duration: 0.7,
    ease: "power3.out",
    onUpdate: invalidate,
  });
  const yTo = gsap.quickTo(state, "y", {
    duration: 0.7,
    ease: "power3.out",
    onUpdate: invalidate,
  });
  const move = (event: PointerEvent) => {
    if (!loaded) return;
    if (drag?.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.horizontal && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        release(event);
        return;
      }
      if (Math.abs(dx) > 5) drag.horizontal = true;
      if (drag.horizontal) {
        state.turn = drag.turn + dx * 0.012;
        invalidate();
      }
      return;
    }
    if (event.pointerType !== "mouse" || !enabled) return;
    const rect = host.getBoundingClientRect();
    xTo(
      gsap.utils.clamp(
        -1,
        1,
        ((event.clientX - rect.left) / rect.width - 0.5) * 2,
      ) * 0.56,
    );
    yTo(
      gsap.utils.clamp(
        -1,
        1,
        ((event.clientY - rect.top) / rect.height - 0.5) * 2,
      ) * 0.2,
    );
  };
  const press = (event: PointerEvent) => {
    if (!loaded || (event.pointerType === "mouse" && event.button !== 0))
      return;
    turnTween?.kill();
    turnTween = null;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      turn: state.turn,
      horizontal: false,
    };
    host.setPointerCapture(event.pointerId);
    host.dataset.dragging = "true";
    xTo(0);
    yTo(0);
  };
  function release(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    if (host.hasPointerCapture(event.pointerId))
      host.releasePointerCapture(event.pointerId);
    drag = null;
    delete host.dataset.dragging;
  }
  const leave = () => {
    if (!drag) {
      xTo(0);
      yTo(0);
    }
  };

  const resize = () => {
    if (disposed) return;
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const viewHeight = Math.max(4.8, (garmentWidth + 0.8) / aspect);
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.left = (-viewHeight * aspect) / 2;
    camera.right = (viewHeight * aspect) / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    invalidate();
  };
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(host);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  });
  visibilityObserver.observe(host);
  document.addEventListener("visibilitychange", updateLoop);
  host.addEventListener("pointerdown", press);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", release);
  host.addEventListener("pointercancel", release);
  host.addEventListener("pointerleave", leave);

  function dispose() {
    if (disposed) return;
    disposed = true;
    gsap.ticker.remove(draw);
    gsap.killTweensOf(state);
    cancelAnimationFrame(pendingFrame);
    visibilityObserver.disconnect();
    sizeObserver.disconnect();
    document.removeEventListener("visibilitychange", updateLoop);
    host.removeEventListener("pointerdown", press);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerup", release);
    host.removeEventListener("pointercancel", release);
    host.removeEventListener("pointerleave", leave);
    renderer.domElement.removeEventListener("webglcontextlost", contextLost);
    for (const item of geometries) item.dispose();
    for (const item of materials) item.dispose();
    for (const item of textures) item.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  }
  function contextLost(event: Event) {
    event.preventDefault();
    dispose();
    onFailure();
  }
  renderer.domElement.addEventListener("webglcontextlost", contextLost);

  const loader = new TextureLoader().setCrossOrigin("anonymous");
  loader
    .loadAsync(productTexturePath(source))
    .then(async (front) => {
      if (disposed) {
        front.dispose();
        return;
      }
      textures.add(front);
      front.colorSpace = SRGBColorSpace;
      front.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      const { surface, sides, width, height } = createPhotoVolume(
        front,
        coarse,
      );
      garmentWidth = width;
      geometries.add(surface);
      geometries.add(sides);
      let rear = front;
      // A second real photograph takes precedence over the stylized reverse.
      if (backSource) {
        try {
          rear = await loader.loadAsync(productTexturePath(backSource));
          if (disposed) {
            rear.dispose();
            return;
          }
          rear.colorSpace = SRGBColorSpace;
          textures.add(rear);
        } catch {
          /* Keep the original image when an optional photo fails. */
        }
      }
      if (disposed) return;
      let backGeometry = surface.clone();
      if (rear !== front) {
        backGeometry.dispose();
        const reverseVolume = createPhotoVolume(rear, coarse);
        backGeometry = reverseVolume.surface;
        backGeometry.scale(
          width / reverseVolume.width,
          height / reverseVolume.height,
          1,
        );
        reverseVolume.sides.dispose();
      }
      backGeometry.rotateY(Math.PI);
      geometries.add(backGeometry);
      const frontMaterial = new MeshStandardMaterial({
        map: front,
        alphaTest: 0.35,
        roughness: 0.95,
        metalness: 0,
        emissive: 0xffffff,
        emissiveMap: front,
        emissiveIntensity: 0.24,
      });
      const backMaterial = frontMaterial.clone();
      backMaterial.map = rear;
      backMaterial.emissiveMap = rear;
      const edgeMaterial = new MeshStandardMaterial({
        color: 0x245f83,
        roughness: 1,
        side: DoubleSide,
      });
      [frontMaterial, backMaterial, edgeMaterial].forEach((m) =>
        materials.add(m),
      );
      garment.add(
        new Mesh(surface, frontMaterial),
        new Mesh(backGeometry, backMaterial),
        new Mesh(sides, edgeMaterial),
      );

      const shadowCanvas = document.createElement("canvas");
      shadowCanvas.width = shadowCanvas.height = 128;
      const ctx = shadowCanvas.getContext("2d");
      if (ctx) {
        const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
        gradient.addColorStop(0, "rgba(0,0,0,0.24)");
        gradient.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);
        const shadowTexture = new CanvasTexture(shadowCanvas);
        textures.add(shadowTexture);
        const shadowGeometry = new PlaneGeometry(3.25, 0.4);
        const shadowMaterial = new MeshBasicMaterial({
          map: shadowTexture,
          transparent: true,
          depthWrite: false,
        });
        geometries.add(shadowGeometry);
        materials.add(shadowMaterial);
        const shadow = new Mesh(shadowGeometry, shadowMaterial);
        shadow.position.set(0, -2.08, -0.4);
        scene.add(shadow);
      }
      loaded = true;
      resize();
      if (enabled)
        gsap.to(state, {
          entrance: 1,
          duration: 1.25,
          ease: "power3.out",
          onUpdate: invalidate,
        });
      else state.entrance = 1;
      draw();
      onReady();
      updateLoop();
    })
    .catch(() => {
      if (!disposed) {
        dispose();
        onFailure();
      }
    });

  return {
    setMotion(next, reduce = reduced) {
      enabled = next;
      reduced = reduce;
      if (!next) {
        xTo(0);
        yTo(0);
      }
      updateLoop();
    },
    setProgress(progress) {
      state.progress = progress;
      invalidate();
    },
    turn(angle = (Math.PI * 2) / 3) {
      if (!loaded || disposed) return;
      turnTween?.kill();
      turnTween = gsap.to(state, {
        turn: state.turn + angle,
        duration: reduced ? 0 : 1.15,
        ease: "power3.inOut",
        onUpdate: invalidate,
      });
    },
    reset() {
      if (disposed) return;
      turnTween?.kill();
      xTo(0);
      yTo(0);
      turnTween = gsap.to(state, {
        turn: Math.round(state.turn / (Math.PI * 2)) * Math.PI * 2,
        duration: reduced ? 0 : 0.7,
        ease: "power3.out",
        onUpdate: invalidate,
      });
    },
    dispose,
  };
}
