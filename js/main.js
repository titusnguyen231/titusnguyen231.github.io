/* =========================================================
   Titus Nguyen — main.js
   1. Tiện ích chung
   2. Chuyển ngôn ngữ VI / EN và theme Sáng / Tối
   3. Thanh cuộn "người leo dây"
   4. Hiệu ứng nền (canvas)
   ========================================================= */

/* ---------- 1. Tiện ích chung ---------- */
const root = document.documentElement;
const $ = id => document.getElementById(id);

// localStorage có thể bị chặn (chế độ riêng tư), nên bọc try/catch
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

/* ---------- 2. Ngôn ngữ & theme ---------- */
const isDark = () => root.dataset.theme
  ? root.dataset.theme === 'dark'
  : matchMedia('(prefers-color-scheme:dark)').matches;

if (get('theme')) root.dataset.theme = get('theme');

// Mỗi phần tử có data-en: lưu bản tiếng Việt vào data-vi để đổi qua lại
const els = [...document.querySelectorAll('[data-en]')];
els.forEach(e => e.dataset.vi = e.innerHTML);

let lang = get('lang') === 'en' ? 'en' : 'vi';

function apply() {
  els.forEach(e => e.innerHTML = e.dataset[lang]);
  root.lang = lang;
  $('lang').textContent = lang === 'vi' ? 'EN' : 'VI';
  $('theme').textContent = (isDark() ? '☀ ' : '☾ ') +
    (isDark() ? (lang === 'vi' ? 'Sáng' : 'Light') : (lang === 'vi' ? 'Tối' : 'Dark'));
}

$('lang').onclick = () => {
  lang = lang === 'vi' ? 'en' : 'vi';
  put('lang', lang);
  apply();
  railLabels();
};

$('theme').onclick = () => {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  put('theme', root.dataset.theme);
  apply();
  draw();
};

/* ---------- 3. Thanh cuộn "người leo dây" ---------- */
const rail = $('rail');
const stops = [document.querySelector('header'), ...document.querySelectorAll('main section')];
const GAP = 44, PAD = 14;

const name = k => {
  const h = stops[k].querySelector('h2');
  return h ? h.textContent : (lang === 'vi' ? 'Đầu trang' : 'Top');
};

rail.style.height = (stops.length - 1) * GAP + PAD * 2 + 'px';

// Khi bấm chấm / menu: "khóa" robot ở mục đã chọn.
// Lý do: mục cuối ngắn, trang chạm đáy trước khi mục lên được đầu màn hình,
// nếu tính theo vị trí cuộn thì robot sẽ đứng sai mục.
let locked = null;
function goTo(k) {
  locked = k;
  setActive(k);
}
// Người dùng tự cuộn (lăn chuột, chạm, phím, kéo thanh cuộn) → mở khóa
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(ev =>
  addEventListener(ev, () => { locked = null; }, { passive: true, capture: true }));

// Mỗi mục một chấm, bấm vào để cuộn tới
stops.forEach((s, k) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'stop';
  b.style.top = (PAD + k * GAP) + 'px';
  b.onclick = () => {
    goTo(k);
    s.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  rail.appendChild(b);
});

// Link trên menu (#gioi-thieu, #du-an...) cũng khóa robot đúng mục
document.querySelectorAll('a[href^="#"]').forEach(a => {
  const k = stops.findIndex(s => '#' + s.id === a.getAttribute('href'));
  if (k >= 0) a.addEventListener('click', () => goTo(k));
});

// Nhân vật robot leo dây
const climber = document.createElement('div');
climber.id = 'climber';
climber.innerHTML = '<span id="clabel"></span><svg viewBox="0 0 44 46" aria-hidden="true"><g fill="#fafcff" stroke="#c3d0e8" stroke-width="1.4"><ellipse cx="7.5" cy="34" rx="4.4" ry="8" transform="rotate(16 7.5 34)"/><ellipse cx="36.5" cy="34" rx="4.4" ry="8" transform="rotate(-16 36.5 34)"/><path d="M22 23.5c7.1 0 11.6 5 11.6 10.6S28.6 44.6 22 44.6 10.4 39.7 10.4 34.1 14.9 23.5 22 23.5z"/><rect x="1.8" y="10" width="6.2" height="9.2" rx="3.1"/><rect x="36" y="10" width="6.2" height="9.2" rx="3.1"/><rect x="5" y="2" width="34" height="23" rx="10.5"/></g><rect x="9.5" y="5.6" width="25" height="15.8" rx="7.4" fill="#18344b"/><g fill="none" stroke="#56e1d4" stroke-linecap="round"><path d="M15.2 13.2q2.3-3.2 4.6 0M24.2 13.2q2.3-3.2 4.6 0" stroke-width="2.7"/><path d="M19.4 16.6q2.6 2.5 5.2 0" stroke-width="2.2"/><path d="M14.8 38.6c4.7 2.1 9.7 2.1 14.4 0" stroke-width="1.4"/></g></svg>';
rail.appendChild(climber);

let cur = -1, tmr;

function railLabels() {
  rail.querySelectorAll('.stop').forEach((b, k) => b.setAttribute('aria-label', name(k)));
  if (cur >= 0) $('clabel').textContent = name(cur);
}

// Tính robot đang ở mục nào dựa trên vị trí cuộn
function scrolled() {
  if (locked !== null) return; // đang đi tới mục vừa bấm

  // Mốc kích hoạt: bình thường ở 40% màn hình.
  // Khi còn < 60% màn hình nữa là chạm đáy, mốc trượt dần xuống đáy màn hình,
  // để các mục ngắn cuối trang mỗi mục có một quãng cuộn riêng (không nhảy 2 chấm)
  // và lúc chạm đáy thì chắc chắn tới mục cuối.
  const H = innerHeight;
  const remaining = document.documentElement.scrollHeight - scrollY - H;
  const mark = H * .4 + Math.max(0, H * .6 - remaining);

  let i = 0;
  stops.forEach((s, k) => { if (s.getBoundingClientRect().top <= mark) i = k; });
  setActive(i);
}

// Đưa robot tới chấm thứ i
function setActive(i) {
  if (i === cur) return;

  cur = i;
  climber.style.top = (PAD + i * GAP) + 'px';
  rail.querySelectorAll('.stop').forEach((b, k) => b.classList.toggle('on', k <= i));
  $('clabel').textContent = name(i);

  climber.classList.add('moving');
  clearTimeout(tmr);
  tmr = setTimeout(() => climber.classList.remove('moving'), 620);
}

addEventListener('scroll', scrolled, { passive: true });

/* ---------- 4. Hiệu ứng nền: các chấm nối với nhau ---------- */
const cv = $('bg');
const c = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let W, H, pts = [];

function size() {
  const d = devicePixelRatio || 1;
  W = innerWidth;
  H = innerHeight;
  cv.width = W * d;
  cv.height = H * d;
  c.setTransform(d, 0, 0, d, 0, 0);
  pts = Array.from({ length: Math.min(80, Math.round(W * H / 16000)) }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    u: (Math.random() - .5) * .35,
    v: (Math.random() - .5) * .35,
  }));
  draw();
  scrolled();
}

function draw() {
  c.clearRect(0, 0, W, H);
  c.strokeStyle = c.fillStyle = getComputedStyle(root).getPropertyValue('--accent');
  pts.forEach((a, i) => {
    c.globalAlpha = .45;
    c.beginPath();
    c.arc(a.x, a.y, 1.8, 0, 7);
    c.fill();
    for (const b of pts.slice(i + 1)) {
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 130) {
        c.globalAlpha = (1 - d / 130) * .25;
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
    }
  });
  c.globalAlpha = 1;
}

function loop() {
  pts.forEach(p => {
    p.x += p.u;
    p.y += p.v;
    if (p.x < 0 || p.x > W) p.u *= -1;
    if (p.y < 0 || p.y > H) p.v *= -1;
  });
  draw();
  requestAnimationFrame(loop);
}

/* ---------- Khởi động ---------- */
addEventListener('resize', size);
apply();
railLabels();
size();
if (!still) loop();
