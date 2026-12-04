/* ==========================================================================
   Hover 3D Icons + Subtle Magnetic Buttons & Card Tilt
   Single shared WebGLRenderer overlay for all [data-icon3d] targets
   ========================================================================== */
import * as THREE from 'three';

const NAVY = 0x14243A;
const GOLD = 0xB99A5B;
const LIGHT = 0xFFFFFF;

export function initIcons() {
    initMagneticButtons();
    initCardTilt();

    const canvas = document.getElementById('icon3d-canvas');
    if (!canvas) return;

    const targets = document.querySelectorAll('[data-icon3d]');
    if (!targets.length) return;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true
        });
    } catch (e) {
        return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 20);
    camera.position.set(0, 0.25, 4.2);
    camera.lookAt(0, 0, 0);

    const cache = new Map();
    let activeTarget = null;
    let activeEntry = null;
    let activeTl = null;
    let pointerTilt = { x: 0, y: 0 };

    function makeBaseScene() {
        const scene = new THREE.Scene();
        const amb = new THREE.AmbientLight(0xffffff, 0.9);
        const dir = new THREE.DirectionalLight(0xffffff, 1.35);
        dir.position.set(3, 5, 4);
        scene.add(amb, dir);
        return scene;
    }

    function buildIconScene(type) {
        if (cache.has(type)) return cache.get(type);

        const scene = makeBaseScene();
        const root = new THREE.Group();
        scene.add(root);

        const navyMat = new THREE.MeshStandardMaterial({
            color: NAVY,
            roughness: 0.45,
            metalness: 0.2,
            flatShading: true
        });
        const goldMat = new THREE.MeshStandardMaterial({
            color: GOLD,
            roughness: 0.35,
            metalness: 0.45,
            flatShading: true
        });
        const edgeMat = new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.85 });
        const whiteEdgeMat = new THREE.LineBasicMaterial({ color: LIGHT, transparent: true, opacity: 0.55 });

        const refs = { root, parts: [] };

        if (type === 'department') {
            const sGeo = new THREE.SphereGeometry(0.26, 12, 12);
            const coords = [
                [-0.65, 0.35, 0],
                [0.65, 0.35, 0],
                [0, -0.55, 0.2]
            ];
            const nodes = coords.map((c, idx) => {
                const m = new THREE.Mesh(sGeo, idx === 2 ? goldMat : navyMat);
                m.position.set(c[0] * 0.3, c[1] * 0.3, c[2]);
                root.add(m);
                return { mesh: m, target: c };
            });
            const lineGeo = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(...coords[0]),
                new THREE.Vector3(...coords[1]),
                new THREE.Vector3(...coords[1]),
                new THREE.Vector3(...coords[2]),
                new THREE.Vector3(...coords[2]),
                new THREE.Vector3(...coords[0])
            ]);
            const links = new THREE.LineSegments(lineGeo, edgeMat);
            links.scale.setScalar(0.3);
            root.add(links);
            refs.nodes = nodes;
            refs.links = links;
        } else if (type === 'event') {
            const cardGeo = new THREE.BoxGeometry(1.15, 1.35, 0.14);
            const card = new THREE.Mesh(cardGeo, navyMat);
            const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cardGeo), edgeMat);
            card.add(edges);
            root.add(card);

            const pinGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
            const pin = new THREE.Mesh(pinGeo, goldMat);
            pin.position.set(0.35, 0.85, 0.22);
            root.add(pin);
            refs.card = card;
            refs.pin = pin;
        } else if (type === 'member') {
            const centerGeo = new THREE.SphereGeometry(0.3, 14, 14);
            const center = new THREE.Mesh(centerGeo, goldMat.clone());
            root.add(center);

            const ringGroup = new THREE.Group();
            const orbGeo = new THREE.SphereGeometry(0.16, 10, 10);
            const orbs = [];
            for (let i = 0; i < 5; i++) {
                const a = (i / 5) * Math.PI * 2;
                const orb = new THREE.Mesh(orbGeo, navyMat);
                orb.position.set(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0);
                ringGroup.add(orb);
                orbs.push({ orb, angle: a });
            }
            root.add(ringGroup);
            refs.center = center;
            refs.ringGroup = ringGroup;
            refs.orbs = orbs;
        } else if (type === 'volunteer') {
            const torusGeo = new THREE.TorusGeometry(0.62, 0.14, 10, 24, Math.PI * 1.65);
            const ring = new THREE.Mesh(torusGeo, navyMat);
            root.add(ring);

            const ballGeo = new THREE.SphereGeometry(0.24, 12, 12);
            const ball = new THREE.Mesh(ballGeo, goldMat);
            ball.position.set(0.7, 0.5, 0.2);
            root.add(ball);
            refs.ring = ring;
            refs.ball = ball;
        } else if (type === 'rank') {
            const gemGeo = new THREE.IcosahedronGeometry(0.72, 0);
            const gem = new THREE.Mesh(gemGeo, navyMat);
            const wire = new THREE.LineSegments(new THREE.EdgesGeometry(gemGeo), edgeMat.clone());
            gem.add(wire);
            root.add(gem);
            refs.gem = gem;
            refs.wire = wire;
        } else if (type === 'top') {
            const heights = [0.65, 1.05, 0.45];
            const xs = [-0.55, 0, 0.55];
            const bars = heights.map((h, i) => {
                const g = new THREE.BoxGeometry(0.42, h, 0.42);
                const m = new THREE.Mesh(g, i === 1 ? goldMat : navyMat);
                m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), whiteEdgeMat));
                m.position.set(xs[i], -0.45 + h * 0.5, 0);
                m.scale.y = 0.1;
                root.add(m);
                return m;
            });
            refs.bars = bars;
        } else {
            // login / register key
            const headGeo = new THREE.TorusGeometry(0.32, 0.09, 8, 18);
            const head = new THREE.Mesh(headGeo, goldMat);
            head.position.set(-0.35, 0, 0);
            const shaftGeo = new THREE.BoxGeometry(0.75, 0.16, 0.14);
            const shaft = new THREE.Mesh(shaftGeo, navyMat);
            shaft.position.set(0.25, 0, 0);
            const toothGeo = new THREE.BoxGeometry(0.16, 0.22, 0.14);
            const tooth = new THREE.Mesh(toothGeo, goldMat);
            tooth.position.set(0.48, -0.15, 0);
            root.add(head, shaft, tooth);
        }

        const entry = { scene, type, refs };
        cache.set(type, entry);
        return entry;
    }

    function playEnter(entry) {
        if (activeTl) activeTl.kill();
        const { type, refs } = entry;
        const tl = gsap.timeline();
        refs.root.scale.setScalar(0.5);
        refs.root.rotation.set(0, 0, 0);
        tl.to(refs.root.scale, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'back.out(1.7)' }, 0);

        if (type === 'department') {
            refs.nodes.forEach((n) => {
                tl.to(n.mesh.position, { x: n.target[0], y: n.target[1], z: n.target[2], duration: 0.45, ease: 'power3.out' }, 0);
            });
            tl.to(refs.links.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'power3.out' }, 0);
            tl.to(refs.root.rotation, { y: Math.PI * 0.35, duration: 1.4, ease: 'sine.inOut', repeat: -1, yoyo: true }, 0.2);
        } else if (type === 'event') {
            refs.card.rotation.y = 0;
            refs.pin.position.set(0.35, 1.1, 0.22);
            tl.to(refs.card.rotation, { y: Math.PI, duration: 0.55, ease: 'power2.inOut' }, 0);
            tl.to(refs.pin.position, { y: 0.35, duration: 0.5, ease: 'bounce.out' }, 0.25);
        } else if (type === 'member') {
            refs.orbs.forEach((o) => {
                tl.to(o.orb.position, {
                    x: Math.cos(o.angle) * 0.68,
                    y: Math.sin(o.angle) * 0.68,
                    duration: 0.4,
                    ease: 'back.out(1.5)'
                }, 0);
            });
            tl.to(refs.ringGroup.rotation, { z: Math.PI * 2, duration: 2.2, ease: 'none', repeat: -1 }, 0);
            tl.to(refs.center.scale, { x: 1.25, y: 1.25, z: 1.25, duration: 0.6, yoyo: true, repeat: -1, ease: 'sine.inOut' }, 0);
        } else if (type === 'volunteer') {
            refs.ball.position.set(0.75, 0.55, 0.2);
            tl.to(refs.ring.rotation, { z: Math.PI * 1.2, duration: 0.5, ease: 'power2.out' }, 0);
            tl.to(refs.ball.position, { x: 0, y: 0, z: 0, duration: 0.55, ease: 'elastic.out(1, 0.5)' }, 0.15);
        } else if (type === 'rank') {
            tl.to(refs.gem.position, { y: 0.14, duration: 0.35, ease: 'power2.out' }, 0);
            tl.to(refs.gem.rotation, { y: Math.PI * 2, duration: 2.4, ease: 'none', repeat: -1 }, 0);
        } else if (type === 'top') {
            const order = [refs.bars[2], refs.bars[0], refs.bars[1]];
            order.forEach((b, idx) => {
                b.scale.y = 0.1;
                tl.to(b.scale, { y: 1, duration: 0.45, ease: 'back.out(1.8)' }, idx * 0.09);
            });
        } else {
            tl.to(refs.root.rotation, { z: 0.35, y: 0.4, duration: 0.4, ease: 'back.out(1.6)' }, 0);
        }
        activeTl = tl;
    }

    function positionCanvas(el) {
        const rect = el.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height, 44) * 1.9;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        canvas.style.width = `${size}px`;
        canvas.style.height = `${size}px`;
        canvas.style.left = `${cx - size / 2}px`;
        canvas.style.top = `${cy - size / 2}px`;
        renderer.setSize(size, size, false);
    }

    const renderLoop = () => {
        if (!activeEntry || !activeTarget) return;
        positionCanvas(activeTarget);
        activeEntry.refs.root.rotation.x += (pointerTilt.y * 0.35 - activeEntry.refs.root.rotation.x) * 0.12;
        renderer.render(activeEntry.scene, camera);
    };

    function activate(el) {
        const type = el.dataset.icon3d || 'rank';
        activeTarget = el;
        activeEntry = buildIconScene(type);
        el.classList.add('is-3d-active');
        canvas.style.display = 'block';
        positionCanvas(el);
        playEnter(activeEntry);
        gsap.ticker.add(renderLoop);
    }

    function deactivate() {
        if (activeTarget) {
            activeTarget.classList.remove('is-3d-active');
        }
        if (activeTl) activeTl.kill();
        gsap.ticker.remove(renderLoop);
        canvas.style.display = 'none';
        activeTarget = null;
        activeEntry = null;
    }

    targets.forEach((el) => {
        el.addEventListener('pointerenter', () => activate(el));
        el.addEventListener('pointermove', (e) => {
            const r = el.getBoundingClientRect();
            pointerTilt.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
            pointerTilt.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
        });
        el.addEventListener('pointerleave', deactivate);
        el.addEventListener('focusin', () => activate(el));
        el.addEventListener('focusout', deactivate);
    });
}

function initMagneticButtons() {
    const btns = document.querySelectorAll('.btn.gold, .btn.primary, [data-magnetic]');
    btns.forEach((btn) => {
        const qx = gsap.quickTo(btn, 'x', { duration: 0.25, ease: 'power2.out' });
        const qy = gsap.quickTo(btn, 'y', { duration: 0.25, ease: 'power2.out' });
        btn.addEventListener('pointermove', (e) => {
            const r = btn.getBoundingClientRect();
            const dx = ((e.clientX - r.left) / r.width - 0.5) * 10;
            const dy = ((e.clientY - r.top) / r.height - 0.5) * 10;
            qx(Math.max(-6, Math.min(6, dx)));
            qy(Math.max(-6, Math.min(6, dy)));
        });
        btn.addEventListener('pointerleave', () => {
            qx(0);
            qy(0);
        });
    });
}

function initCardTilt() {
    const cards = document.querySelectorAll('.hscroll-panel, .feature-box, [data-tilt]');
    cards.forEach((card) => {
        card.style.transformStyle = 'preserve-3d';
        const qrx = gsap.quickTo(card, 'rotationX', { duration: 0.3, ease: 'power2.out' });
        const qry = gsap.quickTo(card, 'rotationY', { duration: 0.3, ease: 'power2.out' });
        card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            qry(nx * 6);
            qrx(-ny * 6);
        });
        card.addEventListener('pointerleave', () => {
            qrx(0);
            qry(0);
        });
    });
}
