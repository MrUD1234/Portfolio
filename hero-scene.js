/**
 * MR UD — hero sculpture
 * ----------------------
 * Procedural Three.js module for the reserved .hero__visual container.
 * The opening intro remains authoritative; this module only listens for its
 * reveal class and then runs the sculpture assembly.
 */

const THREE_MODULE = 'https://cdn.jsdelivr.net/npm/three@0.166.1/build/three.module.min.js';
const ASSEMBLY_DURATION = 3200;
const root = document.documentElement;
const container = document.querySelector('.hero__visual');

let THREE;

if (container) {
  startHeroScene().catch(function () {
    root.classList.add('hero-scene-unavailable');
  });
}

async function startHeroScene() {
  if (!supportsWebGL()) {
    root.classList.add('hero-scene-unavailable');
    return;
  }

  THREE = await import(THREE_MODULE);
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
  const pivot = new THREE.Group();
  const sculpture = new THREE.Group();
  const parts = [];
  const geometries = new Map();
  const materials = new Set();

  let renderer;
  let environmentTarget;
  let revealObserver;
  let resizeObserver;
  let intersectionObserver;
  let assemblyStart = 0;
  let assembled = false;
  let reducedMotion = motionQuery.matches;
  let running = false;
  let frameId = 0;
  let lastFrame = 0;
  let inView = true;
  let pageVisible = !document.hidden;
  let baseScale = 1;
  let idleAngle = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let scrollProgress = 0;
  let targetScroll = 0;
  let compositionOffsetY = 0;
  let orbital;
  let orbitReveal = 0;

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
  } catch (error) {
    root.classList.add('hero-scene-unavailable');
    return;
  }

  scene.add(pivot);
  pivot.add(sculpture);
  sculpture.position.y = -1.55;

  const palette = createMaterials(THREE, materials);
  environmentTarget = createStudioEnvironment(THREE, renderer, scene);
  addLighting(THREE, scene);

  const orbitalPalette = createOrbitalMaterials(THREE, materials);
  const smallViewport = window.matchMedia('(max-width: 47.99rem)').matches;
  orbital = createOrbitalSystem(THREE, orbitalPalette, geometries, smallViewport);
  pivot.add(orbital.group);

  const foundation = createFoundation(THREE, palette, geometries, materials);
  const frame = createFrame(THREE, palette, geometries, materials);
  const panels = createPanels(THREE, palette, geometries, materials);
  const plates = createStructuralPlates(THREE, palette, geometries, materials);
  const core = createCore(THREE, palette, geometries, materials);
  const cap = createCap(THREE, palette, geometries, materials);

  sculpture.add(foundation, frame, plates, core, cap);
  panels.forEach(function (panel) {
    sculpture.add(panel);
  });

  registerPart(foundation, THREE, parts, {
    offset: { x: 0, y: -1.15, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    delay: 0,
    duration: 1650
  });

  registerPart(frame, THREE, parts, {
    offset: { x: 0, y: 1.25, z: 0 },
    rotation: { x: 0, y: 0.14, z: 0 },
    delay: 150,
    duration: 1950
  });

  panels.forEach(function (panel, index) {
    const angle = Number(panel.userData.angle) || 0;
    const direction = index % 2 === 0 ? 1 : -1;

    registerPart(panel, THREE, parts, {
      offset: {
        x: Math.sin(angle) * 1.35,
        y: direction * 0.22,
        z: Math.cos(angle) * 1.35
      },
      rotation: { x: 0, y: direction * 0.26, z: 0 },
      delay: 310 + index * 85,
      duration: 1900
    });
  });

  registerPart(plates, THREE, parts, {
    offset: { x: 0, y: 0.9, z: 0 },
    rotation: { x: 0, y: -0.2, z: 0 },
    delay: 510,
    duration: 1950
  });

  registerPart(core, THREE, parts, {
    offset: { x: 0, y: 1.5, z: 0 },
    rotation: { x: 0, y: 0.32, z: 0 },
    delay: 700,
    duration: 2200
  });

  registerPart(cap, THREE, parts, {
    offset: { x: 0, y: 1.8, z: 0 },
    rotation: { x: 0, y: -0.28, z: 0 },
    delay: 920,
    duration: 2200
  });

  applyAssembly(0);
  resize();

  if (reducedMotion) {
    applyAssembly(ASSEMBLY_DURATION);
    assembled = true;
    renderOnce();
  } else {
    waitForReveal(function () {
      if (!assemblyStart) {
        assemblyStart = performance.now();
      }
      setRunning(!reducedMotion && pageVisible && inView);
    });
  }

  bindEvents();

  function bindEvents() {
    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    if (typeof IntersectionObserver === 'function') {
      intersectionObserver = new IntersectionObserver(function (entries) {
        inView = entries[0] ? entries[0].isIntersecting : true;
        setRunning(!reducedMotion && pageVisible && inView);
      }, { threshold: 0.01 });
      intersectionObserver.observe(container);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', dispose, { once: true });

    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', onMotionChange);
    }
  }

  function waitForReveal(callback) {
    if (
      root.classList.contains('intro-reveal') ||
      root.classList.contains('intro-complete') ||
      !root.classList.contains('intro-pending')
    ) {
      callback();
      return;
    }

    revealObserver = new MutationObserver(function () {
      if (
        root.classList.contains('intro-reveal') ||
        root.classList.contains('intro-complete')
      ) {
        if (revealObserver) {
          revealObserver.disconnect();
          revealObserver = null;
        }
        callback();
      }
    });

    revealObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  function onPointerMove(event) {
    if (reducedMotion) return;

    const bounds = container.getBoundingClientRect();

    if (!bounds.width || !bounds.height) return;

    targetPointerX = clamp(((event.clientX - bounds.left) / bounds.width - 0.5) * 2, -1, 1);
    targetPointerY = clamp(((event.clientY - bounds.top) / bounds.height - 0.5) * 2, -1, 1);
  }

  function onScroll() {
    if (reducedMotion) return;
    targetScroll = clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1);
  }

  function onVisibilityChange() {
    pageVisible = !document.hidden;
    setRunning(!reducedMotion && pageVisible && inView);
  }

  function onMotionChange(event) {
    reducedMotion = event.matches;

    if (reducedMotion) {
      applyAssembly(ASSEMBLY_DURATION);
      assembled = true;
      targetPointerX = 0;
      targetPointerY = 0;
      targetScroll = 0;
      setRunning(false);
      renderOnce();
      return;
    }

    if (!assemblyStart && !assembled) {
      assemblyStart = performance.now();
    }

    setRunning(!reducedMotion && pageVisible && inView);
  }

  function resize() {
    const bounds = container.getBoundingClientRect();
    const width = Math.max(1, Math.floor(bounds.width));
    const height = Math.max(1, Math.floor(bounds.height));
    const small = window.matchMedia('(max-width: 47.99rem)').matches;
    const desktopWide = window.matchMedia('(min-width: 64rem)').matches;
    const pixelRatioCap = small ? 1.5 : 2;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
    renderer.setSize(width, height, false);

    camera.aspect = width / height;

    // Frame the expanded orbital system without clipping; offset on desktop so the
    // sculpture sits in the right visual field behind the hero content.
    const fov = small ? 36 : desktopWide ? 30 : 32;
    camera.fov = fov;

    const outerRx = 9.5;
    const outerRy = 11.3;
    const orbitalScale = small ? 0.42 : desktopWide ? 0.58 : 0.52;
    const sculptScale = small ? 0.78 : desktopWide ? 0.87 : 0.84;

    const vFov = THREE.MathUtils.degToRad(fov);
    const halfH = Math.tan(vFov / 2);
    const orbitRadiusX = outerRx * orbitalScale * sculptScale;

    // Desktop target: ~70-71% across the viewport. Shift the wrapper group rather
    // than changing geometry, so the sculpture and every orbit move together.
    const targetNdcX = desktopWide ? 0.51 : 0;
    const framedOffset = targetNdcX
      ? (targetNdcX / (1 - targetNdcX)) * orbitRadiusX
      : small ? 0 : 0.35;
    const xOffset = desktopWide ? framedOffset : small ? 0 : 0.35;
    const mobileLookY = 0;
    const yOffset = small ? 0 : 0.1;
    const orbitRadiusY = outerRy * orbitalScale * sculptScale;
    const fitH = small
      ? (orbitRadiusY / 0.53) / halfH
      : (orbitRadiusY + yOffset) / halfH;
    const fitW = (orbitRadiusX + xOffset) / (halfH * camera.aspect);
    const distance = Math.max(fitH, fitW) * (small ? 1 : 1.06);

    if (desktopWide) {
      camera.position.set(distance * 0.48, distance * 0.2, distance * 0.84);
      camera.lookAt(0, 0.0, 0);
    } else if (small) {
      camera.position.set(distance * 0.44, distance * 0.14, distance * 0.88);
      camera.lookAt(0, mobileLookY, 0);
    } else {
      camera.position.set(distance * 0.48, distance * 0.2, distance * 0.84);
      camera.lookAt(-0.25, 0.15, 0);
    }
    camera.updateProjectionMatrix();

    pivot.position.x = desktopWide ? targetNdcX * halfH * camera.aspect * distance : 0;

    // Mobile only: push the unified composition down by 20% of the visual height.
    // Negative NDC is downward; no size or scale is changed.
    const mobileDropNdc = small ? -0.45 : 0;
    compositionOffsetY = mobileDropNdc * halfH * distance;
    pivot.position.y = compositionOffsetY;

    // Slightly reduced sculpture scale (approx -12/15%) for more orbital breathing room.
    baseScale = sculptScale;
    pivot.scale.setScalar(baseScale);

    orbital.setBaseScale(orbitalScale);
    orbital.setReveal(orbitReveal);

    if (!running) {
      renderOnce();
    }
  }

  function setRunning(shouldRun) {
    if (shouldRun && !running) {
      running = true;
      lastFrame = 0;
      frameId = window.requestAnimationFrame(update);
      return;
    }

    if (!shouldRun && running) {
      running = false;
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    }
  }

  function update(now) {
    if (!running) return;

    const delta = lastFrame ? Math.min(50, now - lastFrame) : 16;
    lastFrame = now;

    if (assemblyStart) {
      applyAssembly(now - assemblyStart);
    }

    pointerX += (targetPointerX - pointerX) * 0.055;
    pointerY += (targetPointerY - pointerY) * 0.055;
    scrollProgress += (targetScroll - scrollProgress) * 0.055;
    idleAngle += delta * 0.000075;

    orbital.update(now, delta, pointerX, pointerY);

    if (assembled) {
      pivot.rotation.y = idleAngle + pointerX * 0.12 + scrollProgress * 0.26;
      pivot.rotation.x = -pointerY * 0.05 + scrollProgress * 0.035;
      pivot.position.y = compositionOffsetY - scrollProgress * 0.42 + Math.sin(now * 0.00042) * 0.045;
      pivot.scale.setScalar(baseScale * (1 - scrollProgress * 0.08));
    } else {
      pivot.rotation.y = pointerX * 0.04;
      pivot.rotation.x = -pointerY * 0.02;
      pivot.position.y = compositionOffsetY;
      pivot.scale.setScalar(baseScale);
    }

    renderer.render(scene, camera);
    frameId = window.requestAnimationFrame(update);
  }

  function applyAssembly(elapsed) {
    const time = Math.max(0, elapsed);

    orbitReveal = clamp((time - 1750) / 1350, 0, 1);
    orbital.setReveal(orbitReveal);

    parts.forEach(function (part) {
      const t = clamp((time - part.delay) / part.duration, 0, 1);
      const eased = easeInOutCubic(t);

      part.object.position.copy(part.fromPosition).lerp(part.toPosition, eased);
      part.object.rotation.set(
        lerp(part.fromRotation.x, part.toRotation.x, eased),
        lerp(part.fromRotation.y, part.toRotation.y, eased),
        lerp(part.fromRotation.z, part.toRotation.z, eased)
      );
    });

    if (time >= ASSEMBLY_DURATION) {
      assembled = true;
    }
  }

  function renderOnce() {
    if (renderer) {
      renderer.render(scene, camera);
    }
  }

  function dispose() {
    setRunning(false);

    if (revealObserver) revealObserver.disconnect();
    if (resizeObserver) resizeObserver.disconnect();
    if (intersectionObserver) intersectionObserver.disconnect();

    if (!resizeObserver) window.removeEventListener('resize', resize);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('visibilitychange', onVisibilityChange);

    if (typeof motionQuery.removeEventListener === 'function') {
      motionQuery.removeEventListener('change', onMotionChange);
    }

    geometries.forEach(function (geometry) {
      geometry.dispose();
    });

    materials.forEach(function (material) {
      material.dispose();
    });

    if (environmentTarget) {
      environmentTarget.dispose();
    }

    if (renderer) {
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    }

    root.classList.remove('hero-scene-unavailable');
  }
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');

    if (!context) return false;

    const lose = context.getExtension('WEBGL_lose_context');

    if (lose) {
      lose.loseContext();
    }

    return true;
  } catch (error) {
    return false;
  }
}

function registerPart(object, THREE, parts, options) {
  const finalPosition = object.position.clone();
  const finalRotation = new THREE.Euler(
    object.rotation.x,
    object.rotation.y,
    object.rotation.z,
    object.rotation.order
  );

  const offset = options.offset || {};
  const rotation = options.rotation || {};

  parts.push({
    object: object,
    fromPosition: finalPosition.clone().add(new THREE.Vector3(offset.x || 0, offset.y || 0, offset.z || 0)),
    toPosition: finalPosition.clone(),
    fromRotation: new THREE.Euler(
      finalRotation.x + (rotation.x || 0),
      finalRotation.y + (rotation.y || 0),
      finalRotation.z + (rotation.z || 0),
      finalRotation.order
    ),
    toRotation: finalRotation,
    delay: options.delay || 0,
    duration: options.duration || 1600
  });
}

function createMaterials(THREE, materials) {
  function material(options) {
    const value = new THREE.MeshStandardMaterial(options);
    materials.add(value);
    return value;
  }

  function doubleSided(options) {
    const value = material(options);
    value.side = THREE.DoubleSide;
    return value;
  }

  function backSided(options) {
    const value = material(options);
    value.side = THREE.BackSide;
    return value;
  }

  return {
    titanium: material({ color: 0x9ba1ac, metalness: 0.88, roughness: 0.31 }),
    brushed: material({ color: 0xb9bec8, metalness: 0.9, roughness: 0.26 }),
    satin: material({ color: 0x8d939e, metalness: 0.82, roughness: 0.38 }),
    graphite: material({ color: 0x22252b, metalness: 0.58, roughness: 0.52 }),
    darkChrome: material({ color: 0x343842, metalness: 0.94, roughness: 0.24 }),
    indigo: material({
      color: 0x45539c,
      metalness: 0.62,
      roughness: 0.36,
      emissive: 0x121733,
      emissiveIntensity: 0.3
    }),
    panelInner: backSided({ color: 0x6f7580, metalness: 0.86, roughness: 0.35 }),
    panelEdge: doubleSided({ color: 0x989ea9, metalness: 0.88, roughness: 0.29 })
  };
}

function createOrbitalMaterials(THREE, materials) {
  function material(options) {
    const value = new THREE.MeshStandardMaterial(options);
    materials.add(value);
    return value;
  }

  return {
    silverRing: material({
      color: 0xd7dce5,
      metalness: 0.92,
      roughness: 0.2,
      emissive: 0x1a1f2b,
      emissiveIntensity: 0.18
    }),
    titaniumRing: material({
      color: 0xb8c0cc,
      metalness: 0.9,
      roughness: 0.24,
      emissive: 0x141924,
      emissiveIntensity: 0.14
    }),
    chromeRing: material({
      color: 0x8f97a6,
      metalness: 0.94,
      roughness: 0.22,
      emissive: 0x101521,
      emissiveIntensity: 0.12
    }),
    indigoRing: material({
      color: 0x7a8bd6,
      metalness: 0.78,
      roughness: 0.26,
      emissive: 0x1a2458,
      emissiveIntensity: 0.34
    }),
    silverAtom: material({
      color: 0xdde2ea,
      metalness: 0.94,
      roughness: 0.2,
      emissive: 0x141922,
      emissiveIntensity: 0.12
    }),
    graphiteAtom: material({
      color: 0x6d7482,
      metalness: 0.82,
      roughness: 0.34,
      emissive: 0x0d1018,
      emissiveIntensity: 0.08
    }),
    indigoAtom: material({
      color: 0x7083da,
      metalness: 0.8,
      roughness: 0.24,
      emissive: 0x1b2762,
      emissiveIntensity: 0.42
    })
  };
}

function createOrbitalSystem(THREE, palette, geometries, small) {
  const TAU = Math.PI * 2;
  const group = new THREE.Group();
  const floating = new THREE.Group();
  const rings = [];
  const atoms = [];
  const floaters = [];
  const brightness = [];

  let scaleBase = 1;
  let reveal = 0;

  group.visible = false;
  group.add(floating);

  // Expanded orbital radii (~1.6x current) for a large, clearly separated system.
  const configs = [
    {
      rx: 6.95,
      ry: 9.1,
      warp: 0.12,
      tube: small ? 0.022 : 0.026,
      tilt: { x: 0.42, y: -0.58, z: 0.16 },
      spin: 0.000014,
      orbit: { x: 0.00016, y: 0.00028, z: 0.0001 },
      parallax: 0.55,
      material: palette.silverRing,
      highlightMaterial: palette.indigoRing,
      arcs: small ? 3 : 4,
      gap: 0.12,
      highlightIndex: 1,
      angles: [0.35, 2.2, 4.1, 5.4],
      speeds: [0.000052, -0.00004, 0.000031, -0.000023],
      sizes: [0.095, 0.078, 0.068, 0.06]
    },
    {
      rx: 8.1,
      ry: 10.0,
      warp: -0.15,
      tube: small ? 0.019 : 0.022,
      tilt: { x: -0.78, y: 0.62, z: -0.26 },
      spin: -0.00001,
      orbit: { x: -0.00012, y: 0.0002, z: -0.00015 },
      parallax: 0.8,
      material: palette.titaniumRing,
      highlightMaterial: palette.indigoRing,
      arcs: small ? 3 : 4,
      gap: 0.1,
      highlightIndex: 2,
      angles: [0.9, 2.9, 4.8, 0.2],
      speeds: [-0.000044, 0.000034, -0.000027, 0.000021],
      sizes: [0.085, 0.07, 0.06, 0.054]
    },
    {
      rx: 9.5,
      ry: 11.3,
      warp: 0.13,
      tube: small ? 0.016 : 0.019,
      tilt: { x: 1.02, y: -0.28, z: 0.38 },
      spin: 0.000007,
      orbit: { x: 0.00013, y: -0.00024, z: 0.00009 },
      parallax: 1,
      material: palette.chromeRing,
      highlightMaterial: palette.indigoRing,
      arcs: small ? 4 : 5,
      gap: 0.085,
      highlightIndex: 3,
      angles: [1.4, 3.1, 4.9, 6.0],
      speeds: [0.000036, -0.00003, 0.000023, -0.000019],
      sizes: [0.078, 0.066, 0.056, 0.05]
    }
  ];

  const atomGeometry = new THREE.SphereGeometry(1, small ? 10 : 14, small ? 8 : 10);
  geometries.set(atomGeometry.uuid, atomGeometry);

  configs.forEach(function (config, ringIndex) {
    const tilt = new THREE.Group();
    const spin = new THREE.Group();

    tilt.rotation.set(config.tilt.x, config.tilt.y, config.tilt.z);
    tilt.add(spin);
    group.add(tilt);

    const step = TAU / config.arcs;
    const sweep = step - config.gap;

    for (let i = 0; i < config.arcs; i++) {
      const curve = createEllipseArcCurve(config, i * step + config.gap * 0.5, sweep);
      curve.arcLengthDivisions = small ? 56 : 112;

      const geometry = new THREE.TubeGeometry(
        curve,
        small ? 40 : 64,
        config.tube,
        small ? 5 : 6,
        false
      );
      geometries.set(geometry.uuid, geometry);

      const arcMaterial = i === config.highlightIndex ? config.highlightMaterial : config.material;
      const arc = new THREE.Mesh(geometry, arcMaterial);
      arc.castShadow = false;
      arc.receiveShadow = false;
      spin.add(arc);
    }

    const atomCount = small ? Math.min(2, config.angles.length) : config.angles.length;

    for (let i = 0; i < atomCount; i++) {
      const atomMaterial = i === 2
        ? palette.indigoAtom
        : i === 1
          ? palette.graphiteAtom
          : palette.silverAtom;

      const atom = new THREE.Mesh(atomGeometry, atomMaterial);
      atom.scale.setScalar(config.sizes[i]);
      atom.castShadow = false;
      atom.receiveShadow = false;

      const state = {
        mesh: atom,
        config: config,
        angle: config.angles[i],
        speed: config.speeds[i]
      };

      setEllipsePosition(atom.position, config, state.angle);
      spin.add(atom);
      atoms.push(state);
    }

    rings.push({
      tilt: tilt,
      spin: spin,
      speed: config.spin,
      orbit: config.orbit,
      orbitPhase: { x: 0, y: 0, z: 0 },
      parallax: config.parallax,
      baseX: config.tilt.x,
      baseY: config.tilt.y,
      baseZ: config.tilt.z,
      ringIndex: ringIndex
    });
  });

  // Ambient metallic nodes placed outside the sculpture volume for depth (not on ring paths).
  const floaterSpecs = small
    ? [
        { x: -7.6, y: 5.6, z: 2.2, size: 0.055, phase: 0.4 },
        { x: 7.2, y: -4.8, z: -2.8, size: 0.048, phase: 2.1 },
        { x: 2.8, y: 7.8, z: 2.4, size: 0.044, phase: 4.3 },
        { x: -5.0, y: -6.8, z: 3.0, size: 0.04, phase: 5.1 }
      ]
    : [
        { x: -7.8, y: 5.8, z: 2.4, size: 0.06, phase: 0.4 },
        { x: 7.4, y: -5.0, z: -3.0, size: 0.052, phase: 2.1 },
        { x: 3.0, y: 8.2, z: 2.8, size: 0.048, phase: 4.3 },
        { x: -4.6, y: -7.6, z: 3.2, size: 0.044, phase: 5.1 },
        { x: 8.4, y: 3.4, z: 1.6, size: 0.042, phase: 3.2 },
        { x: -8.2, y: -2.2, z: -3.2, size: 0.04, phase: 1.2 },
        { x: 1.2, y: -8.8, z: -2.2, size: 0.036, phase: 2.8 },
        { x: -2.0, y: 9.0, z: -1.6, size: 0.036, phase: 0.9 }
      ];

  floaterSpecs.forEach(function (spec, index) {
    const material = index === 2 || index === 5
      ? palette.indigoAtom
      : index % 2 === 1
        ? palette.graphiteAtom
        : palette.silverAtom;

    const floater = new THREE.Mesh(atomGeometry, material);
    floater.scale.setScalar(spec.size);
    floater.position.set(spec.x, spec.y, spec.z);
    floater.userData.baseX = spec.x;
    floater.userData.baseY = spec.y;
    floater.userData.baseZ = spec.z;
    floater.userData.phase = spec.phase;
    floater.userData.speed = 0.00022 + index * 0.000025;
    floater.userData.radiusX = 0.1 + index * 0.008;
    floater.userData.radiusY = 0.14 + (index % 3) * 0.018;

    floating.add(floater);
    floaters.push(floater);
  });

  brightness.push(
    { material: palette.silverAtom, base: 0.12, amount: 0.03, speed: 0.00072, phase: 0.4 },
    { material: palette.graphiteAtom, base: 0.08, amount: 0.02, speed: 0.00051, phase: 2.2 },
    { material: palette.indigoAtom, base: 0.42, amount: 0.08, speed: 0.00039, phase: 4.1 }
  );

  function setBaseScale(value) {
    scaleBase = value;
    setReveal(reveal);
  }

  function setReveal(value) {
    reveal = clamp(value, 0, 1);
    group.visible = reveal > 0.001;
    group.scale.setScalar(scaleBase * lerp(0.92, 1, easeInOutCubic(reveal)));
  }

  function update(now, delta, pointerX, pointerY) {
    group.rotation.y = pointerX * 0.018;
    group.rotation.x = -pointerY * 0.012;
    floating.rotation.y = -pointerX * 0.03;
    floating.rotation.x = pointerY * 0.018;

    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i];

      // Continuous 3D plane rotation (independent per ring) + pointer parallax.
      ring.orbitPhase.x = (ring.orbitPhase.x + delta * ring.orbit.x) % TAU;
      ring.orbitPhase.y = (ring.orbitPhase.y + delta * ring.orbit.y) % TAU;
      ring.orbitPhase.z = (ring.orbitPhase.z + delta * ring.orbit.z) % TAU;

      // Local arc travel along the ring path.
      ring.spin.rotation.z = (ring.spin.rotation.z + delta * ring.speed) % TAU;

      ring.tilt.rotation.x = ring.baseX + ring.orbitPhase.x - pointerY * ring.parallax * 0.018;
      ring.tilt.rotation.y = ring.baseY + ring.orbitPhase.y + pointerX * ring.parallax * 0.026;
      ring.tilt.rotation.z = ring.baseZ + ring.orbitPhase.z + pointerX * ring.parallax * 0.008;
    }

    for (let i = 0; i < atoms.length; i++) {
      const atom = atoms[i];
      atom.angle = (atom.angle + delta * atom.speed) % TAU;
      setEllipsePosition(atom.mesh.position, atom.config, atom.angle);
    }

    for (let i = 0; i < floaters.length; i++) {
      const floater = floaters[i];
      const data = floater.userData;
      const phase = now * data.speed + data.phase;

      floater.position.x = data.baseX + Math.sin(phase) * data.radiusX;
      floater.position.y = data.baseY + Math.cos(phase * 0.8) * data.radiusY;
      floater.position.z = data.baseZ + Math.sin(phase * 0.65) * data.radiusX;
    }

    for (let i = 0; i < brightness.length; i++) {
      const item = brightness[i];
      item.material.emissiveIntensity = item.base + Math.sin(now * item.speed + item.phase) * item.amount;
    }
  }

  return {
    group: group,
    setBaseScale: setBaseScale,
    setReveal: setReveal,
    update: update
  };
}

function createEllipseArcCurve(config, start, sweep) {
  const curve = new THREE.Curve();
  curve.getPoint = function (t, optionalTarget) {
    const target = optionalTarget || new THREE.Vector3();
    return setEllipsePosition(target, config, start + sweep * t);
  };
  return curve;
}

function setEllipsePosition(target, config, angle) {
  return target.set(
    Math.cos(angle) * config.rx,
    Math.sin(angle) * config.ry,
    Math.sin(angle * 2) * (config.warp || 0)
  );
}

function createStudioEnvironment(THREE, renderer, scene) {
  const environment = new THREE.Scene();
  environment.background = new THREE.Color(0x101114);

  const geometry = new THREE.PlaneGeometry(1, 1);

  function panel(color, x, y, z, width, height) {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide })
    );
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, 1);
    mesh.lookAt(0, 0, 0);
    environment.add(mesh);
  }

  panel(0xf4f6ff, 3.6, 5.2, 3.4, 5.5, 2.4);
  panel(0xb9c3dc, -4.8, 2.6, 3.2, 3.8, 2.8);
  panel(0x6c79c8, 0.5, 3.4, -5.2, 4.6, 2.1);
  panel(0x2c3038, 0, -3.4, 0, 6, 4);

  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(environment, 0.04);
  scene.environment = target.texture;
  generator.dispose();

  environment.traverse(function (object) {
    if (object.material) object.material.dispose();
  });
  geometry.dispose();

  return target;
}

function addLighting(THREE, scene) {
  const hemisphere = new THREE.HemisphereLight(0xd6dcf5, 0x15161a, 0.85);
  scene.add(hemisphere);

  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(4.2, 6.8, 5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 20;
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0006;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xa7b5ff, 0.72);
  fill.position.set(-5, 3.2, 4.4);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0x7787d8, 0.58);
  rim.position.set(0.5, 4.4, -5.2);
  scene.add(rim);
}

function createFoundation(THREE, palette, geometries, materials) {
  const group = new THREE.Group();

  addMesh(
    group,
    roundedSlabGeometry(THREE, 2.9, 2.25, 0.24, 0.18, geometries),
    palette.graphite,
    { x: 0, y: 0.12, z: 0 }
  );

  addMesh(
    group,
    roundedSlabGeometry(THREE, 2.56, 1.96, 0.09, 0.14, geometries),
    palette.titanium,
    { x: 0, y: 0.285, z: 0 }
  );

  addMesh(
    group,
    roundedSlabGeometry(THREE, 2.22, 1.68, 0.035, 0.1, geometries),
    palette.darkChrome,
    { x: 0, y: 0.348, z: 0 }
  );

  addSeam(group, THREE, palette.indigo, geometries, 1.82, 0.01, 0.014, 0, 0.368, 1.01);
  addSeam(group, THREE, palette.indigo, geometries, 1.82, 0.01, 0.014, 0, 0.368, -1.01);
  addSeam(group, THREE, palette.indigo, geometries, 0.014, 0.01, 1.3, 1.27, 0.368, 0);
  addSeam(group, THREE, palette.indigo, geometries, 0.014, 0.01, 1.3, -1.27, 0.368, 0);

  return group;
}

function createFrame(THREE, palette, geometries, materials) {
  const group = new THREE.Group();

  const postGeometry = roundedBoxGeometry(THREE, 0.14, 2.5, 0.14, 0.045, geometries);
  const frontRailGeometry = roundedBoxGeometry(THREE, 2.12, 0.13, 0.14, 0.045, geometries);
  const sideRailGeometry = roundedBoxGeometry(THREE, 0.14, 0.13, 1.64, 0.045, geometries);

  for (const x of [-1.06, 1.06]) {
    for (const z of [-0.82, 0.82]) {
      addMesh(group, postGeometry, palette.darkChrome, { x: x, y: 1.58, z: z });
    }
  }

  for (const y of [0.4, 2.76]) {
    for (const z of [-0.82, 0.82]) {
      addMesh(group, frontRailGeometry, palette.titanium, { x: 0, y: y, z: z });
    }

    for (const x of [-1.06, 1.06]) {
      addMesh(group, sideRailGeometry, palette.titanium, { x: x, y: y, z: 0 });
    }
  }

  addSeam(group, THREE, palette.indigo, geometries, 0.014, 2.12, 0.014, -1.06, 1.58, 0.895);
  addSeam(group, THREE, palette.indigo, geometries, 0.014, 2.12, 0.014, 1.06, 1.58, 0.895);
  addSeam(group, THREE, palette.indigo, geometries, 1.82, 0.012, 0.014, 0, 2.76, 0.895);

  return group;
}

function createPanels(THREE, palette, geometries, materials) {
  const angles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];

  return angles.map(function (angle) {
    const group = new THREE.Group();
    group.position.y = 1.62;
    group.rotation.y = angle;
    group.userData.angle = angle;

    const outerRadius = 0.815;
    const innerRadius = 0.745;
    const height = 2.04;
    const arc = 0.74;
    const segments = 20;

    addMesh(
      group,
      cylinderSegmentGeometry(THREE, outerRadius, outerRadius, height, arc, segments, true),
      palette.panelEdge,
      { x: 0, y: 0, z: 0 },
      null,
      geometries
    );

    addMesh(
      group,
      cylinderSegmentGeometry(THREE, innerRadius, innerRadius, height, arc, segments, true),
      palette.panelInner,
      { x: 0, y: 0, z: 0 },
      null,
      geometries
    );

    const ringGeometry = ringSegmentGeometry(THREE, innerRadius, outerRadius, arc, segments);

    addMesh(group, ringGeometry, palette.panelEdge, { x: 0, y: height / 2, z: 0 }, { x: -Math.PI / 2, y: 0, z: 0 }, geometries);
    addMesh(group, ringGeometry, palette.panelEdge, { x: 0, y: -height / 2, z: 0 }, { x: Math.PI / 2, y: 0, z: 0 }, geometries);

    const edgeGeometry = boxGeometry(THREE, outerRadius - innerRadius, height, 0.026, geometries);
    const midRadius = (outerRadius + innerRadius) / 2;

    for (const edgeAngle of [-arc / 2, arc / 2]) {
      addMesh(
        group,
        edgeGeometry,
        palette.panelEdge,
        {
          x: Math.sin(edgeAngle) * midRadius,
          y: 0,
          z: Math.cos(edgeAngle) * midRadius
        },
        { x: 0, y: edgeAngle - Math.PI / 2, z: 0 }
      );
    }

    addSeam(
      group,
      THREE,
      palette.indigo,
      geometries,
      0.012,
      height * 0.78,
      0.012,
      0,
      0,
      outerRadius + 0.008
    );

    return group;
  });
}

function createStructuralPlates(THREE, palette, geometries, materials) {
  const group = new THREE.Group();
  const plateGeometry = roundedBoxGeometry(THREE, 0.64, 0.085, 0.16, 0.035, geometries);
  const angles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];

  for (const y of [1.02, 2.24]) {
    for (const angle of angles) {
      addMesh(
        group,
        plateGeometry,
        palette.satin,
        {
          x: Math.sin(angle) * 0.67,
          y: y,
          z: Math.cos(angle) * 0.67
        },
        { x: 0, y: angle - Math.PI / 2, z: 0 }
      );
    }
  }

  addMesh(
    group,
    roundedSlabGeometry(THREE, 0.96, 0.96, 0.075, 0.12, geometries),
    palette.darkChrome,
    { x: 0, y: 1.02, z: 0 }
  );

  return group;
}

function createCore(THREE, palette, geometries, materials) {
  const group = new THREE.Group();
  group.position.y = 1.62;

  addMesh(
    group,
    roundedBoxGeometry(THREE, 0.66, 2.18, 0.66, 0.12, geometries),
    palette.graphite,
    { x: 0, y: 0, z: 0 }
  );

  addMesh(
    group,
    roundedBoxGeometry(THREE, 0.48, 1.92, 0.48, 0.08, geometries),
    palette.darkChrome,
    { x: 0, y: 0, z: 0 }
  );

  addSeam(group, THREE, palette.indigo, geometries, 0.012, 1.78, 0.012, -0.21, 0, 0.344);
  addSeam(group, THREE, palette.indigo, geometries, 0.012, 1.78, 0.012, 0.21, 0, 0.344);

  return group;
}

function createCap(THREE, palette, geometries, materials) {
  const group = new THREE.Group();

  addMesh(
    group,
    roundedSlabGeometry(THREE, 1.52, 1.22, 0.1, 0.1, geometries),
    palette.graphite,
    { x: 0, y: 2.83, z: 0 }
  );

  addMesh(
    group,
    roundedSlabGeometry(THREE, 1.44, 1.14, 0.16, 0.12, geometries),
    palette.titanium,
    { x: 0, y: 2.955, z: 0 }
  );

  addMesh(
    group,
    roundedSlabGeometry(THREE, 1.06, 0.82, 0.08, 0.1, geometries),
    palette.brushed,
    { x: 0, y: 3.075, z: 0 }
  );

  addSeam(group, THREE, palette.indigo, geometries, 1.12, 0.01, 0.014, 0, 3.12, 0.4);
  addSeam(group, THREE, palette.indigo, geometries, 1.12, 0.01, 0.014, 0, 3.12, -0.4);

  return group;
}

function addMesh(parent, geometry, material, position, rotation, cache) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position.x, position.y, position.z);

  if (rotation) {
    mesh.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
  }

  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  if (cache && !cache.has(geometry.uuid)) {
    cache.set(geometry.uuid, geometry);
  }

  return mesh;
}

function addSeam(parent, THREE, material, cache, width, height, depth, x, y, z) {
  return addMesh(parent, boxGeometry(THREE, width, height, depth, cache), material, { x: x, y: y, z: z });
}

function boxGeometry(THREE, width, height, depth, cache) {
  const key = 'box:' + [width, height, depth].map(function (value) {
    return value.toFixed(4);
  }).join(':');

  if (cache.has(key)) {
    return cache.get(key);
  }

  const geometry = new THREE.BoxGeometry(width, height, depth);
  cache.set(key, geometry);
  return geometry;
}

function roundedBoxGeometry(THREE, width, height, depth, radius, cache) {
  const bevel = Math.min(0.025, depth * 0.3, width * 0.16, height * 0.16);
  const key = 'rounded:' + [width, height, depth, radius, bevel].map(function (value) {
    return value.toFixed(4);
  }).join(':');

  if (cache.has(key)) {
    return cache.get(key);
  }

  const shapeWidth = Math.max(0.01, width - bevel * 2);
  const shapeHeight = Math.max(0.01, height - bevel * 2);
  const shapeDepth = Math.max(0.01, depth - bevel * 2);
  const shape = roundedRectShape(THREE, shapeWidth, shapeHeight, Math.max(0.005, radius - bevel));

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: shapeDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
    steps: 1
  });

  geometry.translate(0, 0, -shapeDepth / 2);
  cache.set(key, geometry);
  return geometry;
}

function roundedSlabGeometry(THREE, width, depth, thickness, radius, cache) {
  const key = 'slab:' + [width, depth, thickness, radius].map(function (value) {
    return value.toFixed(4);
  }).join(':');

  if (cache.has(key)) {
    return cache.get(key);
  }

  const box = roundedBoxGeometry(THREE, width, depth, thickness, radius, cache);
  const geometry = box.clone();
  geometry.rotateX(-Math.PI / 2);
  cache.set(geometry.uuid, geometry);
  return geometry;
}

function roundedRectShape(THREE, width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  return shape;
}

function cylinderSegmentGeometry(THREE, radiusTop, radiusBottom, height, arc, segments, openEnded) {
  return new THREE.CylinderGeometry(
    radiusTop,
    radiusBottom,
    height,
    segments,
    1,
    openEnded,
    -arc / 2,
    arc
  );
}

function ringSegmentGeometry(THREE, innerRadius, outerRadius, arc, segments) {
  return new THREE.RingGeometry(innerRadius, outerRadius, segments, 1, -arc / 2, arc);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function lerp(from, to, amount) {
  return from + (to - from) * amount;
}

function easeInOutCubic(value) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}
