/* =====================================================
   FILM
   One particle world behind nine chapters. Each chapter
   names a shape; the particles travel there as you scroll.
   ===================================================== */

window.__film = true;

let THREE;

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const body = document.body;

/* ── Grain ──────────────────────────────────────────── */

{
    const grain = $('.grain');
    const c = document.createElement('canvas');
    c.width = c.height = 180;
    const g = c.getContext('2d');
    const img = g.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    if (grain) grain.style.backgroundImage = `url(${c.toDataURL('image/png')})`;
}

/* ── Type ───────────────────────────────────────────── */

$$('[data-split]').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    let i = Number(el.dataset.split) || 0;
    for (const ch of text) {
        const s = document.createElement('span');
        s.className = 'c';
        s.style.setProperty('--i', i++);
        s.textContent = ch === ' ' ? '\u00a0' : ch;
        el.appendChild(s);
    }
});

/* One continuous gradient across the surname, although each letter animates alone. */
const measureName = () => {
    $$('.title .line + .line').forEach((line) => {
        const chars = $$('.c', line);
        if (!chars.length) return;
        const x0 = chars[0].offsetLeft;
        const last = chars[chars.length - 1];
        line.style.setProperty('--lw', (last.offsetLeft + last.offsetWidth - x0) + 'px');
        chars.forEach((c) => c.style.setProperty('--cx', (c.offsetLeft - x0) + 'px'));
    });
};
measureName();
document.fonts?.ready.then(measureName);
addEventListener('resize', measureName);

$$('[data-words]').forEach((el) => {
    const out = [];
    const walk = (node, em) => {
        node.childNodes.forEach((n) => {
            if (n.nodeType === 3) {
                n.textContent.split(/(\s+)/).forEach((part) => {
                    if (!part) return;
                    if (/^\s+$/.test(part)) { out.push(document.createTextNode(' ')); return; }
                    const s = document.createElement('span');
                    s.className = em ? 'w em' : 'w';
                    s.textContent = part;
                    out.push(s);
                });
            } else if (n.nodeType === 1) {
                walk(n, em || n.tagName === 'EM');
            }
        });
    };
    walk(el, false);
    el.replaceChildren(...out);
});

/* ── Loader ─────────────────────────────────────────── */

const loader = $('#loader');
let begun = false;
const begin = () => {
    if (begun) return;
    begun = true;
    body.classList.remove('is-loading');
    body.classList.add('is-ready');
    setTimeout(() => body.classList.add('settled'), 2800);
    if (loader) {
        loader.classList.add('done');
        setTimeout(() => loader.remove(), 1500);
    }
};

if (!loader || reduced) {
    begin();
} else {
    const count = $('#loaderCount');
    const bar = $('#loaderBar');
    const seen = sessionStorage.getItem('vh-seen');
    const duration = seen ? 700 : 2100;
    const t0 = performance.now();
    const tick = (now) => {
        const p = clamp((now - t0) / duration, 0, 1);
        const e = 1 - Math.pow(1 - p, 3);
        count.firstChild.textContent = String(Math.round(e * 100)).padStart(3, '0');
        bar.style.setProperty('--p', e.toFixed(3));
        if (p < 1) requestAnimationFrame(tick);
        else { sessionStorage.setItem('vh-seen', '1'); setTimeout(begin, 220); }
    };
    requestAnimationFrame(tick);
    setTimeout(begin, duration + 900);
}

/* ── Reveal ─────────────────────────────────────────── */

const revealer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        revealer.unobserve(e.target);
    });
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

$$('.rv, .rv3d').forEach((el) => revealer.observe(el));

/* ── Counters ───────────────────────────────────────── */

const counter = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
        if (!e.isIntersecting) return;
        counter.unobserve(e.target);
        const el = e.target;
        const to = Number(el.dataset.to);
        const node = el.firstChild;
        if (reduced) { node.textContent = to; return; }
        const t0 = performance.now();
        const run = (now) => {
            const p = clamp((now - t0) / 2200, 0, 1);
            node.textContent = Math.round(to * (1 - Math.pow(1 - p, 4)));
            if (p < 1) requestAnimationFrame(run);
        };
        requestAnimationFrame(run);
    });
}, { threshold: 0.6 });

$$('[data-to]').forEach((el) => counter.observe(el));

/* ── Chapters ───────────────────────────────────────── */

const chapters = $$('[data-scene]');
const chapterLabel = $('#chapter');
const railLinks = $$('.rail a');
let activeScene = chapters[0]?.dataset.scene || 'monogram';
let sceneListeners = [];

const setChapter = (section) => {
    const scene = section.dataset.scene;
    const index = chapters.indexOf(section);
    railLinks.forEach((a, i) => a.classList.toggle('on', i === index));
    if (chapterLabel) {
        const text = `${String(index + 1).padStart(2, '0')} — ${section.dataset.title}`;
        if (chapterLabel.dataset.text !== text) {
            chapterLabel.dataset.text = text;
            chapterLabel.classList.add('swap');
            setTimeout(() => {
                chapterLabel.firstElementChild.textContent = text;
                chapterLabel.classList.remove('swap');
            }, 380);
        }
    }
    if (scene !== activeScene) {
        activeScene = scene;
        sceneListeners.forEach((fn) => fn(scene));
    }
};

const chapterWatch = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) setChapter(e.target); });
}, { rootMargin: '-48% 0px -48% 0px' });
chapters.forEach((c) => chapterWatch.observe(c));

/* ── Scroll choreography ────────────────────────────── */

const statement = $('[data-words]');
const words = statement ? $$('.w', statement) : [];
const work = $('#work');
const track = $('#track');
const panels = $$('.panel');
const workBar = $('#workBar');
let workDistance = 0;

const layoutWork = () => {
    if (!work || !track) return;
    if (innerWidth <= 860) {
        workDistance = 0;
        work.style.height = '';
        track.style.transform = '';
        return;
    }
    workDistance = Math.max(0, track.scrollWidth - innerWidth);
    work.style.height = (innerHeight + workDistance) + 'px';
};

let scrollVelocity = 0;
let lastY = scrollY;

/* ── Projectiles ────────────────────────────────────── */
/* Sparks launched on click and thrown by fast scrolling, falling on real arcs. */

const COLORS = ['34, 230, 255', '99, 102, 255'];
const sparks = [];
let streak = () => {};
{
    const cv = $('#shots');
    const ctx = cv?.getContext('2d');
    if (ctx && !reduced) {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
        size();
        addEventListener('resize', size);
        let running = false;
        const launch = (x, y, n, power, angle, spread) => {
            for (let i = 0; i < n; i++) {
                const a = angle + (Math.random() - 0.5) * spread;
                const v = power * (0.45 + Math.random() * 0.75);
                sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.008 + Math.random() * 0.012, c: COLORS[i % 2], w: 1 + Math.random() * 2.2 });
            }
            if (sparks.length > 700) sparks.splice(0, sparks.length - 700);
            if (!running) { running = true; requestAnimationFrame(step); }
        };
        const step = () => {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, innerWidth, innerHeight);
            ctx.globalCompositeOperation = 'lighter';
            ctx.lineCap = 'round';
            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                s.px = s.x; s.py = s.y;
                s.vy += 0.32;
                s.vx *= 0.985; s.vy *= 0.985;
                s.x += s.vx; s.y += s.vy;
                s.life -= s.decay;
                if (s.life <= 0 || s.y > innerHeight + 40) { sparks.splice(i, 1); continue; }
                ctx.strokeStyle = `rgba(${s.c}, ${s.life})`;
                ctx.lineWidth = s.w;
                ctx.shadowBlur = 12;
                ctx.shadowColor = `rgba(${s.c}, ${s.life})`;
                ctx.beginPath();
                ctx.moveTo(s.px - s.vx * 1.6, s.py - s.vy * 1.6);
                ctx.lineTo(s.x, s.y);
                ctx.stroke();
            }
            if (sparks.length) requestAnimationFrame(step);
            else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
        };
        addEventListener('pointerdown', (e) => {
            if (e.target.closest('a, button, iframe, input')) return;
            launch(e.clientX, e.clientY, 34, 13, -Math.PI / 2, Math.PI * 1.1);
        }, { passive: true });
        let lastStreak = 0;
        streak = (dy) => {
            const now = performance.now();
            if (now - lastStreak < 70) return;
            lastStreak = now;
            const fromLeft = Math.random() < 0.5;
            const x = fromLeft ? -10 : innerWidth + 10;
            const y = innerHeight * (0.2 + Math.random() * 0.6);
            const angle = (fromLeft ? 0 : Math.PI) + (dy > 0 ? -0.5 : 0.25);
            launch(x, y, 6, 14 + Math.min(Math.abs(dy) * 0.08, 16), angle, 0.35);
        };
    }
}

/* ── Magnetic name ──────────────────────────────────── */

if (fine && !reduced) {
    const letters = $$('.title .c');
    let raf = 0;
    let mx = -1e4, my = -1e4;
    const apply = () => {
        raf = 0;
        letters.forEach((c) => {
            const r = c.getBoundingClientRect();
            const dx = r.left + r.width / 2 - mx;
            const dy = r.top + r.height / 2 - my;
            const d = Math.hypot(dx, dy);
            const f = Math.max(0, 1 - d / 260);
            const push = f * f * 70;
            c.style.translate = f ? `${(dx / (d || 1)) * push}px ${(dy / (d || 1)) * push - f * 10}px` : '';
            c.style.rotate = f ? `${(dx > 0 ? 1 : -1) * f * 14}deg` : '';
        });
    };
    addEventListener('pointermove', (e) => {
        if (!body.classList.contains('settled') || scrollY > innerHeight) return;
        mx = e.clientX; my = e.clientY;
        if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });
    document.addEventListener('pointerleave', () => { mx = my = -1e4; apply(); });
}

/* ── Uncertainty ────────────────────────────────────── */
/* Heisenberg, loosely: the more momentum the visitor has, the less certain
   every particle's position becomes, and the colour runs from indigo to cyan. */

let energy = 0;
{
    const root = document.documentElement;
    const hudE = $('#hudE');
    const hudX = $('#hudX');
    let travel = 0;
    let py = scrollY;
    let px = null;
    let shown = -1;
    let then = performance.now();
    addEventListener('pointermove', (e) => {
        if (px) travel += Math.hypot(e.clientX - px[0], e.clientY - px[1]) * 0.35;
        px = [e.clientX, e.clientY];
    }, { passive: true });
    const tick = (now) => {
        const dt = Math.max(8, now - then);
        then = now;
        const dy = scrollY - py;
        travel += Math.abs(dy);
        py = scrollY;
        if (Math.abs(dy) > 1) root.style.setProperty('--dir', dy > 0 ? 1 : -1);
        if (Math.abs(dy) > 40) streak(dy);
        const target = clamp(travel / dt / 2.6, 0, 1);
        travel = 0;
        energy += (target - energy) * (target > energy ? 0.22 : 0.035);
        if (Math.abs(energy - shown) > 0.006) {
            shown = energy;
            root.style.setProperty('--e', energy.toFixed(3));
            if (hudE) hudE.textContent = energy.toFixed(2);
            if (hudX) hudX.textContent = (0.5 / Math.max(energy, 0.05)).toFixed(2);
        }
        requestAnimationFrame(tick);
    };
    if (!reduced) requestAnimationFrame(tick);
}

const onScroll = () => {
    const y = scrollY;
    scrollVelocity += Math.abs(y - lastY);
    lastY = y;
    body.classList.toggle('rolling', y > 30);

    if (statement && words.length) {
        const r = statement.getBoundingClientRect();
        const p = clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35), 0, 1);
        const lit = Math.round(p * words.length);
        words.forEach((w, i) => w.classList.toggle('on', i < lit));
    }

    if (work && workDistance) {
        const r = work.getBoundingClientRect();
        const p = clamp(-r.top / (work.offsetHeight - innerHeight), 0, 1);
        track.style.transform = `translate3d(${(-p * workDistance).toFixed(1)}px, 0, 0)`;
        workBar?.style.setProperty('--wp', p.toFixed(3));
        panels.forEach((pn) => {
            const b = pn.getBoundingClientRect();
            const c = (b.left + b.width / 2 - innerWidth / 2) / innerWidth;
            pn.style.setProperty('--ry', (c * -26).toFixed(2) + 'deg');
            pn.style.setProperty('--tz', (-Math.abs(c) * 180).toFixed(1) + 'px');
        });
    }
};

layoutWork();
onScroll();
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { layoutWork(); onScroll(); });
addEventListener('load', () => { layoutWork(); onScroll(); });

/* ── Interaction ────────────────────────────────────── */

$$('.role-head').forEach((head) => {
    head.addEventListener('click', () => {
        const role = head.closest('.role');
        const open = role.classList.toggle('open');
        head.setAttribute('aria-expanded', String(open));
    });
});

$$('.yt[data-yt]').forEach((btn) => {
    btn.addEventListener('click', () => {
        const frame = document.createElement('iframe');
        frame.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&playsinline=1&rel=0`;
        frame.title = btn.getAttribute('aria-label') || 'YouTube video';
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        frame.allowFullscreen = true;
        btn.replaceChildren(frame);
    }, { once: true });
});

const sheet = $('#sheet');
const openSheet = (open) => {
    if (!sheet) return;
    sheet.classList.toggle('open', open);
    sheet.setAttribute('aria-hidden', String(!open));
    $('#burger')?.setAttribute('aria-expanded', String(open));
};
$('#burger')?.addEventListener('click', () => openSheet(true));
$('#sheetClose')?.addEventListener('click', () => openSheet(false));
$$('#sheet a').forEach((a) => a.addEventListener('click', () => openSheet(false)));

if (fine && !reduced) {
    panels.forEach((pn) => {
        pn.addEventListener('pointermove', (e) => {
            const r = pn.getBoundingClientRect();
            pn.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
            pn.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
        });
    });

    $$('.school').forEach((card) => {
        card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            card.classList.add('tilting');
            card.style.setProperty('--ty', (((e.clientX - r.left) / r.width - 0.5) * 10).toFixed(2) + 'deg');
            card.style.setProperty('--tx', (((e.clientY - r.top) / r.height - 0.5) * -10).toFixed(2) + 'deg');
        });
        card.addEventListener('pointerleave', () => {
            card.classList.remove('tilting');
            card.style.setProperty('--tx', '0deg');
            card.style.setProperty('--ty', '0deg');
        });
    });

    $$('.mag').forEach((el) => {
        el.addEventListener('pointermove', (e) => {
            const r = el.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2);
            const dy = e.clientY - (r.top + r.height / 2);
            el.style.transform = `translate(${dx * 0.28}px, ${dy * 0.36}px)`;
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
        el.style.transition = 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)';
    });

    const cur = $('#cur');
    const dot = $('#curDot');
    const label = cur?.querySelector('b');
    if (cur && dot) {
        body.classList.add('has-cur');
        const p = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2 };
        addEventListener('pointermove', (e) => {
            p.tx = e.clientX;
            p.ty = e.clientY;
            dot.style.transform = `translate3d(${p.tx}px, ${p.ty}px, 0)`;
            const t = e.target.closest('a, button, [data-cursor]');
            cur.classList.toggle('hover', Boolean(t));
            if (t && label) label.textContent = t.dataset.cursor || (t.target === '_blank' ? 'Open' : 'View');
        }, { passive: true });
        addEventListener('pointerdown', () => cur.classList.add('down'));
        addEventListener('pointerup', () => cur.classList.remove('down'));
        const follow = () => {
            p.x += (p.tx - p.x) * 0.16;
            p.y += (p.ty - p.y) * 0.16;
            cur.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
            requestAnimationFrame(follow);
        };
        follow();
    }
}

/* ── The world ──────────────────────────────────────── */

const canvas = $('#world');

if (canvas && !reduced) {
    import('three')
        .then((mod) => { THREE = mod; buildWorld(canvas); })
        .catch(() => canvas.remove());
} else if (canvas) {
    canvas.remove();
}

function buildWorld(canvas) {
    const small = innerWidth < 820;
    const N = small ? 4600 : 10000;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(innerWidth, innerHeight, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 100);
    camera.position.set(0, 0, 9.5);

    const pos = new Float32Array(N * 3);
    const seed = new Float32Array(N);
    const speed = new Float32Array(N);
    const dir = new Float32Array(N * 3);

    for (let i = 0; i < N; i++) {
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        dir[i * 3] = s * Math.cos(th);
        dir[i * 3 + 1] = u;
        dir[i * 3 + 2] = s * Math.sin(th);
        const r = 14 + Math.random() * 10;
        pos[i * 3] = dir[i * 3] * r;
        pos[i * 3 + 1] = dir[i * 3 + 1] * r;
        pos[i * 3 + 2] = dir[i * 3 + 2] * r;
        seed[i] = Math.random();
        speed[i] = 0.022 + Math.random() * 0.05;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

    const uniforms = {
        uTime: { value: 0 },
        uSize: { value: small ? 2.4 : 2.2 },
        uPixel: { value: dpr },
        uA: { value: new THREE.Color('#22e6ff') },
        uB: { value: new THREE.Color('#6366ff') },
        uC: { value: new THREE.Color('#6366ff') },
        uAlpha: { value: small ? 0.6 : 0.75 },
        uE: { value: 0 }
    };

    const mat = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */`
            attribute float aSeed;
            uniform float uTime;
            uniform float uSize;
            uniform float uPixel;
            uniform float uE;
            varying float vSeed;
            varying float vDepth;
            varying float vHue;
            void main() {
                vHue = position.y * 0.18 + position.x * 0.08;
                float r = aSeed * 91.7;
                vec3 dx = vec3(sin(r + uTime * 7.3), cos(r * 1.3 + uTime * 6.1), sin(r * 0.7 + uTime * 8.9));
                vec3 p = position + dx * uE * uE * (0.25 + aSeed * 0.9);
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                gl_Position = projectionMatrix * mv;
                float twinkle = 0.7 + 0.3 * sin(uTime * 1.7 + aSeed * 60.0);
                gl_PointSize = uSize * uPixel * (0.55 + aSeed * 1.1) * twinkle * (1.0 + uE * 1.4) * (9.5 / -mv.z);
                vSeed = aSeed;
                vDepth = -mv.z;
            }
        `,
        fragmentShader: /* glsl */`
            uniform vec3 uA;
            uniform vec3 uB;
            uniform vec3 uC;
            uniform float uAlpha;
            uniform float uTime;
            uniform float uE;
            varying float vSeed;
            varying float vDepth;
            varying float vHue;
            void main() {
                float d = length(gl_PointCoord - 0.5);
                float a = smoothstep(0.5, mix(0.18, 0.0, uE), d);
                float t = fract(vSeed * 0.6 + vHue + uTime * 0.04);
                vec3 col = t < 0.5 ? mix(uA, uB, t * 2.0) : mix(uB, uC, t * 2.0 - 1.0);
                col = mix(col, vec3(0.13, 0.9, 1.0), uE * 0.6);
                col = mix(col, vec3(0.75, 0.97, 1.0), smoothstep(0.1, 0.0, d) * 0.25);
                float fog = clamp(1.35 - (vDepth - 6.0) / 9.0, 0.25, 1.0);
                gl_FragColor = vec4(col, a * uAlpha * fog * (1.0 - uE * 0.35));
            }
        `
    });

    const points = new THREE.Points(geo, mat);
    const group = new THREE.Group();
    group.add(points);
    scene.add(group);

    /* Shapes */

    const shapes = {};
    const make = (fn) => {
        const out = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) fn(i, out, i * 3);
        return out;
    };
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

    shapes.sphere = make((i, o, k) => {
        const y = 1 - (i / (N - 1)) * 2;
        const r = Math.sqrt(1 - y * y);
        const th = i * Math.PI * (3 - Math.sqrt(5));
        const R = (i % 9 === 0 ? 0.6 + Math.random() * 1.6 : 2.6) + gauss() * 0.04;
        o[k] = Math.cos(th) * r * R;
        o[k + 1] = y * R;
        o[k + 2] = Math.sin(th) * r * R;
    });

    shapes.ring = make((i, o, k) => {
        const a = Math.random() * Math.PI * 2;
        const b = Math.random() * Math.PI * 2;
        const R = 2.7;
        const r = 0.18 + Math.pow(Math.random(), 2) * 0.5;
        o[k] = (R + r * Math.cos(b)) * Math.cos(a);
        o[k + 1] = r * Math.sin(b) * 0.6;
        o[k + 2] = (R + r * Math.cos(b)) * Math.sin(a);
    });

    shapes.helix = make((i, o, k) => {
        const t = Math.random();
        const y = (t - 0.5) * 8.4;
        const a = t * Math.PI * 9;
        if (i % 7 === 0) {
            const step = Math.round(t * 46) / 46;
            const aa = step * Math.PI * 9;
            const m = Math.random() * 2 - 1;
            o[k] = Math.cos(aa) * 1.25 * m;
            o[k + 1] = (step - 0.5) * 8.4;
            o[k + 2] = Math.sin(aa) * 1.25 * m;
        } else {
            const strand = i % 2 ? Math.PI : 0;
            o[k] = Math.cos(a + strand) * 1.25 + gauss() * 0.07;
            o[k + 1] = y + gauss() * 0.05;
            o[k + 2] = Math.sin(a + strand) * 1.25 + gauss() * 0.07;
        }
    });

    shapes.galaxy = make((i, o, k) => {
        const arm = i % 4;
        const r = Math.pow(Math.random(), 0.7) * 4.6 + 0.15;
        const th = arm * (Math.PI / 2) + r * 1.15 + gauss() * (0.42 / (0.6 + r * 0.4));
        o[k] = Math.cos(th) * r;
        o[k + 1] = gauss() * 0.22 * Math.max(0.15, 1 - r / 4.6);
        o[k + 2] = Math.sin(th) * r;
    });

    shapes.knot = make((i, o, k) => {
        const t = Math.random() * Math.PI * 2;
        const p = 2;
        const q = 3;
        const r = 1.55 + 0.62 * Math.cos(q * t);
        const tube = 0.16 + Math.random() * 0.12;
        const ph = Math.random() * Math.PI * 2;
        o[k] = r * Math.cos(p * t) + Math.cos(ph) * tube;
        o[k + 1] = 0.62 * Math.sin(q * t) * 1.3 + Math.sin(ph) * tube;
        o[k + 2] = r * Math.sin(p * t) + Math.sin(ph) * tube * 0.6;
    });

    const textShape = (label, width) => {
        const c = document.createElement('canvas');
        c.width = 1200;
        c.height = 520;
        const g = c.getContext('2d');
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `600 ${label.length > 2 ? 300 : 440}px "Cormorant Garamond", Georgia, serif`;
        g.fillText(label, 600, 280);
        const data = g.getImageData(0, 0, c.width, c.height).data;
        const px = [];
        for (let y = 0; y < c.height; y += 3) {
            for (let x = 0; x < c.width; x += 3) {
                if (data[(y * c.width + x) * 4 + 3] > 140) px.push(x, y);
            }
        }
        if (!px.length) return shapes.sphere;
        const scale = width / 1200;
        return make((i, o, k) => {
            const j = (Math.floor(Math.random() * (px.length / 2))) * 2;
            o[k] = (px[j] - 600 + Math.random() * 3) * scale;
            o[k + 1] = -(px[j + 1] - 280 + Math.random() * 3) * scale;
            o[k + 2] = gauss() * 0.18;
        });
    };

    shapes.monogram = textShape('VH', small ? 5.2 : 7.6);
    document.fonts?.ready.then(() => { shapes.monogram = textShape('VH', small ? 5.2 : 7.6); });

    /* The tesseract: sixteen corners of a four-dimensional cube, rotated in
       two planes that only exist in 4D and projected down to three. */
    const verts4 = [];
    for (let v = 0; v < 16; v++) verts4.push([v & 1 ? 1 : -1, v & 2 ? 1 : -1, v & 4 ? 1 : -1, v & 8 ? 1 : -1]);
    const edges = [];
    for (let a = 0; a < 16; a++) {
        for (let b = a + 1; b < 16; b++) {
            const diff = a ^ b;
            if ((diff & (diff - 1)) === 0) edges.push([a, b]);
        }
    }
    const edgeOf = new Uint8Array(N);
    const edgeT = new Float32Array(N);
    for (let i = 0; i < N; i++) {
        edgeOf[i] = i % edges.length;
        edgeT[i] = Math.random();
    }
    const proj = new Float32Array(16 * 3);

    const dynamic = {
        tesseract(out, time) {
            const a = time * 0.42;
            const b = time * 0.27;
            const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
            for (let v = 0; v < 16; v++) {
                let [x, y, z, w] = verts4[v];
                const x1 = x * ca - w * sa;
                const w1 = x * sa + w * ca;
                const y1 = y * cb - w1 * sb;
                const w2 = y * sb + w1 * cb;
                const k = 2.2 / (3.1 - w2);
                proj[v * 3] = x1 * k * 1.25;
                proj[v * 3 + 1] = y1 * k * 1.25;
                proj[v * 3 + 2] = z * k * 1.25;
            }
            for (let i = 0; i < N; i++) {
                const [ea, eb] = edges[edgeOf[i]];
                const t = edgeT[i];
                const k = i * 3;
                const j = 0.035;
                out[k] = proj[ea * 3] + (proj[eb * 3] - proj[ea * 3]) * t + dir[k] * j;
                out[k + 1] = proj[ea * 3 + 1] + (proj[eb * 3 + 1] - proj[ea * 3 + 1]) * t + dir[k + 1] * j;
                out[k + 2] = proj[ea * 3 + 2] + (proj[eb * 3 + 2] - proj[ea * 3 + 2]) * t + dir[k + 2] * j;
            }
        },
        wave(out, time) {
            const side = Math.ceil(Math.sqrt(N));
            const tilt = 0.62;
            const ct = Math.cos(tilt), st = Math.sin(tilt);
            for (let i = 0; i < N; i++) {
                const gx = (i % side) / side - 0.5;
                const gz = Math.floor(i / side) / side - 0.5;
                const x = gx * 12;
                const z = gz * 7;
                const y = Math.sin(x * 0.75 + time * 1.1) * 0.38 + Math.cos(z * 1.2 + time * 0.8) * 0.28 + Math.sin((x + z) * 0.5 - time * 0.6) * 0.2;
                const k = i * 3;
                out[k] = x;
                out[k + 1] = y * ct - z * st;
                out[k + 2] = y * st + z * ct;
            }
        }
    };

    /* Each chapter's staging: shape, colours, where it sits, and whether
       it faces the camera (letters) or turns freely. */
    const wide = !small;
    const staging = {
        monogram: { a: '#22e6ff', b: '#6366ff', c: '#6366ff', x: wide ? 2.6 : 0, y: wide ? 0.9 : 1.6, face: true, spin: 0 },
        sphere: { a: '#6366ff', b: '#22e6ff', c: '#6366ff', x: wide ? 3.0 : 0, y: 0, spin: 0.12 },
        wave: { a: '#22e6ff', b: '#6366ff', c: '#6366ff', x: 0, y: wide ? -1.6 : -2.2, face: true, spin: 0 },
        tesseract: { a: '#6366ff', b: '#6366ff', c: '#22e6ff', x: 0, y: 0.2, spin: 0.08 },
        helix: { a: '#22e6ff', b: '#6366ff', c: '#22e6ff', x: wide ? 3.8 : 1.6, y: 0, spin: 0.35 },
        ring: { a: '#6366ff', b: '#6366ff', c: '#22e6ff', x: wide ? 2.6 : 0, y: 0.2, spin: 0.16, tilt: 0.42 },
        galaxy: { a: '#6366ff', b: '#22e6ff', c: '#6366ff', x: wide ? 3.4 : 0, y: -0.4, spin: 0.09, tilt: 0.55 },
        knot: { a: '#22e6ff', b: '#6366ff', c: '#6366ff', x: wide ? 3.2 : 0, y: 0, spin: 0.22 },
        finale: { a: '#22e6ff', b: '#6366ff', c: '#6366ff', x: 0, y: 0.3, spin: 0.14, tilt: 1.15, shape: 'ring' }
    };

    const target = new Float32Array(N * 3);
    const tintA = new THREE.Color();
    const tintB = new THREE.Color();
    const tintC = new THREE.Color();
    const state = { x: 0, y: 0, tilt: 0, rotY: 0, mx: 0, my: 0, tmx: 0, tmy: 0, kick: 0 };
    let current = activeScene;

    sceneListeners.push((s) => {
        current = s;
        state.kick = 1;
    });

    addEventListener('pointermove', (e) => {
        state.tmx = e.clientX / innerWidth - 0.5;
        state.tmy = e.clientY / innerHeight - 0.5;
    }, { passive: true });

    addEventListener('resize', () => {
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(innerWidth, innerHeight, false);
    });

    let last = performance.now();
    let blast = 0;

    const frame = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const time = now / 1000;
        uniforms.uTime.value = time;
        uniforms.uE.value = energy;

        const stage = staging[current] || staging.sphere;
        const key = stage.shape || current;
        let src = shapes[key];
        if (dynamic[key]) {
            dynamic[key](target, time);
            src = target;
        }
        if (!src) src = shapes.sphere;

        blast += (Math.min(scrollVelocity * 0.012, 1.4) - blast) * 0.08;
        scrollVelocity *= 0.82;
        state.kick *= 0.94;
        const spread = blast * 0.05 + state.kick * 0.03;
        const breathe = 1 + Math.sin(time * 0.6) * 0.012;

        for (let i = 0; i < N; i++) {
            const k = i * 3;
            const s = speed[i];
            pos[k] += (src[k] * breathe - pos[k]) * s + dir[k] * spread;
            pos[k + 1] += (src[k + 1] * breathe - pos[k + 1]) * s + dir[k + 1] * spread;
            pos[k + 2] += (src[k + 2] * breathe - pos[k + 2]) * s + dir[k + 2] * spread;
        }
        geo.attributes.position.needsUpdate = true;

        state.mx += (state.tmx - state.mx) * 0.05;
        state.my += (state.tmy - state.my) * 0.05;
        state.x += (stage.x - state.x) * 0.035;
        state.y += (stage.y - state.y) * 0.035;
        state.tilt += ((stage.tilt || 0) - state.tilt) * 0.04;

        if (stage.face) {
            const home = Math.round(state.rotY / (Math.PI * 2)) * Math.PI * 2;
            state.rotY += (home + Math.sin(time * 0.35) * 0.22 + state.mx * 0.6 - state.rotY) * 0.04;
        } else {
            state.rotY += dt * (stage.spin + 0.02) + state.mx * dt * 0.8;
        }

        group.rotation.y = state.rotY;
        group.rotation.x = state.tilt + state.my * 0.35;
        group.position.set(state.x, state.y, 0);

        tintA.set(stage.a);
        tintB.set(stage.b);
        uniforms.uA.value.lerp(tintA, 0.03);
        uniforms.uB.value.lerp(tintB, 0.03);
        tintC.set(stage.c);
        uniforms.uC.value.lerp(tintC, 0.03);

        camera.position.x = state.mx * 0.7;
        camera.position.y = -state.my * 0.5;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
        requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
}
