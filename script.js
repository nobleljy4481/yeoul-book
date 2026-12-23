(function () {
  var TOTAL = 86;
  var RATIO = 419.53 / 595.28;
  var ZMAX = 4;
  var book = document.getElementById('book');
  var stage = document.getElementById('stage');
  var slotL = document.getElementById('slotL');
  var slotR = document.getElementById('slotR');
  var flipper = document.getElementById('flipper');
  var front = flipper.querySelector('.front');
  var back = flipper.querySelector('.back');
  var prevBtn = document.getElementById('prev');
  var nextBtn = document.getElementById('next');
  var zin = document.getElementById('zin');
  var zout = document.getElementById('zout');
  var zreset = document.getElementById('zreset');

  var spread = true;   // true: 양면 보기, false: 한 장 보기
  var views = [];      // 각 보기 = {l: 왼쪽 쪽번호|null, r: 오른쪽 쪽번호|null}
  var cur = 0;
  var busy = false;
  var z = 1;           // 확대 배율
  var panX = 0, panY = 0;
  var pw = 0, ph = 0;  // 현재(확대 반영) 쪽 크기

  function src(n) { return 'pages/p-' + (n < 10 ? '0' : '') + n + '.jpg'; }
  function img(n) { return n ? '<img src="' + src(n) + '" draggable="false" alt="' + n + '쪽">' : ''; }

  function buildViews() {
    views = [];
    if (spread) {
      views.push({ l: null, r: 1 });                       // 표지: 한 쪽만
      for (var p = 2; p <= TOTAL; p += 2) {
        views.push({ l: p, r: p + 1 <= TOTAL ? p + 1 : null }); // 마지막 쪽이 짝수면 혼자
      }
    } else {
      for (var q = 1; q <= TOTAL; q++) views.push({ l: null, r: q });
    }
  }

  function viewOfPage(n) {
    for (var i = 0; i < views.length; i++) if (views[i].l === n || views[i].r === n) return i;
    return 0;
  }

  function offsetX(v) {
    // 양면 보기에서 한 쪽만 있는 장은 가운데로 이동
    if (!spread) return 0;
    if (v.l === null) return -Math.round(pw / 2);
    if (v.r === null) return Math.round(pw / 2);
    return 0;
  }

  function contentW(v) {
    return (spread && v.l && v.r) ? pw * 2 : pw;
  }

  function clampPan() {
    var v = views[cur];
    var mx = Math.max(0, (contentW(v) - window.innerWidth) / 2);
    var my = Math.max(0, (ph - window.innerHeight) / 2);
    panX = Math.max(-mx, Math.min(mx, panX));
    panY = Math.max(-my, Math.min(my, panY));
  }

  function applyTransform() {
    var v = views[cur];
    clampPan();
    book.style.transform = 'translate(' + (offsetX(v) + Math.round(panX)) + 'px,' + Math.round(panY) + 'px)';
  }

  function render() {
    var v = views[cur];
    book.className = (spread ? '' : 'single') + (z > 1 ? ' free' : '');
    applyTransform();
    slotL.innerHTML = img(v.l);
    slotR.className = 'slot';
    slotR.innerHTML = img(v.r);
    prevBtn.disabled = cur === 0;
    nextBtn.disabled = cur === views.length - 1;
    zout.disabled = z <= 1;
    zreset.disabled = z <= 1;
    zin.disabled = z >= ZMAX;
    stage.className = z > 1 ? 'zoomed' : '';
    preload();
  }

  function preload() {
    [cur - 1, cur + 1, cur + 2].forEach(function (i) {
      if (i < 0 || i >= views.length) return;
      [views[i].l, views[i].r].forEach(function (n) { if (n) new Image().src = src(n); });
    });
  }

  function size() {
    var w = window.innerWidth, h = window.innerHeight;
    var cols = spread ? 2 : 1;
    var bh = Math.floor(Math.min(h * 0.98, (w * 0.98) / cols / RATIO));
    var bw = Math.floor(bh * RATIO);
    bh = Math.floor(bw / RATIO);
    pw = bw * z; ph = bh * z;
    document.documentElement.style.setProperty('--ph', ph + 'px');
    document.documentElement.style.setProperty('--pw', pw + 'px');
  }

  function layout() {
    var wasPage = views.length ? (views[cur].r || views[cur].l) : 1;
    spread = window.innerWidth / window.innerHeight >= 1.1;
    buildViews();
    cur = viewOfPage(wasPage);
    size();
    render();
  }

  // 확대: 배율을 바꾸고, (dx, dy) 지점(화면 중앙 기준)이 제자리에 있도록 이동
  function zoomTo(nz, dx, dy) {
    nz = Math.max(1, Math.min(ZMAX, nz));
    if (nz === z || busy) return;
    var r = nz / z;
    panX = dx - (dx - panX) * r;
    panY = dy - (dy - panY) * r;
    z = nz;
    if (z === 1) { panX = 0; panY = 0; }
    size();
    render();
  }

  function go(dir) {
    var to = cur + dir;
    if (busy || to < 0 || to >= views.length) return;
    busy = true;
    var a = views[cur], b = views[to];
    panX = 0; panY = 0;

    if (!spread) {
      var cls = dir > 0 ? 'out-l' : 'out-r';
      slotR.classList.add(cls);
      setTimeout(function () {
        cur = to; render();
        slotR.classList.add(dir > 0 ? 'out-r' : 'out-l');
        void slotR.offsetWidth;
        slotR.classList.remove('out-r', 'out-l');
        busy = false;
      }, 330);
      return;
    }

    // 양면 보기: 책장 넘기기
    cur = to;            // 위치 계산을 새 장 기준으로
    applyTransform();
    cur = to - dir;
    flipper.className = 'run ' + (dir > 0 ? 'fwd' : 'bwd');
    if (dir > 0) {
      slotR.innerHTML = img(b.r);
      front.innerHTML = img(a.r);
      back.innerHTML = img(b.l);
    } else {
      slotL.innerHTML = img(b.l);
      front.innerHTML = img(a.l);
      back.innerHTML = img(b.r);
    }
    void flipper.offsetWidth;
    flipper.classList.add('go');
    setTimeout(function () {
      cur = to;
      render();
      flipper.className = '';
      front.innerHTML = back.innerHTML = '';
      busy = false;
    }, 720);
  }

  prevBtn.addEventListener('click', function () { go(-1); });
  nextBtn.addEventListener('click', function () { go(1); });
  zin.addEventListener('click', function () { zoomTo(z * 1.5, 0, 0); });
  zout.addEventListener('click', function () { zoomTo(z / 1.5, 0, 0); });
  zreset.addEventListener('click', function () { zoomTo(1, 0, 0); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') go(1);
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
    if (e.key === '+' || e.key === '=') zoomTo(z * 1.5, 0, 0);
    if (e.key === '-') zoomTo(z / 1.5, 0, 0);
    if (e.key === '0') zoomTo(1, 0, 0);
  });

  // 마우스 휠: 커서 위치를 중심으로 확대/축소
  stage.addEventListener('wheel', function (e) {
    e.preventDefault();
    var dx = e.clientX - window.innerWidth / 2;
    var dy = e.clientY - window.innerHeight / 2;
    zoomTo(z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), dx, dy);
  }, { passive: false });

  // 포인터(마우스·터치): 한 손가락/마우스 드래그 = 이동(확대 시)·넘기기(원래 크기), 두 손가락 = 핀치 확대
  var ptrs = {};
  var startX = 0, startY = 0, moved = false, pinchDist = 0;

  function count() { return Object.keys(ptrs).length; }

  stage.addEventListener('pointerdown', function (e) {
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    stage.setPointerCapture(e.pointerId);
    if (count() === 1) { startX = e.clientX; startY = e.clientY; moved = false; }
    if (count() === 2) {
      var k = Object.keys(ptrs);
      pinchDist = Math.hypot(ptrs[k[0]].x - ptrs[k[1]].x, ptrs[k[0]].y - ptrs[k[1]].y);
    }
  });

  stage.addEventListener('pointermove', function (e) {
    var p = ptrs[e.pointerId];
    if (!p) return;
    var prevX = p.x, prevY = p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (count() === 2) {
      var k = Object.keys(ptrs);
      var d = Math.hypot(ptrs[k[0]].x - ptrs[k[1]].x, ptrs[k[0]].y - ptrs[k[1]].y);
      var mx = (ptrs[k[0]].x + ptrs[k[1]].x) / 2 - window.innerWidth / 2;
      var my = (ptrs[k[0]].y + ptrs[k[1]].y) / 2 - window.innerHeight / 2;
      if (pinchDist > 0) zoomTo(z * d / pinchDist, mx, my);
      pinchDist = d;
      moved = true;
      return;
    }
    if (Math.abs(e.clientX - startX) > 5 || Math.abs(e.clientY - startY) > 5) moved = true;
    if (z > 1 && count() === 1) {
      panX += e.clientX - prevX;
      panY += e.clientY - prevY;
      applyTransform();
    }
  });

  function endPtr(e) {
    var p = ptrs[e.pointerId];
    if (!p) return;
    var wasSingle = count() === 1;
    delete ptrs[e.pointerId];
    if (wasSingle && z === 1 && e.type === 'pointerup') {
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - startY)) go(dx < 0 ? 1 : -1);
    }
    pinchDist = 0;
  }
  stage.addEventListener('pointerup', endPtr);
  stage.addEventListener('pointercancel', endPtr);

  window.addEventListener('resize', function () { if (!busy) layout(); });
  layout();
})();
