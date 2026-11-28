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

$$('.rot').forEach((rot) => {
    const items = $$('b', rot);
    if (reduced || items.length < 2) return;
    let at = 0;
    setInterval(() => {
        const prev = items[at];
        at = (at + 1) % items.length;
        items.forEach((b) => b.classList.remove('out'));
        prev.classList.replace('on', 'out');
        items[at].classList.add('on');
    }, 2600);
});

$$('[data-since]').forEach((cell) => {
    const since = new Date(cell.dataset.since);
    const days = cell.querySelector('[data-to]');
    const clock = cell.querySelector('.uptime');
    days.dataset.to = Math.floor((Date.now() - since) / 864e5);
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
        const now = new Date();
        let y = now.getFullYear() - since.getFullYear();
        let m = now.getMonth() - since.getMonth();
        let d = now.getDate() - since.getDate();
        if (d < 0) { m -= 1; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
        if (m < 0) { y -= 1; m += 12; }
        const s = Math.floor((now - since) / 1000) % 86400;
        clock.textContent = `${y}y ${m}m ${d}d  ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
    };
    tick();
    setInterval(tick, 1000);
});

$$('[data-to]').forEach((el) => counter.observe(el));

/* ── Chapters ───────────────────────────────────────── */

const chapters = $$('[data-scene]');
const chapterLabel = $('#chapter');
const railLinks = $$('.rail a');
let activeScene = chapters[0]?.dataset.scene || 'monogram';
let sceneListeners = [];

const rootStyle = getComputedStyle(document.documentElement);
const ACCENT = rootStyle.getPropertyValue('--accent').trim() || '#5b8cff';
const NIGHT = rootStyle.getPropertyValue('--night').trim() || '#000000';
const TONE = document.documentElement.dataset.tone || 'stand';
const LIGHT = { stand: '#f3f6ff', leap: '#fff8ea', beat: '#f6f3ff' }[TONE] || '#ffffff';
const PAIRS = {
    bc: [NIGHT, ACCENT],
    cb: [ACCENT, NIGHT],
    bw: [NIGHT, LIGHT],
    wb: [LIGHT, NIGHT]
};
let pairFg = ACCENT;
let pairBg = NIGHT;

const VEIL = (() => {
    try {
        const raw = atob('eyJyYW0iOlsi4KSw4KS+4KSuIOCknOClgCIsIuCknOCkryDgpLbgpY3gpLDgpYAg4KSw4KS+4KSuIiwic3RhbmQiXSwic2l0YSI6WyLgpLjgpYDgpKTgpL4g4KSc4KWAIiwi4KSc4KSvIOCkuOCkv+Ckr+CkviDgpLDgpL7gpK4iLCJyaXNlIl0sImhhbnVtYW4iOlsi4KS54KSo4KWB4KSu4KS+4KSoIOCknOClgCIsIuCknOCkryDgpLngpKjgpYHgpK7gpL7gpKgg4KSc4KWAIiwibGVhcCJdLCJzaGl2YSI6WyLgpLbgpL/gpLUg4KSc4KWAIiwi4KWQIOCkqOCkruCkgyDgpLbgpL/gpLXgpL7gpK8iLCJiZWF0Il0sInBhcnZhdGkiOlsi4KSq4KS+4KSw4KWN4KS14KSk4KWAIOCknOClgCIsIuCknOCkryDgpK7gpL7gpIEg4KSq4KS+4KSw4KWN4KS14KSk4KWAIiwiYnJlYXRoIl0sImdhbmVzaCI6WyLgpJfgpKPgpYfgpLYg4KSc4KWAIiwi4KSc4KSvIOCktuCljeCksOClgCDgpJfgpKPgpYfgpLYiLCJzd2F5Il0sImtyaXNobmEiOlsi4KSV4KWD4KS34KWN4KSjIOCknOClgCIsIuCknOCkryDgpLbgpY3gpLDgpYAg4KSV4KWD4KS34KWN4KSjIiwiZmxvdyJdLCJyYWRoYSI6WyLgpLDgpL7gpKfgpL4g4KSc4KWAIiwi4KSw4KS+4KSn4KWHIOCksOCkvuCkp+ClhyIsImZsb3ciXSwidmlzaG51IjpbIuCkteCkv+Ckt+CljeCko+ClgSDgpJzgpYAiLCLgpZAg4KSo4KSu4KWLIOCkqOCkvuCksOCkvuCkr+Cko+CkvuCkryIsInN3aXJsIl0sImxha3NobWkiOlsi4KSy4KSV4KWN4KS34KWN4KSu4KWAIOCknOClgCIsIuCknOCkryDgpK7gpL7gpIEg4KSy4KSV4KWN4KS34KWN4KSu4KWAIiwicmlzZSJdLCJicmFobWEiOlsi4KSs4KWN4KSw4KS54KWN4KSu4KS+IOCknOClgCIsIuCknOCkryDgpKzgpY3gpLDgpLngpY3gpK7gpKbgpYfgpLUiLCJyaXBwbGUiXSwic2FyYXN3YXRpIjpbIuCkuOCksOCkuOCljeCkteCkpOClgCDgpJzgpYAiLCLgpJzgpK8g4KSu4KS+4KSBIOCkuOCksOCkuOCljeCkteCkpOClgCIsInN0cmluZyJdLCJkdXJnYSI6WyLgpKbgpYHgpLDgpY3gpJfgpL4g4KSc4KWAIiwi4KSc4KSvIOCkruCkvuCkgSDgpKbgpYHgpLDgpY3gpJfgpL4iLCJ0cmVtb3IiXSwia2FsaSI6WyLgpJXgpL7gpLLgpYAg4KSc4KWAIiwi4KSc4KSvIOCkruCkvuCkgSDgpJXgpL7gpLLgpYAiLCJ0cmVtb3IiXSwia2FydGlrZXlhIjpbIuCkleCkvuCksOCljeCkpOCkv+CkleClh+CkryDgpJzgpYAiLCLgpJzgpK8g4KSV4KS+4KSw4KWN4KSk4KS/4KSV4KWH4KSvIiwidHJlbW9yIl0sInN1cnlhIjpbIuCkuOClguCksOCljeCkryDgpJzgpYAiLCLgpZAg4KS44KWC4KSw4KWN4KSv4KS+4KSvIOCkqOCkruCkgyIsInJhZGlhdGUiXX0=');
        return JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    } catch (e) {
        return {};
    }
})();

const whisper = (() => {
    const el = document.createElement('div');
    el.className = 'whisper';
    el.lang = 'hi';
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
    let t = 0;
    return (text) => {
        el.textContent = text;
        el.classList.add('on');
        clearTimeout(t);
        t = setTimeout(() => el.classList.remove('on'), 6200);
    };
})();

const setChapter = (section) => {
    const scene = section.dataset.scene;
    const pair = PAIRS[section.dataset.pair] || PAIRS.bc;
    if (pair[1] !== pairFg || pair[0] !== pairBg) {
        [pairBg, pairFg] = pair;
        document.documentElement.style.setProperty('--pbg', pairBg);
        document.documentElement.style.setProperty('--pfg', pairFg);
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pairBg);
    }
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

/* ── Uncertainty ────────────────────────────────────── */
/* Heisenberg, loosely: the more momentum the visitor has, the less certain
   every particle's position becomes, and white ink runs to neon. */

let energy = 0;
{
    const root = document.documentElement;
    let travel = 0;
    let py = scrollY;
    let shown = -1;
    let then = performance.now();
    const tick = (now) => {
        const dt = Math.max(8, now - then);
        then = now;
        const dy = scrollY - py;
        travel += Math.abs(dy);
        py = scrollY;
        const target = clamp(travel / dt / 2.6, 0, 1);
        travel = 0;
        energy += (target - energy) * (target > energy ? 0.22 : 0.035);
        if (Math.abs(energy - shown) > 0.006) {
            shown = energy;
            root.style.setProperty('--e', energy.toFixed(3));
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
    body.classList.toggle('past-cover', y > innerHeight * 0.55);
    if (!reduced) document.documentElement.style.setProperty('--cov', clamp(y / innerHeight, 0, 1).toFixed(3));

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
    const vel = new Float32Array(N * 3);
    const heat = new Float32Array(N);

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
    geo.setAttribute('aHeat', new THREE.BufferAttribute(heat, 1).setUsage(THREE.DynamicDrawUsage));

    const uniforms = {
        uTime: { value: 0 },
        uSize: { value: small ? 2.4 : 2.2 },
        uPixel: { value: dpr },
        uA: { value: new THREE.Color(pairFg) },
        uB: { value: new THREE.Color(pairFg) },
        uC: { value: new THREE.Color(pairFg) },
        uAlpha: { value: small ? 0.75 : 0.88 },
        uE: { value: 0 }
    };

    const mat = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        vertexShader: /* glsl */`
            attribute float aSeed;
            attribute float aHeat;
            varying float vHeat;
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
                vec3 p = position + dx * uE * uE * (0.15 + aSeed * 0.6);
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                gl_Position = projectionMatrix * mv;
                float twinkle = 0.7 + 0.3 * sin(uTime * 1.7 + aSeed * 60.0);
                gl_PointSize = uSize * uPixel * (0.55 + aSeed * 1.1) * twinkle * (1.0 + uE * 1.4) * (9.5 / -mv.z);
                gl_PointSize *= 1.0 + aHeat * 1.2;
                vHeat = aHeat;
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
            varying float vHeat;
            void main() {
                float d = length(gl_PointCoord - 0.5);
                float a = smoothstep(0.5, mix(0.18, 0.0, uE), d);
                float t = fract(vSeed * 0.6 + vHue + uTime * 0.04);
                vec3 col = t < 0.5 ? mix(uA, uB, t * 2.0) : mix(uB, uC, t * 2.0 - 1.0);
                                float fog = clamp(1.35 - (vDepth - 6.0) / 9.0, 0.25, 1.0);
                gl_FragColor = vec4(col, a * min(1.0, uAlpha * (1.0 + vHeat * 1.6)) * fog * (1.0 - uE * 0.35));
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

    shapes.vortex = make((i, o, k) => {
        const role = i % 20;
        if (role < 2) {
            const r = Math.pow(Math.random(), 2.2) * 0.55;
            const a = Math.random() * Math.PI * 2;
            o[k] = Math.cos(a) * r;
            o[k + 1] = gauss() * 0.12 * (1 - r);
            o[k + 2] = Math.sin(a) * r;
            return;
        }
        if (role < 4) {
            const r = 0.6 + Math.sqrt(Math.random()) * 5.8;
            const a = Math.random() * Math.PI * 2;
            o[k] = Math.cos(a) * r;
            o[k + 1] = gauss() * 0.05;
            o[k + 2] = Math.sin(a) * r;
            return;
        }
        const t = Math.pow(Math.random(), 0.85);
        const r = 0.3 + t * 5.6;
        const arm = (i % 2) * Math.PI;
        const lane = role % 3 === 0 ? 0.32 : 0;
        const spread = lane ? 0.035 + t * 0.05 : 0.07 + t * 0.16;
        const th = arm + lane + Math.log(r / 0.3) * 2.1 + gauss() * spread;
        o[k] = Math.cos(th) * r;
        o[k + 1] = gauss() * 0.06 * (1.2 - t);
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

    const textShape = (label, width, family = '"Inter Tight", "Inter", sans-serif') => {
        const c = document.createElement('canvas');
        c.width = 1200;
        c.height = 520;
        const g = c.getContext('2d');
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        let size = label.length > 2 ? 300 : 440;
        g.font = `600 ${size}px ${family}`;
        const wide = g.measureText(label).width;
        if (wide > 1120) {
            size = Math.floor(size * 1120 / wide);
            g.font = `600 ${size}px ${family}`;
        }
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
        monogram: { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: wide ? 2.6 : 0, y: wide ? 0.9 : 1.6, face: true, spin: 0 },
        cover: { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: 0, y: wide ? 0.3 : 0.8, spin: 0.14, tilt: 1.05, shape: 'vortex' },
        sphere: { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: wide ? 3.0 : 0, y: 0, spin: 0.12 },
        wave: { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: 0, y: wide ? -1.6 : -2.2, face: true, spin: 0 },
        tesseract: { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: 0, y: 0.2, spin: 0.08 },
        helix: { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: wide ? 3.8 : 1.6, y: 0, spin: 0.35 },
        ring: { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: wide ? 2.6 : 0, y: 0.2, spin: 0.16, tilt: 0.42 },
        galaxy: { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: wide ? 3.4 : 0, y: -0.4, spin: 0.09, tilt: 0.55 },
        knot: { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: wide ? 3.2 : 0, y: 0, spin: 0.22 },
        finale: { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: 0, y: 0.3, spin: 0.14, tilt: 1.15, shape: 'ring' }
    };

    const target = new Float32Array(N * 3);
    const tintA = new THREE.Color();
    const tintB = new THREE.Color();
    const tintC = new THREE.Color();
    const state = { x: 0, y: 0, tilt: 0, rotY: 0, mx: 0, my: 0, tmx: 0, tmy: 0, kick: 0 };
    let current = activeScene;

    let reveal = null;
    sceneListeners.push((s) => {
        if (reveal) return;
        current = s;
        state.kick = 1;
    });

    const scriptFont = '"Kohinoor Devanagari", "Devanagari Sangam MN", "Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif';
    const glyphShape = (name) => {
        const key = 'g-' + name;
        if (!shapes[key]) {
            const glyph = VEIL[name][0];
            const long = glyph.length > 2;
            shapes[key] = textShape(glyph, small ? (long ? 3.1 : 4.8) : (long ? 10.5 : 8.4), scriptFont);
            staging[key] = { a: '#ffffff', b: '#ffffff', c: '#ffffff', x: 0, y: small ? 1.2 : 0.4, face: true, spin: 0 };
        }
        return key;
    };

    /* Every particle oscillates in one of a dozen modes. One hums quietly
       through each visit. The base tone is 136.1 Hz, the frequency of the
       Earth's year, taken eight octaves down to a breath. */
    const TAU = Math.PI * 2;
    const BASE = 136.1 / 256;
    const hash = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };
    const MODES = {
        /* The whole field breathes as one. */
        breath(x, y, z, i, t, o) {
            const b = Math.sin(TAU * BASE * t) * 0.06;
            o[0] = x * b; o[1] = y * b; o[2] = z * b;
        },
        /* A standing wave: its nodes never move. */
        stand(x, y, z, i, t, o) {
            o[0] = 0;
            o[1] = Math.sin(x * 1.15) * Math.cos(TAU * BASE * 0.5 * t) * 0.2;
            o[2] = Math.sin(y * 0.9) * Math.cos(TAU * BASE * 0.5 * t) * 0.08;
        },
        /* Each column rises and falls on a parabola, as under gravity. */
        leap(x, y, z, i, t, o) {
            const p = (t * 0.55 + x * 0.06 + 10) % 1;
            o[0] = 0;
            o[1] = 4 * p * (1 - p) * 0.55 - 0.2;
            o[2] = 0;
        },
        /* A double heartbeat, and a fine tremor between beats. */
        beat(x, y, z, i, t, o) {
            const ph = (t * 0.8) % 1;
            const pulse = Math.exp(-ph * 26) + Math.exp(-Math.abs(ph - 0.2) * 26);
            const shake = 0.018 * Math.sin(t * 19 + i * 0.37);
            o[0] = x * pulse * 0.09 + shake;
            o[1] = y * pulse * 0.09 + shake * 0.6;
            o[2] = z * pulse * 0.09;
        },
        /* Differential rotation: the inside turns faster than the rim. */
        swirl(x, y, z, i, t, o) {
            const r = Math.hypot(x, y);
            const a = Math.sin(t * 0.7) * 0.5 / (0.6 + r * 0.35);
            const c = Math.cos(a), s = Math.sin(a);
            o[0] = x * c - y * s - x; o[1] = x * s + y * c - y; o[2] = 0;
        },
        /* A travelling wave, left to right. */
        flow(x, y, z, i, t, o) {
            const w = x * 1.3 - t * 2.1;
            o[0] = 0; o[1] = Math.sin(w) * 0.17; o[2] = Math.cos(w) * 0.09;
        },
        /* A plucked string: its first three harmonics. */
        string(x, y, z, i, t, o) {
            const f = TAU * BASE * 2 * t;
            o[0] = 0;
            o[1] = Math.sin(x * 0.8) * Math.sin(f) * 0.12 + Math.sin(x * 1.6) * Math.sin(f * 2) * 0.06 + Math.sin(x * 2.4) * Math.sin(f * 3) * 0.04;
            o[2] = 0;
        },
        /* Particles rise and shimmer like light on water. */
        rise(x, y, z, i, t, o) {
            const h = hash(i) * TAU;
            o[0] = Math.sin(t * 1.3 + h) * 0.04;
            o[1] = (Math.sin(t * 0.8 + h) * 0.5 + 0.5) * 0.28;
            o[2] = Math.cos(t * 1.1 + h) * 0.04;
        },
        /* A fierce tremor that surges in waves. */
        tremor(x, y, z, i, t, o) {
            const surge = 0.5 + 0.5 * Math.sin(t * 2.4);
            const h = hash(i) * TAU;
            const a = 0.03 + surge * 0.05;
            o[0] = Math.sin(t * 23 + h) * a; o[1] = Math.cos(t * 21 + h * 1.3) * a; o[2] = Math.sin(t * 17 + h * 0.7) * a;
        },
        /* A heavy, slow sway from a steady base. */
        sway(x, y, z, i, t, o) {
            const lean = Math.sin(t * 0.6) * 0.06 * (y + 3);
            o[0] = lean; o[1] = -Math.abs(lean) * 0.2; o[2] = 0;
        },
        /* Ripples leave the centre and travel outward. */
        ripple(x, y, z, i, t, o) {
            const r = Math.hypot(x, y, z) + 1e-4;
            const w = Math.sin(r * 1.6 - t * 1.8) * 0.07;
            o[0] = x / r * w; o[1] = y / r * w; o[2] = z / r * w;
        },
        /* Rings pulse outward, faster than the ripple. */
        radiate(x, y, z, i, t, o) {
            const r = Math.hypot(x, y) + 1e-4;
            const w = Math.max(0, Math.sin(r * 3 - t * 3.4)) * 0.08;
            o[0] = x / r * w; o[1] = y / r * w; o[2] = 0;
        }
    };
    const field = { mode: MODES[TONE] ? TONE : 'breath', amp: 0.4, goal: 0.4 };
    const nudge = [0, 0, 0];

    const summon = (name) => {
        clearTimeout(reveal);
        current = glyphShape(name);
        state.kick = 1;
        field.mode = VEIL[name][2];
        field.goal = 1;
        whisper(VEIL[name][1]);
        reveal = setTimeout(() => {
            reveal = null;
            current = activeScene;
            state.kick = 1;
            field.mode = MODES[TONE] ? TONE : 'breath';
            field.goal = 0.4;
        }, 8000);
    };

    const names = Object.keys(VEIL);

    let typed = '';
    addEventListener('keydown', (e) => {
        if (e.target.closest?.('input, textarea, [contenteditable]') || e.key.length !== 1) return;
        typed = (typed + e.key.toLowerCase()).slice(-12);
        const hit = names.find((name) => typed.endsWith(name));
        if (hit) { typed = ''; summon(hit); }
    });

    let taps = 0;
    let tapTimer = 0;
    let turn = 0;
    $('.amp')?.addEventListener('click', () => {
        taps += 1;
        clearTimeout(tapTimer);
        tapTimer = setTimeout(() => { taps = 0; }, 600);
        if (taps === 3 && names.length) {
            taps = 0;
            summon(names[turn]);
            turn = (turn + 1) % names.length;
        }
    });

    const ptr = { on: false, seen: 0 };
    const ray = { o: new THREE.Vector3(), u: new THREE.Vector3(), t: new THREE.Vector3() };
    addEventListener('pointermove', (e) => {
        state.tmx = e.clientX / innerWidth - 0.5;
        state.tmy = e.clientY / innerHeight - 0.5;
        ptr.on = true;
        ptr.seen = performance.now();
    }, { passive: true });
    document.addEventListener('pointerleave', () => { ptr.on = false; });
    addEventListener('touchend', () => { ptr.on = false; }, { passive: true });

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
        const breathe = 1 + Math.sin(time * TAU * BASE) * 0.012;
        field.amp += (field.goal - field.amp) * 0.03;
        const pulse = reduced ? null : MODES[field.mode];
        const amp = field.amp;

        /* The cursor is a ray through the scene. Particles near it are pushed
           off the ray; springs pull them home; damping settles them. */
        const live = ptr.on && now - ptr.seen < 2500;
        if (live) {
            group.updateMatrixWorld();
            ray.t.set(state.tmx * 2, -state.tmy * 2, 0.5).unproject(camera);
            ray.o.copy(camera.position);
            ray.u.copy(ray.t).sub(ray.o).normalize().add(ray.o);
            group.worldToLocal(ray.o);
            group.worldToLocal(ray.u);
            ray.u.sub(ray.o).normalize();
        }
        const ox = ray.o.x, oy = ray.o.y, oz = ray.o.z, ux = ray.u.x, uy = ray.u.y, uz = ray.u.z;
        const R = small ? 0.9 : 1.15, R2 = R * R;

        for (let i = 0; i < N; i++) {
            const k = i * 3;
            const s = speed[i] * 0.55;
            let hx = src[k] * breathe, hy = src[k + 1] * breathe, hz = src[k + 2] * breathe;
            if (pulse) {
                pulse(src[k], src[k + 1], src[k + 2], i, time, nudge);
                hx += nudge[0] * amp; hy += nudge[1] * amp; hz += nudge[2] * amp;
            }
            let vx = vel[k] + (hx - pos[k]) * s + dir[k] * spread * 0.4;
            let vy = vel[k + 1] + (hy - pos[k + 1]) * s + dir[k + 1] * spread * 0.4;
            let vz = vel[k + 2] + (hz - pos[k + 2]) * s + dir[k + 2] * spread * 0.4;
            if (live) {
                const px = pos[k] - ox, py = pos[k + 1] - oy, pz = pos[k + 2] - oz;
                const along = px * ux + py * uy + pz * uz;
                const qx = px - along * ux, qy = py - along * uy, qz = pz - along * uz;
                const d2 = qx * qx + qy * qy + qz * qz;
                if (d2 < R2) {
                    const d = Math.sqrt(d2) + 1e-4;
                    const f = (1 - d / R);
                    const push = f * f * 0.09 / d;
                    vx += qx * push; vy += qy * push; vz += qz * push;
                }
            }
            vx *= 0.86; vy *= 0.86; vz *= 0.86;
            vel[k] = vx; vel[k + 1] = vy; vel[k + 2] = vz;
            pos[k] += vx; pos[k + 1] += vy; pos[k + 2] += vz;
            const sp = Math.min(1, Math.sqrt(vx * vx + vy * vy + vz * vz) * 9);
            heat[i] = sp > heat[i] ? sp : heat[i] * 0.95;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.aHeat.needsUpdate = true;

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

        tintA.set(pairFg);
        tintB.set(pairFg);
        uniforms.uA.value.lerp(tintA, 0.06);
        uniforms.uB.value.lerp(tintB, 0.06);
        tintC.set(pairFg);
        uniforms.uC.value.lerp(tintC, 0.06);

        camera.position.x = state.mx * 0.7;
        camera.position.y = -state.my * 0.5;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
        requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
}

/* ── Sound of the galaxy ────────────────────────────── */
/* A drone on 136.1 Hz and its overtones, two voices a few cents apart so
   they beat slowly against each other, in a long synthetic hall. Moving
   through the field opens the filter and stirs a wind of filtered noise
   that follows the pointer across the stereo field. */

{
    const btn = $('#sound');
    const AC = window.AudioContext || window.webkitAudioContext;
    if (btn && AC) {
        const HZ = 136.1;
        let ctx = null;
        let master, tone, wind, windGain, pan;
        let on = false;
        let px = innerWidth / 2, py = innerHeight / 2, pace = 0, lastMove = performance.now();

        const hall = (seconds) => {
            const len = Math.floor(ctx.sampleRate * seconds);
            const buf = ctx.createBuffer(2, len, ctx.sampleRate);
            for (let ch = 0; ch < 2; ch++) {
                const d = buf.getChannelData(ch);
                for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
            }
            return buf;
        };

        const pink = (seconds) => {
            const len = Math.floor(ctx.sampleRate * seconds);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = buf.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < len; i++) {
                const w = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
                b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
                b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
                d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
                b6 = w * 0.115926;
            }
            return buf;
        };

        const build = () => {
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = 0;
            const verb = ctx.createConvolver();
            verb.buffer = hall(6);
            const wet = ctx.createGain();
            wet.gain.value = 0.7;
            const dry = ctx.createGain();
            dry.gain.value = 0.5;
            master.connect(dry).connect(ctx.destination);
            master.connect(verb).connect(wet).connect(ctx.destination);

            tone = ctx.createBiquadFilter();
            tone.type = 'lowpass';
            tone.frequency.value = 480;
            tone.Q.value = 4;
            tone.connect(master);
            const voice = (f, type, g, cents = 0) => {
                const o = ctx.createOscillator();
                o.type = type;
                o.frequency.value = f;
                o.detune.value = cents;
                const v = ctx.createGain();
                v.gain.value = g;
                o.connect(v).connect(tone);
                o.start();
            };
            voice(HZ / 2, 'sine', 0.26);
            voice(HZ, 'sine', 0.18);
            voice(HZ, 'sine', 0.14, 7);
            voice(HZ * 1.5, 'triangle', 0.045, -3);
            voice(HZ * 2, 'triangle', 0.035, 4);
            voice(HZ * 3, 'sine', 0.014);

            const lfo = ctx.createOscillator();
            lfo.frequency.value = HZ / 256;
            const depth = ctx.createGain();
            depth.gain.value = 120;
            lfo.connect(depth).connect(tone.frequency);
            lfo.start();

            const noise = ctx.createBufferSource();
            noise.buffer = pink(5);
            noise.loop = true;
            wind = ctx.createBiquadFilter();
            wind.type = 'bandpass';
            wind.frequency.value = 1400;
            wind.Q.value = 1.1;
            windGain = ctx.createGain();
            windGain.gain.value = 0.015;
            noise.connect(wind).connect(windGain);
            if (ctx.createStereoPanner) {
                pan = ctx.createStereoPanner();
                windGain.connect(pan).connect(master);
            } else {
                windGain.connect(master);
            }
            noise.start();
        };

        addEventListener('pointermove', (e) => {
            const now = performance.now();
            const dist = Math.hypot(e.clientX - px, e.clientY - py);
            pace = Math.max(pace, clamp(dist / Math.max(8, now - lastMove) / 2.2, 0, 1));
            px = e.clientX;
            py = e.clientY;
            lastMove = now;
        }, { passive: true });

        const steer = () => {
            if (!on) return;
            const t = ctx.currentTime;
            const stir = clamp(Math.max(pace, energy), 0, 1);
            pace *= 0.92;
            tone.frequency.setTargetAtTime(480 + stir * 2200, t, 0.12);
            windGain.gain.setTargetAtTime(0.015 + stir * 0.32, t, 0.1);
            wind.frequency.setTargetAtTime(700 + (1 - py / innerHeight) * 2600, t, 0.15);
            pan?.pan.setTargetAtTime(clamp((px / innerWidth) * 2 - 1, -1, 1) * 0.8, t, 0.15);
            requestAnimationFrame(steer);
        };

        const set = (next) => {
            if (!ctx) build();
            on = next;
            ctx.resume();
            master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, on ? 0.9 : 0.35);
            btn.classList.toggle('on', on);
            btn.setAttribute('aria-pressed', String(on));
            try { localStorage.setItem('vh-sound', on ? '1' : '0'); } catch (e) {}
            if (on) requestAnimationFrame(steer);
        };

        btn.addEventListener('click', () => set(!on));

        let wanted = false;
        try { wanted = localStorage.getItem('vh-sound') === '1'; } catch (e) {}
        if (wanted) {
            const wake = (e) => {
                if (e.target.closest?.('#sound')) return;
                removeEventListener('pointerdown', wake);
                if (!on) set(true);
            };
            addEventListener('pointerdown', wake);
        }
    }
}
