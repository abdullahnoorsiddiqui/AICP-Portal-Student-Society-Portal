/* ==========================================================================
   Subtle Bright University Campus 2.5D Scene (DUET Campus)
   Realistic Campus Photo Backdrop + 3D "AICP" Letters + Subtle Sunlit Motes
   ========================================================================== */
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { PixelateShader } from './pixel.js';

const FOV = 40;
const CAM_Z = 10;

export function initDiorama({ page, lowPower, coarse, mobile }) {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return null;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: !lowPower,
            alpha: true,
            powerPreference: 'high-performance'
        });
    } catch (e) {
        return null;
    }

    document.documentElement.classList.add('webgl-ready');

    let pixelRatio = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.75);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const isLanding = page === 'landing';
    const scene = new THREE.Scene();

    if (isLanding) {
        renderer.setClearColor(0xF7F6F2, 1);
        scene.fog = new THREE.Fog(0xF7F6F2, 32, 110);
    } else {
        renderer.setClearColor(0xF7F6F2, 0);
    }

    const camera = new THREE.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 0, CAM_Z);

    const progressListeners = new Set();
    const manager = new THREE.LoadingManager();
    let assetsReady = !isLanding;
    manager.onProgress = (_url, loaded, total) => {
        const pct = total > 0 ? loaded / total : 1;
        progressListeners.forEach((fn) => fn(pct, false));
    };
    manager.onLoad = () => {
        assetsReady = true;
        progressListeners.forEach((fn) => fn(1, true));
    };

    const texLoader = new THREE.TextureLoader(manager);
    let campusPlane = null;
    let campusMat = null;
    const letterMeshes = [];

    function fitBackdrop(mesh, z, bleed = 1.12) {
        const dist = Math.max(1, CAM_Z - z);
        const h = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * dist * bleed;
        mesh.scale.set(h * (window.innerWidth / window.innerHeight), h, 1);
        mesh.position.z = z;
    }

    if (isLanding) {
        // Realistic DUET campus photo as subtle, low-opacity bright backdrop
        const campusTex = texLoader.load('/static/duet_campus.jpg');
        campusTex.colorSpace = THREE.SRGBColorSpace;
        campusMat = new THREE.MeshBasicMaterial({
            map: campusTex,
            transparent: true,
            opacity: 0.26,
            depthWrite: false
        });
        campusPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), campusMat);
        campusPlane.renderOrder = 1;
        fitBackdrop(campusPlane, -42, 1.16);
        scene.add(campusPlane);

        if (!mobile) {
            build3DLetters();
        }
    }

    const motes = buildSunlitMotes({
        count: isLanding ? (mobile ? 35 : lowPower ? 55 : 95) : (lowPower ? 20 : 40),
        isLanding
    });

    // Subtle Pixelate transition pass on landing
    let composer = null;
    let pixelPass = null;
    if (isLanding) {
        composer = new EffectComposer(renderer);
        composer.setSize(window.innerWidth, window.innerHeight);
        composer.setPixelRatio(pixelRatio);
        composer.addPass(new RenderPass(scene, camera));

        pixelPass = new ShaderPass(PixelateShader);
        pixelPass.uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
        pixelPass.uniforms.uAmount.value = 0;
        composer.addPass(pixelPass);
    }

    function build3DLetters() {
        const amb = new THREE.AmbientLight(0xFFFFFF, 1.5);
        const sunDir = new THREE.DirectionalLight(0xFFF8E8, 1.25);
        sunDir.position.set(10, 14, 14);
        const goldRim = new THREE.PointLight(0xB99A5B, 1.4, 65);
        goldRim.position.set(12, 8, -18);
        scene.add(amb, sunDir, goldRim);

        const fontLoader = new FontLoader(manager);
        fontLoader.load(
            'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/fonts/helvetiker_bold.typeface.json',
            (font) => {
                const chars = ['A', 'I', 'C', 'P'];
                const xs = [-7.5, -2.5, 2.5, 7.5];
                const mat = new THREE.MeshStandardMaterial({
                    color: 0x14243A,
                    roughness: 0.35,
                    metalness: 0.1,
                    transparent: true,
                    opacity: 0.14
                });

                chars.forEach((ch, idx) => {
                    const geo = new TextGeometry(ch, {
                        font,
                        size: 3.2,
                        height: 0.55,
                        curveSegments: 8,
                        bevelEnabled: true,
                        bevelThickness: 0.06,
                        bevelSize: 0.05,
                        bevelSegments: 2
                    });
                    geo.center();
                    const mesh = new THREE.Mesh(geo, mat.clone());
                    mesh.position.set(xs[idx], -0.4, -22);
                    mesh.renderOrder = 2;
                    mesh.userData = { baseX: xs[idx], baseY: -0.4, baseZ: -22, index: idx };
                    scene.add(mesh);
                    letterMeshes.push(mesh);
                });
            }
        );
    }

    function buildSunlitMotes({ count, isLanding }) {
        const geo = new THREE.PlaneGeometry(0.12, 0.12);
        const colors = isLanding
            ? [new THREE.Color(0xB99A5B), new THREE.Color(0x14243A), new THREE.Color(0xCBD5E1)]
            : [new THREE.Color(0x14243A), new THREE.Color(0xB99A5B), new THREE.Color(0x94A3B8)];

        const offsets = new Float32Array(count * 3);
        const speeds = new Float32Array(count);
        const phases = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            offsets[i * 3] = (Math.random() - 0.5) * 40;
            offsets[i * 3 + 1] = (Math.random() - 0.5) * 24;
            offsets[i * 3 + 2] = -34 + Math.random() * 38;
            speeds[i] = 0.35 + Math.random() * 0.55;
            phases[i] = Math.random() * Math.PI * 2;
        }

        const mat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: isLanding ? 0.32 : 0.18,
            depthWrite: false
        });

        const mesh = new THREE.InstancedMesh(geo, mat, count);
        mesh.renderOrder = 3;
        for (let i = 0; i < count; i++) {
            mesh.setColorAt(i, colors[i % colors.length]);
        }
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        scene.add(mesh);

        const dummy = new THREE.Object3D();
        return { mesh, count, offsets, speeds, phases, dummy, speedMult: 1 };
    }

    // Subtle mouse parallax
    const mouse = { x: 0, y: 0 };
    const qmx = window.gsap ? gsap.quickTo(mouse, 'x', { duration: 0.9, ease: 'power3.out' }) : (v) => { mouse.x = v; };
    const qmy = window.gsap ? gsap.quickTo(mouse, 'y', { duration: 0.9, ease: 'power3.out' }) : (v) => { mouse.y = v; };

    const onPointerMove = (e) => {
        if (coarse) return;
        qmx((e.clientX / window.innerWidth) * 2 - 1);
        qmy(-((e.clientY / window.innerHeight) * 2 - 1));
    };
    if (!coarse) window.addEventListener('pointermove', onPointerMove, { passive: true });

    const camState = { z: CAM_Z, x: 0, y: 0, roll: 0, fov: FOV, afterglow: 0, archScatter: 0 };

    let hidden = document.hidden;
    let slowFrames = 0;
    let degraded = false;
    document.addEventListener('visibilitychange', () => { hidden = document.hidden; });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight, false);
            if (composer) composer.setSize(window.innerWidth, window.innerHeight);
            if (pixelPass) pixelPass.uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
            if (campusPlane) fitBackdrop(campusPlane, -42, 1.16);
        }, 120);
    }, { passive: true });

    canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        canvas.style.display = 'none';
        document.documentElement.classList.remove('webgl-ready');
    });

    const tick = (time, dt) => {
        if (hidden) return;

        if (!degraded && dt > 24) {
            slowFrames++;
            if (slowFrames > 120) {
                degraded = true;
                pixelRatio = 1;
                renderer.setPixelRatio(1);
                if (composer) composer.setPixelRatio(1);
                motes.mesh.count = Math.max(25, Math.floor(motes.count * 0.5));
            }
        } else {
            slowFrames = Math.max(0, slowFrames - 1);
        }

        const mx = coarse ? Math.sin(time * 0.3) * 0.25 : mouse.x;
        const my = coarse ? Math.cos(time * 0.25) * 0.15 : mouse.y;

        camera.position.set(camState.x, camState.y, camState.z);
        camera.rotation.set(my * 0.015, -mx * 0.025, camState.roll * 0.4);
        if (Math.abs(camera.fov - camState.fov) > 0.05) {
            camera.fov = camState.fov;
            camera.updateProjectionMatrix();
        }

        if (campusPlane && campusMat) {
            campusPlane.position.x = mx * 0.6;
            campusPlane.position.y = my * 0.35;
            const dist = camera.position.z - (-42);
            const fade = Math.max(0.14, Math.min(0.28, dist / 180));
            campusMat.opacity = fade;
        }

        letterMeshes.forEach((m) => {
            const { baseX, baseZ, index } = m.userData;
            const dist = camera.position.z - baseZ;
            const fade = Math.max(0, Math.min(1, dist / 6));
            m.material.opacity = 0.13 * fade;
            m.position.x = baseX + mx * 0.45;
            m.position.z = baseZ + Math.sin(index + time * 0.45) * 0.15;
            m.rotation.y += (mx * 0.16 - m.rotation.y) * 0.05;
        });

        const pMult = motes.speedMult;
        for (let i = 0; i < motes.mesh.count; i++) {
            const sp = motes.speeds[i] * pMult;
            motes.offsets[i * 3 + 1] -= sp * 0.014;
            if (motes.offsets[i * 3 + 1] < -13) motes.offsets[i * 3 + 1] = 13;
            const x = motes.offsets[i * 3] + Math.sin(time * 0.7 + motes.phases[i]) * 0.6;
            const y = motes.offsets[i * 3 + 1];
            const z = motes.offsets[i * 3 + 2];
            motes.dummy.position.set(x, y, z);
            motes.dummy.rotation.set(time * sp + i, time * 0.5 + i, time * 0.3);
            motes.dummy.updateMatrix();
            motes.mesh.setMatrixAt(i, motes.dummy.matrix);
        }
        motes.mesh.instanceMatrix.needsUpdate = true;
        motes.speedMult += (1 - motes.speedMult) * 0.05;

        if (composer) {
            composer.render();
        } else {
            renderer.render(scene, camera);
        }
    };

    if (window.gsap) gsap.ticker.add(tick);

    return {
        camState,
        letterMeshes,
        setPixelate(val) {
            if (pixelPass) pixelPass.uniforms.uAmount.value = val;
        },
        pulsePixelate(dur = 0.65) {
            if (!pixelPass || !window.gsap) return;
            gsap.killTweensOf(pixelPass.uniforms.uAmount);
            gsap.fromTo(
                pixelPass.uniforms.uAmount,
                { value: 0 },
                { value: 0.45, duration: dur * 0.5, yoyo: true, repeat: 1, ease: 'sine.inOut' }
            );
        },
        boostPetals(mult) {
            motes.speedMult = Math.min(2.5, Math.max(1, mult));
        },
        playLetterIntro() {
            if (!letterMeshes.length || !window.gsap) return;
            gsap.from(letterMeshes.map((m) => m.position), {
                y: -3.5,
                duration: 1.2,
                stagger: 0.1,
                ease: 'power3.out'
            });
        },
        onAssetProgress(fn) {
            progressListeners.add(fn);
            if (assetsReady) fn(1, true);
        }
    };
}
