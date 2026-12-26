/* 이룸마케팅 — 이미지 클릭 확대(라이트박스)
   대상: img.col-zoom (칼럼 본문 이미지), image-slot.col-zoom (메인 실제후기 카드).
   외부 라이브러리 없이 동작. */
(function () {
  'use strict';

  var SELECTOR = 'img.col-zoom, image-slot.col-zoom';
  var MIN_SCALE = 1;
  var MAX_SCALE = 3;
  var STEP = 0.25;

  var box, stage, imgEl, scale = 1, baseW = 0, lastFocus = null, built = false;

  function build() {
    if (built) return;
    built = true;

    box = document.createElement('div');
    box.className = 'col-lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '이미지 확대 보기');
    box.innerHTML =
      '<div class="col-lightbox-stage" data-backdrop></div>' +
      '<div class="col-lightbox-bar">' +
        '<span class="col-lightbox-hint">이미지를 누르면 확대 / 원래 크기</span>' +
        '<button type="button" class="col-lightbox-close" aria-label="확대 보기 닫기">×</button>' +
      '</div>' +
      '<div class="col-lightbox-tools" role="group" aria-label="확대 비율">' +
        '<button type="button" data-zoom="out" aria-label="축소">−</button>' +
        '<button type="button" data-zoom="reset" aria-label="화면에 맞추기">맞춤</button>' +
        '<button type="button" data-zoom="in" aria-label="확대">+</button>' +
      '</div>';

    document.body.appendChild(box);

    stage = box.querySelector('.col-lightbox-stage');
    imgEl = document.createElement('img');
    imgEl.className = 'col-lightbox-img';
    imgEl.alt = '';
    imgEl.draggable = false;
    imgEl.addEventListener('load', function () {
      if (!box.classList.contains('is-open')) return;
      setBaseWidth();
      applyScale();
    });
    stage.appendChild(imgEl);

    box.querySelector('.col-lightbox-close').addEventListener('click', close);

    stage.addEventListener('click', function (e) {
      if (e.target === stage) close();
    });

    imgEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (scale > MIN_SCALE) {
        setScale(MIN_SCALE);
      } else {
        setScale(2, e);
      }
    });

    box.querySelector('.col-lightbox-tools').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-zoom]') : null;
      if (!btn) return;
      var z = btn.getAttribute('data-zoom');
      if (z === 'in') setScale(scale + STEP);
      else if (z === 'out') setScale(scale - STEP);
      else setScale(MIN_SCALE);
    });

    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('is-open')) return;
      if (e.key === 'Escape' || e.key === 'Esc') {
        close();
      } else if (e.key === '+' || e.key === '=') {
        setScale(scale + STEP);
      } else if (e.key === '-') {
        setScale(scale - STEP);
      } else if (e.key === '0') {
        setScale(MIN_SCALE);
      }
    });

    window.addEventListener('resize', function () {
      if (!box.classList.contains('is-open')) return;
      var prevBase = baseW;
      setBaseWidth();
      if (baseW !== prevBase) applyScale();
    });
  }

  function setBaseWidth() {
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var nat = imgEl.naturalWidth || 800;
    if (vw < 768) {
      // 모바일: 화면 폭에 꽉 차게 (세로로 긴 캡처는 세로 스크롤)
      baseW = Math.round(vw * 0.94);
    } else {
      // PC: 원본 크기 기준, 너무 작은 캡처는 최대 2배까지 키우고 화면 폭 안으로 제한
      var grown = Math.min(Math.max(nat, 560), nat * 2);
      baseW = Math.round(Math.min(grown, vw * 0.92, 1400));
    }
  }

  function applyScale() {
    if (!baseW) return;
    imgEl.style.width = Math.round(baseW * scale) + 'px';
  }

  function setScale(next, clickEvent) {
    var s = Math.max(MIN_SCALE, Math.min(MAX_SCALE, Math.round(next * 100) / 100));
    if (s === scale) return;

    // 확대/축소 전후로 보고 있던 지점(클릭 위치 또는 화면 중심)을 유지
    var oldW = Math.max(1, baseW * scale);
    var oldH = Math.max(1, imgEl.offsetHeight || 1);
    var rx = (stage.scrollLeft + stage.clientWidth / 2) / oldW;
    var ry = (stage.scrollTop + stage.clientHeight / 2) / oldH;
    if (clickEvent && clickEvent.clientX != null) {
      var rect = imgEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        rx = (clickEvent.clientX - rect.left) / rect.width;
        ry = (clickEvent.clientY - rect.top) / rect.height;
      }
    }

    scale = s;
    applyScale();

    var newW = baseW * scale;
    var newH = imgEl.offsetHeight || 1;
    if (scale === MIN_SCALE) {
      stage.scrollLeft = 0;
      stage.scrollTop = 0;
    } else {
      stage.scrollLeft = Math.max(0, newW * rx - stage.clientWidth / 2);
      stage.scrollTop = Math.max(0, newH * ry - stage.clientHeight / 2);
    }
  }

  function open(src, alt, trigger) {
    build();
    lastFocus = trigger || null;
    scale = MIN_SCALE;
    baseW = 0;
    imgEl.style.width = '';
    imgEl.alt = alt || '';
    imgEl.src = src;
    box.classList.add('is-open');
    document.body.classList.add('col-lightbox-open');
    stage.scrollTop = 0;
    stage.scrollLeft = 0;
    if (imgEl.complete && imgEl.naturalWidth) {
      setBaseWidth();
      applyScale();
    }
    var closeBtn = box.querySelector('.col-lightbox-close');
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    if (!box || !box.classList.contains('is-open')) return;
    box.classList.remove('is-open');
    document.body.classList.remove('col-lightbox-open');
    imgEl.removeAttribute('src');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  // 일반 <img> 또는 <image-slot>(shadow DOM 안의 이미지)에서 원본 주소·설명을 꺼낸다.
  function sourceOf(el) {
    if (el.tagName === 'IMG') {
      return { src: el.currentSrc || el.src, alt: el.alt || '' };
    }
    var inner = el.shadowRoot && el.shadowRoot.querySelector('img[part="image"]');
    var src = (inner && (inner.currentSrc || inner.src)) || el.getAttribute('src') || '';
    if (src && src.charAt(0) !== '/' && !/^https?:/i.test(src)) {
      src = new URL(src, document.baseURI).href;
    }
    return { src: src, alt: el.getAttribute('alt') || '' };
  }

  function fromControl(e) {
    var path = e.composedPath ? e.composedPath() : [];
    for (var i = 0; i < path.length; i++) {
      var n = path[i];
      if (!n || !n.tagName) continue;
      if (n.tagName === 'BUTTON' || (n.getAttribute && n.getAttribute('data-act'))) return true;
    }
    return false;
  }

  function init() {
    var imgs = Array.prototype.slice.call(document.querySelectorAll(SELECTOR));
    imgs.forEach(function (img) {
      var info = sourceOf(img);
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', (info.alt ? info.alt + ' ' : '') + '확대 보기');
      img.addEventListener('click', function (e) {
        if (fromControl(e)) return;
        var cur = sourceOf(img);
        if (!cur.src) return;
        open(cur.src, cur.alt, img);
      });
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          var cur = sourceOf(img);
          if (!cur.src) return;
          open(cur.src, cur.alt, img);
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
