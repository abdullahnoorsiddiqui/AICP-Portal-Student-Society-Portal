/* ==========================================================================
   The Network — Global Three.js Background Scene
   ========================================================================== */
import * as THREE from 'three';
import { SCENE_PRESETS } from './scene-pages.js';

export function initScene({ page, lowPower, coarse }) {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return null;

    const preset = SCENE_PRESETS[page] || SCENE_PRESETS.default;
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: !lowPower,
            alpha: false,
            powerPreference: 'high-performance'
        });
    } catch (e) {
        return null;
    }

    document.documentElement.classList.add('webgl-ready');

    let pixelRatio = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.75);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.setClearColor(preset.bgColor, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(preset.fogColor, 22, 68);

    const camera = new THREE.PerspectiveCamera(
        50,
        window.innerWidth / window.innerHeight,
        0.1,
        120
    );
    camera.position.set(...preset.camStart);

    // Node count scaled for device power
    const count = lowPower ? Math.max(40, Math.floor(preset.nodeCount * 0.5)) : preset.nodeCount;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const hotFlags = new Float32Array(count);

    // Deterministic-ish organic distribution based on preset.mode
    for (let i = 0; i < count; i++) {
        let x, y, z;
        if (preset.mode === 'clusters') {
            const cluster = i % 5;
            const cx = (cluster - 2) * 8.5;
            const cy = ((cluster % 2) * 2 - 1) * 4.0;
            const cz = (cluster % 3 - 1) * 5.0;
            x = cx + (Math.random() - 0.5) * 9;
            y = cy + (Math.random() - 0.5) * 8;
            z = cz + (Math.random() - 0.5) * 9;
        } else if (preset.mode === 'ring') {
            const angle = (i / count) * Math.PI * 2;
            const r = 12 + (Math.random() - 0.5) * 9;
            x = Math.cos(angle) * r;
            y = (Math.random() - 0.5) * 14;
            z = Math.sin(angle) * r - 4;
        } else if (preset.mode === 'podium') {
            x = (Math.random() - 0.5) * 32;
            y = (Math.random() - 0.5) * 22;
            z = (Math.random() - 0.5) * 20;
        } else {
            x = (Math.random() - 0.5) * 44;
            y = (Math.random() - 0.5) * 28;
            z = (Math.random() - 0.5) * 28;
        }
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
        phases[i] = Math.random() * Math.PI * 2;
        hotFlags[i] = i % 19 === 0 ? 1.0 : 0.0;
    }

    // Build nearest-neighbor links once (2 neighbors per node)
    const linkPositions = [];
    const linkPhases = [];
    const adj = Array.from({ length: count }, () => []);

    for (let i = 0; i < count; i++) {
        const ax = positions[i * 3];
        const ay = positions[i * 3 + 1];
        const az = positions[i * 3 + 2];
        const dists = [];
        for (let j = 0; j < count; j++) {
            if (i === j) continue;
            const dx = positions[j * 3] - ax;
            const dy = positions[j * 3 + 1] - ay;
            const dz = positions[j * 3 + 2] - az;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < 140) {
                dists.push({ j, d2 });
            }
        }
        dists.sort((a, b) => a.d2 - b.d2);
        const take = Math.min(2, dists.length);
        for (let k = 0; k < take; k++) {
            const j = dists[k].j;
            if (i < j) {
                linkPositions.push(
                    ax, ay, az,
                    positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2]
                );
                linkPhases.push(phases[i], phases[j]);
                adj[i].push(j);
                adj[j].push(i);
            }
        }
    }

    const driftAmp = preset.mode === 'static' ? 0.05 : 0.45;
    const sharedUniforms = {
        uTime: { value: 0 },
        uDrift: { value: driftAmp },
        uGather: { value: 0 },
        uNodeColor: { value: new THREE.Color(preset.nodeColor) },
        uHotColor: { value: new THREE.Color(preset.hotColor) },
        uLinkColor: { value: new THREE.Color(preset.linkColor) },
        uOpacity: { value: preset.opacity },
        uLinkOpacity: { value: preset.linkOpacity },
        uPixelRatio: { value: pixelRatio }
    };

    // Nodes Geometry & Shader
    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    nodeGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    nodeGeo.setAttribute('aHot', new THREE.BufferAttribute(hotFlags, 1));

    const nodeMat = new THREE.ShaderMaterial({
        uniforms: sharedUniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `
            attribute float aPhase;
            attribute float aHot;
            uniform float uTime;
            uniform float uDrift;
            uniform float uGather;
            uniform float uPixelRatio;
            varying float vHot;
            void main() {
                vHot = aHot;
                vec3 p = position;
                p.x += sin(uTime * 0.45 + aPhase) * uDrift;
                p.y += cos(uTime * 0.38 + aPhase * 1.3) * uDrift;
                p.z += sin(uTime * 0.31 + aPhase * 0.7) * (uDrift * 0.6);
                p = mix(p, p * 0.68, uGather);
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                gl_PointSize = (aHot > 0.5 ? 6.5 : 4.2) * uPixelRatio * (26.0 / max(-mv.z, 1.0));
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform vec3 uNodeColor;
            uniform vec3 uHotColor;
            uniform float uOpacity;
            varying float vHot;
            void main() {
                vec2 c = gl_PointCoord - vec2(0.5);
                float d = dot(c, c);
                if (d > 0.25) discard;
                float alpha = smoothstep(0.25, 0.08, d) * uOpacity;
                vec3 col = mix(uNodeColor, uHotColor, vHot);
                gl_FragColor = vec4(col, alpha);
            }
        `
    });

    const points = new THREE.Points(nodeGeo, nodeMat);
    scene.add(points);

    // Links Geometry & Shader (same vertex drift!)
    const linkGeo = new THREE.BufferGeometry();
    linkGeo.setAttribute('position', new THREE.Float32BufferAttribute(linkPositions, 3));
    linkGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(linkPhases, 1));

    const linkMat = new THREE.ShaderMaterial({
        uniforms: sharedUniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `
            attribute float aPhase;
            uniform float uTime;
            uniform float uDrift;
            uniform float uGather;
            varying float vDepth;
            void main() {
                vec3 p = position;
                p.x += sin(uTime * 0.45 + aPhase) * uDrift;
                p.y += cos(uTime * 0.38 + aPhase * 1.3) * uDrift;
                p.z += sin(uTime * 0.31 + aPhase * 0.7) * (uDrift * 0.6);
                p = mix(p, p * 0.68, uGather);
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                vDepth = clamp((-mv.z - 10.0) / 48.0, 0.0, 1.0);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform vec3 uLinkColor;
            uniform float uLinkOpacity;
            varying float vDepth;
            void main() {
                float alpha = uLinkOpacity * (1.0 - vDepth * 0.75);
                gl_FragColor = vec4(uLinkColor, alpha);
            }
        `
    });

    const lines = new THREE.LineSegments(linkGeo, linkMat);
    scene.add(lines);

    // Travelling pulse node along links
    const pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
    const pulseMat = new THREE.PointsMaterial({
        color: preset.hotColor,
        size: 0.55,
        transparent: true,
        opacity: preset.mode === 'static' ? 0.0 : 0.9,
        sizeAttenuation: true
    });
    const pulsePoint = new THREE.Points(pulseGeo, pulseMat);
    scene.add(pulsePoint);

    let pulseA = 0;
    let pulseB = adj[0] && adj[0].length ? adj[0][0] : 1;
    let pulseT = 0;

    // Camera animation state
    const camBase = { x: preset.camStart[0], y: preset.camStart[1], z: preset.camStart[2] };
    const mouse = { tx: 0, ty: 0, cx: 0, cy: 0 };

    if (preset.pushInOnLoad && window.gsap) {
        gsap.fromTo(
            camBase,
            { z: preset.camStart[2] + 16 },
            { z: preset.camStart[2], duration: 1.8, ease: 'power3.out' }
        );
    }

    if (preset.scrollTravel && window.gsap && window.ScrollTrigger) {
        gsap.to(camBase, {
            x: preset.camEnd[0],
            y: preset.camEnd[1],
            z: preset.camEnd[2],
            ease: 'none',
            scrollTrigger: {
                trigger: document.body,
                start: 'top top',
                end: 'bottom bottom',
                scrub: 1
            }
        });
    }

    // Mouse parallax (disabled on touch)
    const onPointerMove = (e) => {
        if (coarse) return;
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        mouse.tx = nx * (preset.cursorAttract ? 2.2 : 1.5);
        mouse.ty = -ny * (preset.cursorAttract ? 1.6 : 1.1);
    };
    if (!coarse) {
        window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    // Performance monitor & adaptive quality
    let slowFrames = 0;
    let qualityReduced = false;
    let isHidden = document.hidden;

    const onVisibility = () => {
        isHidden = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Debounced resize
    let resizeTimer = null;
    const onResize = () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight, false);
        }, 120);
    };
    window.addEventListener('resize', onResize, { passive: true });

    // WebGL context loss fallback
    const onContextLost = (e) => {
        e.preventDefault();
        canvas.style.display = 'none';
        document.documentElement.classList.remove('webgl-ready');
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    // Render tick via gsap.ticker
    const tick = (time, deltaTime) => {
        if (isHidden) return;

        if (!qualityReduced && deltaTime > 24) {
            slowFrames++;
            if (slowFrames > 120) {
                qualityReduced = true;
                pixelRatio = 1;
                renderer.setPixelRatio(1);
                sharedUniforms.uPixelRatio.value = 1;
                nodeGeo.setDrawRange(0, Math.floor(count * 0.5));
            }
        } else {
            slowFrames = Math.max(0, slowFrames - 1);
        }

        if (preset.mode !== 'static') {
            sharedUniforms.uTime.value = time;

            // Advance travelling pulse
            pulseT += Math.min(deltaTime, 50) * 0.0012;
            if (pulseT >= 1) {
                pulseT = 0;
                pulseA = pulseB;
                const neighbors = adj[pulseA];
                if (neighbors && neighbors.length) {
                    pulseB = neighbors[Math.floor(Math.random() * neighbors.length)];
                } else {
                    pulseB = (pulseA + 1) % count;
                }
            }
            const ax = positions[pulseA * 3];
            const ay = positions[pulseA * 3 + 1];
            const az = positions[pulseA * 3 + 2];
            const bx = positions[pulseB * 3];
            const by = positions[pulseB * 3 + 1];
            const bz = positions[pulseB * 3 + 2];
            const pAttr = pulseGeo.getAttribute('position');
            pAttr.setXYZ(
                0,
                ax + (bx - ax) * pulseT,
                ay + (by - ay) * pulseT,
                az + (bz - az) * pulseT
            );
            pAttr.needsUpdate = true;
        }

        mouse.cx += (mouse.tx - mouse.cx) * 0.05;
        mouse.cy += (mouse.ty - mouse.cy) * 0.05;

        camera.position.set(
            camBase.x + mouse.cx,
            camBase.y + mouse.cy,
            camBase.z
        );
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
    };

    if (window.gsap) {
        gsap.ticker.add(tick);
    }

    // Expose gentle gather control for landing CTA
    window.__AICP_SCENE__ = {
        setGather(val) {
            if (window.gsap) {
                gsap.to(sharedUniforms.uGather, { value: val, duration: 1.1, ease: 'power2.out' });
            }
        }
    };

    // Cleanup on unload
    window.addEventListener('pagehide', () => {
        if (window.gsap) gsap.ticker.remove(tick);
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('resize', onResize);
        if (!coarse) window.removeEventListener('pointermove', onPointerMove);
        nodeGeo.dispose();
        nodeMat.dispose();
        linkGeo.dispose();
        linkMat.dispose();
        pulseGeo.dispose();
        pulseMat.dispose();
        renderer.dispose();
    }, { once: true });

    return window.__AICP_SCENE__;
}
