/* 구리센트럴병원 리뉴얼 시안(데모) — main.js */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var ICO = function (name, cls) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  };

  /* =========================================================
     1. Announcement strip (dismissible)
     ========================================================= */
  var announce = $('#announce');
  try {
    if (announce && sessionStorage.getItem('guri-demo-announce') === 'closed') {
      announce.classList.add('is-hidden');
    }
  } catch (e) { /* storage unavailable */ }
  var announceClose = $('#announceClose');
  if (announceClose && announce) {
    announceClose.addEventListener('click', function () {
      announce.classList.add('is-hidden');
      try { sessionStorage.setItem('guri-demo-announce', 'closed'); } catch (e) {}
    });
  }

  /* =========================================================
     2. Header scroll state + mobile drawer
     ========================================================= */
  var header = $('#siteHeader');
  var onScrollHeader = function () {
    if (!header) return;
    if (window.scrollY > 8) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  };
  onScrollHeader();
  window.addEventListener('scroll', onScrollHeader, { passive: true });

  var drawer = $('#drawer');
  var drawerOverlay = $('#drawerOverlay');
  var menuBtn = $('#menuBtn');
  var drawerClose = $('#drawerClose');

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    if (drawerOverlay) drawerOverlay.hidden = false;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('drawer-open');
    if (drawerClose) drawerClose.focus();
  }
  function closeDrawer(restoreFocus) {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    if (drawerOverlay) drawerOverlay.hidden = true;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('drawer-open');
    if (restoreFocus && menuBtn) menuBtn.focus();
  }
  if (menuBtn) menuBtn.addEventListener('click', openDrawer);
  if (drawerClose) drawerClose.addEventListener('click', function () { closeDrawer(true); });
  if (drawerOverlay) drawerOverlay.addEventListener('click', function () { closeDrawer(true); });
  if (drawer) {
    $$('a', drawer).forEach(function (a) {
      a.addEventListener('click', function () { closeDrawer(false); });
    });
  }

  /* =========================================================
     3. Live hours status (Asia/Seoul)
     ========================================================= */
  /* 공휴일: 병원 공지(12월 외래 진료안내) 기준으로 확인된 날짜만 표시 */
  var HOLIDAYS = {
    '2026-12-25': '크리스마스',
    '2027-01-01': '신정'
  };
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function getKstNow() {
    var parts = {};
    try {
      var fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short'
      });
      fmt.formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
      var wdMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      var hh = parseInt(parts.hour, 10);
      if (hh === 24) hh = 0;
      return {
        y: parseInt(parts.year, 10), m: parseInt(parts.month, 10), d: parseInt(parts.day, 10),
        hh: hh, mm: parseInt(parts.minute, 10), wd: wdMap[parts.weekday]
      };
    } catch (e) {
      /* fallback: local clock */
      var now = new Date();
      return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate(), hh: now.getHours(), mm: now.getMinutes(), wd: now.getDay() };
    }
  }

  function computeStatus(k) {
    var key = k.y + '-' + pad2(k.m) + '-' + pad2(k.d);
    var mins = k.hh * 60 + k.mm;
    var nightOpen = '1층 야간진료실은 24시간 운영 중';
    if (HOLIDAYS[key]) {
      return {
        state: 'closed', badge: '공휴일 · 외래 휴진',
        headline: HOLIDAYS[key] + '은 외래 휴진, 1층 야간진료실은 24시간 운영합니다.',
        sub: '응급·야간진료는 1층에서 정상 운영합니다.',
        short: '오늘은 ' + HOLIDAYS[key] + ' 공휴일 외래 휴진 · ' + nightOpen,
        note: '오늘은 ' + HOLIDAYS[key] + '로 외래 진료를 쉬고, 응급·야간진료는 1층에서 정상 운영합니다.',
        today: ['sun', 'holiday']
      };
    }
    if (k.wd === 0) {
      return {
        state: 'closed', badge: '일요일 · 외래 휴진',
        headline: '일요일은 외래 휴진, 1층 야간진료실은 24시간 운영합니다.',
        sub: '일요일·공휴일 외래 진료는 쉽니다. 응급·야간 진료는 본관 1층에서 받을 수 있습니다.',
        short: '지금은 일요일 외래 휴진 · ' + nightOpen,
        note: '오늘은 일요일로 외래 휴진입니다. 야간진료 031-510-1119로 문의하세요.',
        today: ['sun', 'holiday']
      };
    }
    if (k.wd === 6) {
      if (mins < 9 * 60) {
        return { state: 'closed', badge: '진료 시작 전', headline: '토요일 외래는 오전 9시에 시작합니다.', sub: '토요일 외래 09:00–13:00 · 점심시간 없이 진료합니다.', short: '오늘 토요일 외래는 09:00에 시작 · ' + nightOpen, note: '토요일 외래는 09:00–13:00 운영합니다.', today: ['sat'] };
      }
      if (mins < 13 * 60) {
        return { state: 'open', badge: '진료 중', headline: '지금은 토요일 외래 진료 중입니다.', sub: '토요일 외래 09:00–13:00 · 점심시간 없이 진료합니다.', short: '지금은 토요일 외래 진료 중 · ' + nightOpen, note: '토요일 외래는 13:00에 마감합니다. 야간진료실은 24시간 운영합니다.', today: ['sat'] };
      }
      return { state: 'closed', badge: '오늘 외래 진료 마감', headline: '토요일 외래 진료가 마감되었습니다.', sub: '토요일 외래는 13:00에 마감합니다. 야간진료실은 24시간 운영합니다.', short: '오늘 토요일 외래 마감 · ' + nightOpen, note: '야간진료 031-510-1119로 문의하세요.', today: ['sat'] };
    }
    /* 평일 */
    if (mins < 9 * 60) {
      return { state: 'closed', badge: '진료 시작 전', headline: '평일 외래는 오전 9시에 시작합니다.', sub: '평일 외래 09:00–18:00 · 점심시간 13:00–14:00', short: '오늘 외래는 09:00에 시작 · ' + nightOpen, note: '평일 외래는 09:00–18:00 운영합니다.', today: ['weekday'] };
    }
    if (mins < 13 * 60) {
      return { state: 'open', badge: '진료 중', headline: '지금은 외래 진료 중입니다.', sub: '평일 외래 09:00–18:00 · 점심시간 13:00–14:00', short: '지금은 진료 중 · ' + nightOpen, note: '점심시간은 13:00–14:00입니다.', today: ['weekday'] };
    }
    if (mins < 14 * 60) {
      return { state: 'lunch', badge: '점심시간', headline: '지금은 점심시간입니다.', sub: '점심시간 13:00–14:00 · 오후 2시에 진료를 재개합니다.', short: '지금은 점심시간 · ' + nightOpen, note: '오후 2시부터 오후 6시까지 외래 진료를 이어갑니다.', today: ['weekday'] };
    }
    if (mins < 18 * 60) {
      return { state: 'open', badge: '진료 중', headline: '지금은 외래 진료 중입니다.', sub: '평일 외래 09:00–18:00 · 야간진료실은 24시간 운영합니다.', short: '지금은 진료 중 · ' + nightOpen, note: '오후 6시까지 외래 진료를 합니다.', today: ['weekday'] };
    }
    return { state: 'closed', badge: '오늘 외래 진료 마감', headline: '오늘 외래 진료가 마감되었습니다.', sub: '평일 외래는 18:00에 마감합니다. 야간진료실은 24시간 운영합니다.', short: '오늘 외래 마감 · ' + nightOpen, note: '야간진료 031-510-1119로 문의하세요.', today: ['weekday'] };
  }

  function setDot(dotEl, state) {
    if (!dotEl) return;
    dotEl.classList.remove('is-open', 'is-lunch', 'is-closed');
    dotEl.classList.add('is-' + state);
  }

  function updateStatus() {
    var k = getKstNow();
    var s = computeStatus(k);
    var dateLabel = k.m + '월 ' + k.d + '일 (' + WEEKDAYS[k.wd] + ')';
    var clockLabel = dateLabel + ' ' + pad2(k.hh) + ':' + pad2(k.mm) + ' 기준';

    /* hero */
    var heroDate = $('#heroDate');
    if (heroDate) heroDate.textContent = dateLabel;
    var heroBadgeText = $('#heroBadgeText');
    if (heroBadgeText) heroBadgeText.textContent = s.badge;
    setDot($('#heroBadgeDot'), s.state);
    var heroLine = $('#heroStatusLine');
    if (heroLine) heroLine.textContent = s.short;
    setDot($('#heroStatusDot'), s.state);
    var heroNote = $('#heroCardNote');
    if (heroNote) heroNote.textContent = s.note;

    /* hours section */
    var hb = $('#hoursBadgeText');
    if (hb) hb.textContent = s.badge;
    setDot($('#hoursBadgeDot'), s.state);
    var hc = $('#hoursClock');
    if (hc) hc.textContent = clockLabel;
    var hl = $('#hoursHeadline');
    if (hl) hl.textContent = s.headline;
    var hs = $('#hoursSub');
    if (hs) hs.textContent = s.sub;

    /* highlight today */
    $$('.hero-hours-row').forEach(function (row) {
      var day = row.getAttribute('data-day');
      row.classList.toggle('is-today', day === 'night' ? false : s.today.indexOf(day) !== -1);
    });
    $$('.hours-table tbody tr').forEach(function (row) {
      var days = (row.getAttribute('data-days') || '').split(' ');
      var isToday = days.some(function (d) { return s.today.indexOf(d) !== -1; });
      row.classList.toggle('is-today', isToday);
    });

    /* 문서 데이터 속성(검증용) */
    document.documentElement.setAttribute('data-status', s.state);
    document.documentElement.setAttribute('data-kst-date', k.y + '-' + pad2(k.m) + '-' + pad2(k.d));
  }
  updateStatus();
  window.setInterval(updateStatus, 30000);

  /* =========================================================
     4. Symptom finder — bottom sheet (mobile) / curtain panel (desktop)
     ========================================================= */
  var SYMPTOMS = {
    head: {
      title: '머리 / 뇌', sub: '두통, 어지러움',
      depts: [{ id: 'dept-neuro', name: '신경외과', clinic: true }],
      doctors: ['jo-seongdae'],
      items: ['만성 두통 · 편두통', '어지럼증 · 이석증', '뇌혈관 질환 검사'],
      go: '#dept-neuro', goLabel: '상세 진료과 바로가기',
      tel: '0315100070', telLabel: '대표전화 031-510-0070'
    },
    neck: {
      title: '목 / 어깨', sub: '디스크, 오십견',
      depts: [{ id: 'dept-neuro', name: '신경외과', clinic: true }, { id: 'dept-ortho', name: '정형외과', clinic: true }],
      doctors: ['jo-seongdae', 'jin-hyeongi'],
      items: ['목 디스크', '오십견 · 회전근개', '신경차단술 · 도수치료'],
      go: '#dept-neuro', goLabel: '상세 진료과 바로가기',
      tel: '0315100070', telLabel: '대표전화 031-510-0070'
    },
    chest: {
      title: '가슴 / 호흡기', sub: '기침, 가슴통증',
      depts: [{ id: 'dept-internal', name: '내과', clinic: true }],
      doctors: ['kim-hyoseon', 'yun-seonbin'],
      items: ['감기 · 독감 · 폐렴', '천식 · 만성폐쇄성폐질환', '고혈압 · 심장 초음파'],
      go: '#dept-internal', goLabel: '상세 진료과 바로가기',
      tel: '0315100070', telLabel: '대표전화 031-510-0070'
    },
    waist: {
      title: '허리 / 척추', sub: '요통, 디스크',
      depts: [{ id: 'dept-neuro', name: '신경외과', clinic: true }, { id: 'dept-ortho', name: '정형외과', clinic: true }],
      doctors: ['jo-seongdae', 'jin-hyeongi'],
      items: ['허리 디스크', '척추관 협착증', '도수 · 운동 치료'],
      go: '#dept-ortho', goLabel: '상세 진료과 바로가기',
      tel: '0315100070', telLabel: '대표전화 031-510-0070'
    },
    anus: {
      title: '항문 / 대장', sub: '치질, 대장질환',
      depts: [{ id: 'dept-surgery', name: '외과', clinic: true }],
      doctors: ['an-hun'],
      items: ['치질 · 항문 질환', '대장항문 질환', '복강경 · 일반외과 수술'],
      go: '#dept-surgery', goLabel: '상세 진료과 바로가기',
      tel: '0315100070', telLabel: '대표전화 031-510-0070'
    },
    stomach: {
      title: '복부 / 소화기', sub: '복통, 소화불량',
      depts: [{ id: 'dept-internal', name: '내과', clinic: true }, { id: 'dept-surgery', name: '외과', clinic: true }],
      doctors: ['kim-hyoseon', 'yun-seonbin', 'an-hun'],
      items: ['위 · 대장 수면내시경', '위염 · 역류성 식도염', '담낭 · 충수염'],
      go: '#dept-internal', goLabel: '상세 진료과 바로가기',
      tel: '0315100070', telLabel: '대표전화 031-510-0070'
    },
    joint: {
      title: '손발 / 관절', sub: '관절염, 골절',
      depts: [{ id: 'dept-ortho', name: '정형외과', clinic: true }],
      doctors: ['jin-hyeongi'],
      items: ['퇴행성 관절염', '인공관절 · 관절내시경', '골절 · 스포츠 손상'],
      go: '#dept-ortho', goLabel: '상세 진료과 바로가기',
      tel: '0315100070', telLabel: '대표전화 031-510-0070'
    },
    checkup: {
      title: '종합검진', sub: '정기검진, 암검진',
      depts: [{ id: 'checkup', name: '종합검진센터', clinic: false }],
      doctors: [],
      center: { name: '종합건강검진센터', desc: '국가건강검진(일반·암) · 종합정밀검진 · 남·여 특화검진' },
      items: ['국가건강검진 (일반 · 암)', '종합 정밀검진', '특화 검진 (남 · 여)'],
      note: '검진 예약·상담 · 검진센터 070-7712-4141~2',
      go: '#checkup', goLabel: '종합검진 프로그램 보기',
      tel: '07077124141', telLabel: '검진센터 070-7712-4141'
    }
  };

  var symReveal = $('#symptomReveal');
  var symPanel = $('#symPanel');
  var symBackdrop = $('#symBackdrop');
  var symResult = $('#symptomResult');
  var symClose = $('#symClose');
  var symptomPills = $$('.symptom-pill');
  var symOpen = false;
  var symCurrent = null;
  var symLastPill = null;
  var symMobileQuery = window.matchMedia('(max-width: 768px)');
  var symReduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function isMobileSheet() { return symMobileQuery.matches; }
  function prefersReducedMotion() { return symReduceQuery.matches; }

  function symDocCardHtml(id) {
    var d = DOCTORS[id];
    if (!d) return '';
    return '' +
      '<article class="sym-doc">' +
        '<span class="sym-doc-photo"><img src="' + d.img + '" alt="' + d.name + ' ' + d.role + '" width="96" height="96" loading="lazy" decoding="async"></span>' +
        '<div class="sym-doc-info">' +
          '<p class="sym-doc-name">' + d.name + ' <small>' + d.role + '</small></p>' +
          '<p class="sym-doc-role"><span class="sym-doc-role-chip">' + d.dept + '</span></p>' +
          '<p class="sym-doc-specialty">' + d.specialty + '</p>' +
        '</div>' +
        '<button class="sym-doc-link" type="button" data-doctor="' + id + '">약력 보기 ' + ICO('arrow') + '</button>' +
      '</article>';
  }

  function symContentHtml(key) {
    var s = SYMPTOMS[key];
    var deptPills = s.depts.map(function (d) {
      return '<span class="sym-dept-pill"><span class="sym-dept-pill-dot" aria-hidden="true"></span>' + d.name + (d.clinic ? ' 주간진료' : '') + '</span>';
    }).join('');
    var hasClinic = s.depts.some(function (d) { return d.clinic; });
    var noteHtml = '';
    if (hasClinic) {
      noteHtml = '<p class="sym-hours-note">' + ICO('clock') +
        '<span class="sym-hours-part">주간 외래 <strong class="num">평일 09:00–18:00 · 토요일 09:00–13:00</strong></span>' +
        '<span class="sym-hours-part"><span class="sym-hours-sep" aria-hidden="true">·</span>야간·공휴일은 본관 1층 야간진료실</span></p>';
    } else if (s.note) {
      noteHtml = '<p class="sym-hours-note">' + ICO('clipboard') + '<span>' + s.note + '</span></p>';
    }

    var html = '' +
      '<div class="sym-top">' +
        '<div class="sym-head">' +
          '<p class="sym-eyebrow">증상별 진료 안내</p>' +
          '<h4 class="sym-title" id="symPanelTitle">' + s.title + '</h4>' +
          '<p class="sym-sub">' + s.sub + '</p>' +
        '</div>' +
        '<div class="sym-depts" aria-label="관련 진료과">' + deptPills + '</div>' +
      '</div>' +
      noteHtml;

    if (s.doctors && s.doctors.length) {
      html += '<div class="sym-block">' +
        '<h5 class="sym-block-title">담당 전문의 <span class="sym-block-count">' + s.doctors.length + '인</span></h5>' +
        '<div class="sym-doc-list">' + s.doctors.map(symDocCardHtml).join('') + '</div>' +
      '</div>';
    } else if (s.center) {
      html += '<div class="sym-block">' +
        '<h5 class="sym-block-title">담당 센터</h5>' +
        '<div class="sym-center-card">' +
          '<span class="sym-center-icon">' + ICO('clipboard') + '</span>' +
          '<div><p class="sym-center-name">' + s.center.name + '</p><p class="sym-center-desc">' + s.center.desc + '</p></div>' +
        '</div>' +
      '</div>';
    }

    html += '<div class="sym-block">' +
      '<h5 class="sym-block-title">이런 경우 확인해 보세요</h5>' +
      '<ul class="sym-items">' + s.items.map(function (it) { return '<li>' + it + '</li>'; }).join('') + '</ul>' +
      '</div>';

    html += '<div class="sym-actions">' +
      '<a class="btn btn--navy sym-go" href="' + s.go + '" data-sym-go="' + s.go.replace('#', '') + '" data-sym-key="' + key + '">' + s.goLabel + ' ' + ICO('arrow') + '</a>' +
      '<a class="btn btn--outline-navy sym-tel" href="tel:' + s.tel + '">' + ICO('phone') + '<span>' + s.telLabel + '</span></a>' +
      '</div>';
    return html;
  }

  function setPillState(key) {
    symptomPills.forEach(function (p) {
      var on = p.getAttribute('data-sym') === key;
      p.classList.toggle('is-active', on);
      p.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function updateRelatedDepts(key) {
    var s = key ? SYMPTOMS[key] : null;
    $$('.dept-card').forEach(function (card) {
      var related = !!(s && s.depts.some(function (d) { return d.id === card.id; }));
      card.classList.toggle('is-related', related);
    });
  }

  function renderSym(key) {
    if (!symResult || !SYMPTOMS[key]) return;
    symResult.innerHTML = symContentHtml(key);
    symResult.classList.remove('is-enter');
    void symResult.offsetWidth;
    symResult.classList.add('is-enter');
  }

  function openSym(key, pill) {
    if (!symReveal || !SYMPTOMS[key]) return;
    symCurrent = key;
    if (pill) symLastPill = pill;
    renderSym(key);
    setPillState(key);
    updateRelatedDepts(key);
    document.documentElement.setAttribute('data-symptom', key);
    if (symOpen) return;
    symOpen = true;
    symReveal.removeAttribute('inert');
    symReveal.setAttribute('aria-hidden', 'false');
    if (symPanel) {
      symPanel.setAttribute('aria-modal', isMobileSheet() ? 'true' : 'false');
      symPanel.scrollTop = 0;
      symPanel.classList.remove('is-dragging');
      symPanel.style.transform = '';
    }
    if (isMobileSheet() && symBackdrop) symBackdrop.classList.add('is-open');
    if (isMobileSheet()) document.documentElement.classList.add('sym-lock');
    symReveal.classList.add('is-open');
    document.documentElement.setAttribute('data-sym-open', 'true');
    if (isMobileSheet()) {
      if (symClose) window.setTimeout(function () {
        if (!symOpen) return;
        try { symClose.focus({ preventScroll: true }); } catch (e) { symClose.focus(); }
      }, 80);
    } else {
      window.setTimeout(function () {
        if (!symOpen || !symReveal) return;
        var r = symReveal.getBoundingClientRect();
        if (r.top < 84 || r.top > window.innerHeight * 0.55) {
          window.scrollTo({ top: Math.max(0, window.scrollY + r.top - 96), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      }, 90);
    }
  }

  function closeSym(restoreFocus) {
    if (!symReveal) return;
    var wasOpen = symOpen;
    symOpen = false;
    symCurrent = null;
    setPillState(null);
    updateRelatedDepts(null);
    document.documentElement.removeAttribute('data-symptom');
    document.documentElement.removeAttribute('data-sym-open');
    if (!wasOpen) return;
    symReveal.setAttribute('aria-hidden', 'true');
    symReveal.setAttribute('inert', '');
    var panel = symPanel;
    var dragged = !!(panel && (panel.classList.contains('is-dragging') || panel.style.transform));
    var finish = function () {
      symReveal.classList.remove('is-open');
      if (symBackdrop) symBackdrop.classList.remove('is-open');
      document.documentElement.classList.remove('sym-lock');
      if (panel) { panel.setAttribute('aria-modal', 'false'); panel.scrollTop = 0; }
    };
    if (panel) {
      panel.classList.remove('is-dragging');
      if (dragged) {
        window.requestAnimationFrame(function () { panel.style.transform = ''; finish(); });
      } else {
        finish();
      }
    } else {
      finish();
    }
    var lastPill = restoreFocus ? symLastPill : null;
    symLastPill = null;
    if (lastPill) {
      try { lastPill.focus({ preventScroll: true }); } catch (e) { lastPill.focus(); }
    }
  }

  function goToDept(id, key) {
    var target = document.getElementById(id);
    if (!target) return;
    var mobile = isMobileSheet();
    closeSym(false);
    if (key && SYMPTOMS[key]) updateRelatedDepts(key);
    var run = function () {
      var block = target.classList.contains('dept-card') ? 'center' : 'start';
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: block });
      target.classList.remove('is-flash');
      void target.offsetWidth;
      target.classList.add('is-flash');
      window.setTimeout(function () { target.classList.remove('is-flash'); }, 2600);
    };
    if (mobile) {
      window.requestAnimationFrame(function () { window.requestAnimationFrame(run); });
    } else {
      window.setTimeout(run, prefersReducedMotion() ? 0 : 580);
    }
  }

  symptomPills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      var key = pill.getAttribute('data-sym');
      if (!SYMPTOMS[key]) return;
      if (symOpen && symCurrent === key) { closeSym(true); return; }
      openSym(key, pill);
    });
  });

  if (symClose) symClose.addEventListener('click', function () { closeSym(true); });
  if (symBackdrop) symBackdrop.addEventListener('click', function () { closeSym(true); });

  /* outside click (desktop): close the curtain panel */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var goLink = t.closest ? t.closest('[data-sym-go]') : null;
    if (goLink && symReveal && symReveal.contains(goLink)) {
      e.preventDefault();
      goToDept(goLink.getAttribute('data-sym-go'), goLink.getAttribute('data-sym-key'));
      return;
    }
    if (!symOpen || isMobileSheet() || !symReveal) return;
    if (symReveal.contains(t)) return;
    if (t.closest && (t.closest('.symptom-pill') || t.closest('#modal'))) return;
    closeSym(false);
  });

  /* keyboard: Esc closes, Tab stays inside the mobile sheet */
  document.addEventListener('keydown', function (e) {
    if (!symOpen) return;
    var modalEl = document.getElementById('modal');
    if (modalEl && modalEl.classList.contains('is-open')) return;
    if (drawer && drawer.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeSym(true);
      return;
    }
    if (e.key === 'Tab' && isMobileSheet() && symPanel) {
      if (!symPanel.contains(document.activeElement)) return;
      var focusables = $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', symPanel).filter(function (el) { return el.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === symPanel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* swipe down on the mobile sheet to dismiss */
  var symDrag = { active: false, startY: 0, lastY: 0, startT: 0 };
  if (symPanel) {
    symPanel.addEventListener('touchstart', function (e) {
      if (!isMobileSheet() || !symOpen || e.touches.length !== 1) return;
      if (symPanel.scrollTop > 0) { symDrag.active = false; return; }
      symDrag.active = true;
      symDrag.startY = e.touches[0].clientY;
      symDrag.lastY = symDrag.startY;
      symDrag.startT = Date.now();
    }, { passive: true });
    symPanel.addEventListener('touchmove', function (e) {
      if (!symDrag.active) return;
      var dy = e.touches[0].clientY - symDrag.startY;
      if (symPanel.scrollTop > 0 || dy < -6) {
        symDrag.active = false;
        symPanel.classList.remove('is-dragging');
        symPanel.style.transform = '';
        return;
      }
      if (dy <= 0) return;
      symDrag.lastY = e.touches[0].clientY;
      symPanel.classList.add('is-dragging');
      symPanel.style.transform = 'translateY(' + dy + 'px)';
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    var endSymDrag = function () {
      if (!symDrag.active) return;
      symDrag.active = false;
      var dy = symDrag.lastY - symDrag.startY;
      var dt = Math.max(Date.now() - symDrag.startT, 1);
      var vy = dy / dt;
      if (dy > 100 || (dy > 28 && vy > 0.55)) {
        closeSym(true);
      } else {
        symPanel.classList.remove('is-dragging');
        symPanel.style.transform = '';
      }
    };
    symPanel.addEventListener('touchend', endSymDrag, { passive: true });
    symPanel.addEventListener('touchcancel', endSymDrag, { passive: true });
  }

  /* keep desktop/mobile presentation in sync when the viewport crosses 768px */
  var onSymMediaChange = function () {
    if (!symOpen || !symPanel) return;
    if (isMobileSheet()) {
      symPanel.setAttribute('aria-modal', 'true');
      document.documentElement.classList.add('sym-lock');
      if (symBackdrop) symBackdrop.classList.add('is-open');
    } else {
      symPanel.setAttribute('aria-modal', 'false');
      document.documentElement.classList.remove('sym-lock');
      if (symBackdrop) symBackdrop.classList.remove('is-open');
    }
  };
  if (symMobileQuery.addEventListener) symMobileQuery.addEventListener('change', onSymMediaChange);
  else if (symMobileQuery.addListener) symMobileQuery.addListener(onSymMediaChange);

  /* =========================================================
     5. Data for modals
     ========================================================= */
  var DOCTORS = {
    'kim-hyoseon': {
      name: '김효선', role: '대표원장', dept: '내과 전문의', badge: '내과 · 소화기내시경',
      specialty: '소화기내시경 세부전문의 · 소화기내과 분과전문의',
      img: 'assets/img/doc-kim-hyoseon.webp',
      career: ['내과 전문의', '소화기내시경 세부전문의', '소화기내과 분과전문의', '인제대학교 서울백병원 인턴 수료', '한림대학교 성심병원 내과 전공의 수료', '한림대학교 성심병원 소화기내과 임상강사 2년 수료', '한림대학교 의료원 내과 외래부교수', '전) 서울현대병원 내과 원장', '대한내과학회 평생회원', '대한소화기내시경학회 평생회원', '대한간학회 평생회원', '대한췌담도학회 평생회원', '대한임상초음파학회 평생회원']
    },
    'yun-seonbin': {
      name: '윤선빈', role: '원장', dept: '내과 전문의', badge: '내과 · 소화기내시경',
      specialty: '대한소화기내시경학회 내시경 세부전문의',
      img: 'assets/img/doc-yun-seonbin.webp',
      career: ['내과 전문의', '대한소화기내시경학회 내시경 세부전문의', '한전의료재단 한일병원 인턴 및 내과 레지던트 수료', '가톨릭대학교 의정부성모병원 소화기내과 임상강사', '가톨릭대학교 의과대학 내과학교실 외래조교수', '전) 서울현대병원 내과과장', '대한내과학회 정회원', '대한소화기내시경학회 정회원', '한국심초음파학회 정회원']
    },
    'an-hun': {
      name: '안훈', role: '원장', dept: '외과 전문의', badge: '외과 · 대장항문',
      specialty: '대장항문외과 · 복강경내시경',
      img: 'assets/img/doc-an-hun.webp',
      career: ['외과 전문의', '상계백병원 외과전공의 수료', '상계백병원 대장항문외과 임상강사', '전) 서울현대병원 외과 원장', '대한외과학회 회원', '대한복강경내시경학회 회원', '대한대장항문학회 회원', '대한화상학회 평생회원']
    },
    'jin-hyeongi': {
      name: '진현기', role: '원장', dept: '정형외과 전문의', badge: '정형외과 · 관절',
      specialty: '인공관절 · 관절경 · 스포츠 손상',
      img: 'assets/img/doc-jin-hyeongi.webp',
      career: ['정형외과 전문의', '가톨릭대학교 서울성모병원 인공관절 및 관절경 전임의', '전) 순천향대학교 부속 부천병원 외래교수', '전) 영등포병원 관절센터 과장', '전) 부천21세기병원 정형외과 원장', '전) 동탄시티병원 정형외과 원장', '대한정형외과학회 정회원', '대한관절경학회 정회원', '대한스포츠의학회 정회원']
    },
    'jo-seongdae': {
      name: '조성대', role: '원장', dept: '신경외과 전문의', badge: '신경외과 · 척추',
      specialty: '척추 · 뇌혈관 · 최소침습 척추수술',
      img: 'assets/img/doc-jo-seongdae.webp',
      career: ['신경외과 전문의', '계명대 동산의료원 신경외과 전문의', '전) 대전우리병원 원장', '전) 더조은병원 원장', '전) 연세무척나은병원 원장', '전) 서울현대병원 신경외과 원장', '대한신경외과학회 정회원', '대한척추신경외과학회 정회원', '대한최소침습척추학회 정회원', '대한척추내시경수술연구회 회원']
    },
    'park-junyeong': {
      name: '박준영', role: '원장', dept: '영상의학과 전문의', badge: '영상의학과',
      specialty: 'MRI · CT · 초음파 영상 진단',
      img: 'assets/img/doc-park-junyeong.webp',
      career: ['영상의학과 전문의', '한국원자력의학원 원자력병원 인턴 및 영상의학과 전공의 수료', '경희대학교 의과대학·의학전문대학원 외래교수', '전) 굿병원 영상의학과 원장', '대한영상의학회 정회원', '대한근골격영상의학회 정회원', '대한흉부영상의학회 정회원', '대한초음파의학회 평생회원']
    },
    'kim-juri': {
      name: '김주리', role: '원장', dept: '마취통증의학과 전문의', badge: '마취통증의학과',
      specialty: '마취 · 통증 치료',
      img: 'assets/img/doc-kim-juri.webp',
      career: ['마취통증의학과 전문의', '전남대학교병원 인턴 수료', '단국대학교병원 마취통증의학과 전공의 수료', '전) 대림성모병원 마취통증의학과 과장', '전) 고려대안산병원 진료교수', '대한마취통증의학회 정회원', '대한통증학회 정회원']
    }
  };

  var NEWS = {
    n36: {
      title: '구리센트럴병원 개원 1주년 축하 이벤트',
      date: '2026.12.01',
      url: 'https://www.guricentral.com/notice_view.php?id=36',
      html: function () {
        return '' +
          '<p class="modal-lead">2026년 12월 15일 개원 1주년을 맞아, 12월 한 달간 종합검진 이벤트를 진행합니다.</p>' +
          '<h4>운영 기간</h4><p>2026년 12월 1일 ~ 12월 31일</p>' +
          '<h4>검진 패키지</h4>' +
          '<ul>' +
            '<li><strong>건강마중 (11만 원)</strong> — 초음파 1종과 위내시경 검사로 핵심 항목을 확인하는 패키지</li>' +
            '<li><strong>건강이음 (45만 원)</strong> — 공통항목에 초음파 2종과 CT 1종을 더한 패키지</li>' +
            '<li><strong>건강누림 (60만 원)</strong> — 공통항목에 MRI·MRA 1종, 초음파 3종, 정밀 검사 1종까지 폭넓게 살피는 패키지</li>' +
          '</ul>' +
          '<h4>추가 혜택</h4><p>건강이음·건강누림 패키지를 화·수·목요일에 예약하시면 <strong>추가 11만 원 할인</strong>을 받으실 수 있습니다.</p>' +
          '<h4>유의 사항</h4><ul><li>실비 적용 불가</li><li>검사 당일 운전 금지</li><li>75세 이상 및 고도비만인 분은 수면내시경 진행이 어려울 수 있습니다.</li></ul>' +
          '<p class="modal-origin">검진 문의 <a href="tel:07077124141">070-7712-4141~2</a> · <a href="' + NEWS.n36.url + '" target="_blank" rel="noopener">원문 보기</a></p>';
      }
    },
    n35: {
      title: '구리센트럴병원 11월 월례회의 소식',
      date: '2026.11.02',
      url: 'https://www.guricentral.com/notice_view.php?id=35',
      html: function () {
        return '' +
          '<p class="modal-lead">직원들이 한자리에 모여 서로에게 따뜻한 응원과 축하를 전하는 11월 월례회의를 진행했습니다.</p>' +
          '<p>월례회의는 행정원장님의 인사 말씀으로 문을 열었습니다. 개원 1년이 다 되어가면서 직원들 사이에도 친밀함과 편안함이 자리 잡았고, 서로 가까워진 만큼 사소한 실수나 오해가 가벼운 말로 이어지지 않도록 더욱 존중하고 배려하자는 말씀을 전했습니다.</p>' +
          '<p>이어 신규 입사자 소개와 11월 생일 축하, 모범친절상 시상이 진행되었습니다. 함께한 시간이 쌓여갈수록 서로의 수고를 먼저 알아주고 따뜻한 말 한마디로 힘을 보태는 병원이 되자는 다짐을 나누었습니다.</p>' +
          '<p class="modal-origin"><a href="' + NEWS.n35.url + '" target="_blank" rel="noopener">원문 보기</a></p>';
      }
    },
    n34: {
      title: '구리센트럴병원 10월 월례회의 소식',
      date: '2026.10.13',
      url: 'https://www.guricentral.com/notice_view.php?id=34',
      html: function () {
        return '' +
          '<p class="modal-lead">긴 추석 연휴에도 환자들의 진료와 안전을 위해 자리를 지켜준 직원들에게 감사의 마음을 전하고, 반가운 소식을 나눈 10월 월례회의를 진행했습니다.</p>' +
          '<p>많은 분들이 가족과 함께 휴식을 보내는 동안에도 응급진료를 비롯한 병원 운영을 위해 묵묵히 근무해 준 직원들의 노고를 격려했습니다. 다가오는 지역 축제에서 병원을 알리기 위해 참여하는 직원들도 응원했습니다.</p>' +
          '<p>이어 신규 입사자 소개, 10월 생일 축하, 친절사원 시상이 진행되었습니다. 맡은 자리에서 보여준 작은 배려와 친절이 병원을 찾는 분들에게 편안함으로 남는다는 의미를 나누었습니다.</p>' +
          '<p class="modal-origin"><a href="' + NEWS.n34.url + '" target="_blank" rel="noopener">원문 보기</a></p>';
      }
    },
    n25: {
      title: '간호·간병통합서비스 시행 안내',
      date: '2026.07.28',
      url: 'https://www.guricentral.com/notice_view.php?id=25',
      html: function () {
        return '' +
          '<p class="modal-lead">구리센트럴병원이 2026년 8월 1일부터 간호·간병통합서비스를 시행합니다.</p>' +
          '<p>간호·간병통합서비스는 별도의 보호자나 간병인 상주 없이 전문 간호 인력이 환자에게 필요한 간호와 간병을 제공하는 입원 서비스입니다.</p>' +
          '<p class="modal-origin"><a href="' + NEWS.n25.url + '" target="_blank" rel="noopener">원문 보기</a></p>';
      }
    }
  };

  var MODALS = {
    'center-emergency': {
      title: '응급수술센터',
      html: function () {
        return '' +
          '<p class="modal-lead">갑작스러운 사고나 급성 질환으로 즉각적인 수술이 필요한 경우를 위해 365일 24시간 대응 체계를 갖추고 있습니다.</p>' +
          '<ul>' +
            '<li><strong>24시간 신속 대응</strong> — 야간과 공휴일에도 응급수술이 가능하도록 의료진이 대기합니다.</li>' +
            '<li><strong>분과별 협진</strong> — 외과·정형외과·신경외과가 긴밀하게 협진합니다.</li>' +
            '<li><strong>응급 수술 환경</strong> — 무균 수술실과 모니터링 장비를 갖추고 응급수술을 시행합니다.</li>' +
          '</ul>' +
          '<div class="modal-section"><h4>주요 진료 및 수술 분야</h4>' +
            '<p><strong>외상 및 응급 골절</strong><br>교통사고·추락으로 인한 다발성 외상, 복합 골절·개방성 골절 수술, 인대 파열 응급 처치</p>' +
            '<p><strong>급성 복부 질환</strong><br>급성 충수염(맹장염) 응급 수술, 담석증·급성 담낭염 수술, 장폐색·복막염 응급 처치</p>' +
            '<p><strong>외과적 응급 처치</strong><br>깊은 열상 봉합술, 화상 응급 처치, 농양 절개 배농술</p>' +
            '<p><strong>기타 응급 질환</strong><br>뇌출혈·척추 손상 응급 진단, 급성 혈관 질환 대응</p>' +
          '</div>' +
          '<div class="modal-cta"><a class="btn btn--teal btn--sm" href="tel:0315101119">' + ICO('moon') + '<span>야간·응급 <span class="num">031-510-1119</span></span></a><a class="btn btn--outline-navy btn--sm" href="tel:0315100070">' + ICO('phone') + '<span>대표전화 <span class="num">031-510-0070</span></span></a></div>';
      }
    },
    'center-joint': {
      title: '척추·관절센터',
      html: function () {
        return '' +
          '<p class="modal-lead">풍부한 임상경험을 바탕으로 비수술 치료를 우선하고, 환자 상태에 맞춰 수술과 재활을 함께 계획합니다.</p>' +
          '<h4>척추 클리닉</h4><ul><li>목·허리 디스크(추간판 탈출증)</li><li>척추관 협착증 · 척추 전방전위증</li><li>고령 환자 척추 압박골절 치료</li><li>신경차단술 · 최소침습 척추 수술</li></ul>' +
          '<h4>관절 클리닉</h4><ul><li>퇴행성 관절염 맞춤 치료</li><li>무릎·어깨 관절내시경 수술</li><li>인공관절 치환술(무릎·고관절)</li><li>오십견 · 회전근개 파열</li><li>테니스엘보 · 족부 질환</li></ul>' +
          '<h4>비수술 및 재활</h4><ul><li>도수·운동 치료 — 전문 치료사가 1:1로 근골격계 불균형을 교정하고 근력을 강화합니다.</li><li>체외충격파(ESWT)</li><li>C-arm 유도 하 주사</li></ul>' +
          '<p class="modal-note">담당: 진현기(정형외과) · 조성대(신경외과) · 김주리(마취통증의학과)</p>' +
          '<div class="modal-cta"><a class="btn btn--navy btn--sm" href="tel:0315100070">' + ICO('phone') + '<span>대표전화 <span class="num">031-510-0070</span></span></a></div>';
      }
    },
    'center-digestive': {
      title: '소화기·내시경센터',
      html: function () {
        return '' +
          '<p class="modal-lead">고화질 내시경 장비와 소화기내과 전문의의 직접 시술로 위·대장 질환을 진단하고 치료합니다.</p>' +
          '<h4>센터 특징</h4><ul><li>고화질 내시경 시스템(OLYMPUS)</li><li>대한소화기내시경학회 가이드라인 준수 · 1인 1기구 소독</li><li>소화기 세부전문의 직접 시술</li><li>검사 중 발견된 용종은 당일 절제</li></ul>' +
          '<h4>위 내시경</h4><ul><li>식도염·위염·위궤양 정밀 진단</li><li>조기 위암 진단 및 조직 검사</li><li>헬리코박터균 검사 · 제균 치료</li><li>수면 위 내시경</li></ul>' +
          '<h4>대장 내시경</h4><ul><li>대장암 전 단계인 선종(용종) 조기 발견</li><li>만성 대장염 · 과민성 대장 증후군 진단</li><li>CO2 가스 사용으로 검사 후 복부 팽만감 최소화</li><li>수면 대장 내시경</li></ul>' +
          '<p class="modal-note">담당: 김효선(대표원장·내과) · 윤선빈(내과)</p>' +
          '<div class="modal-cta"><a class="btn btn--navy btn--sm" href="tel:0315100070">' + ICO('phone') + '<span>대표전화 <span class="num">031-510-0070</span></span></a></div>';
      }
    },
    'dept-ortho': {
      title: '정형외과 진료 안내',
      html: function () {
        return '' +
          '<p class="modal-lead">뼈, 관절, 근육, 인대, 신경 등 근골격계 질환을 진단하고 치료합니다. 정확한 진단을 바탕으로 비수술적 치료를 우선하며, 필요한 경우 전문의가 수술을 시행합니다.</p>' +
          '<h4>척추 클리닉</h4><ul><li>목·허리 디스크, 척추관 협착증</li><li>신경차단술 · 도수치료 · 운동치료</li><li>척추 골절 및 외상</li></ul>' +
          '<h4>관절 클리닉</h4><ul><li>퇴행성 관절염</li><li>인공관절 치환술(무릎·고관절)</li><li>회전근개 파열 · 오십견</li><li>무릎 연골 손상 · 관절 내시경 수술</li></ul>' +
          '<h4>외상 및 골절</h4><ul><li>스포츠 손상</li><li>골절 수술 및 재활</li><li>인대 파열 및 재건술</li><li>수족부 질환(족저근막염 등)</li></ul>' +
          '<p class="modal-note">담당: 진현기(정형외과 전문의)</p>' +
          '<div class="modal-cta"><a class="btn btn--navy btn--sm" href="tel:0315100070">' + ICO('phone') + '<span>대표전화 <span class="num">031-510-0070</span></span></a><a class="btn btn--outline-navy btn--sm" href="#doctors" data-modal-close>의료진 보기</a></div>';
      }
    },
    'dept-neuro': {
      title: '신경외과 진료 안내',
      html: function () {
        return '' +
          '<p class="modal-lead">뇌, 척추, 말초신경 등 신경계통의 질환을 진단하고 수술적·비수술적 방법으로 치료합니다. 두통·어지럼증부터 뇌혈관 질환, 디스크 질환까지 정밀하게 진단합니다.</p>' +
          '<h4>뇌 질환 클리닉</h4><ul><li>만성 두통 · 편두통</li><li>어지럼증 · 이석증</li><li>뇌졸중 예방 및 관리</li><li>치매 · 기억력 저하</li><li>뇌혈관 질환 검사</li></ul>' +
          '<h4>척추 신경 클리닉</h4><ul><li>허리·목 디스크</li><li>척추관 협착증 · 척추 전방전위증</li><li>신경차단술 · 성형술</li><li>비수술적 척추 치료</li></ul>' +
          '<h4>통증 클리닉</h4><ul><li>대상포진 및 신경통</li><li>만성 통증 관리</li><li>근막통증 증후군</li><li>수술 후 통증 증후군 · 말초신경 병증</li></ul>' +
          '<p class="modal-note">담당: 조성대(신경외과 전문의)</p>' +
          '<div class="modal-cta"><a class="btn btn--navy btn--sm" href="tel:0315100070">' + ICO('phone') + '<span>대표전화 <span class="num">031-510-0070</span></span></a><a class="btn btn--outline-navy btn--sm" href="#doctors" data-modal-close>의료진 보기</a></div>';
      }
    },
    'dept-surgery': {
      title: '외과 진료 안내',
      html: function () {
        return '' +
          '<p class="modal-lead">복부 통증부터 생활 속 외상까지 폭넓은 영역을 다루며, 전문의가 정확한 진단 아래 안전하게 수술을 집도합니다.</p>' +
          '<h4>복부 · 일반 외과</h4><ul><li>충수돌기염(맹장) 수술</li><li>서혜부 · 복벽 탈장 교정</li><li>담낭 결석 수술</li><li>복부 통증 진단</li><li>치질 및 항문 질환</li></ul>' +
          '<h4>양성 종양 클리닉</h4><ul><li>지방종 제거 수술</li><li>피지낭종(표피낭종) 절제</li><li>피부 양성 종양 · 조직 검사</li><li>티눈 · 사마귀 제거</li></ul>' +
          '<h4>상처 및 화상 케어</h4><ul><li>열상(찢어진 상처) 봉합</li><li>화상 드레싱 및 치료</li><li>감염된 상처 관리 · 욕창 집중 케어</li><li>외상 후 흉터 관리</li></ul>' +
          '<p class="modal-note">담당: 안훈(외과 전문의)</p>' +
          '<div class="modal-cta"><a class="btn btn--navy btn--sm" href="tel:0315100070">' + ICO('phone') + '<span>대표전화 <span class="num">031-510-0070</span></span></a><a class="btn btn--outline-navy btn--sm" href="#doctors" data-modal-close>의료진 보기</a></div>';
      }
    },
    'dept-internal': {
      title: '내과 진료 안내',
      html: function () {
        return '' +
          '<p class="modal-lead">소화기, 순환기, 호흡기, 내분비 등 주요 장기의 질환을 진단하고 비수술적 요법으로 치료합니다.</p>' +
          '<h4>소화기 내과</h4><ul><li>위·대장 수면내시경, 용종 절제술</li><li>위염 · 위궤양 · 역류성 식도염</li><li>과민성 대장 증후군</li><li>간 · 담낭 · 췌장 질환</li></ul>' +
          '<h4>순환기 내과</h4><ul><li>고혈압 · 고지혈증 관리</li><li>협심증 · 심근경색 예방</li><li>부정맥 진단 · 동맥경화 검사</li><li>심장 초음파</li></ul>' +
          '<h4>호흡기 · 내분비 내과</h4><ul><li>감기 · 독감 · 폐렴</li><li>천식 · 만성폐쇄성폐질환(COPD)</li><li>당뇨병 관리 · 갑상선 질환</li><li>골다공증 예방 및 치료</li></ul>' +
          '<p class="modal-note">담당: 김효선(대표원장) · 윤선빈(내과 전문의)</p>' +
          '<div class="modal-cta"><a class="btn btn--navy btn--sm" href="tel:0315100070">' + ICO('phone') + '<span>대표전화 <span class="num">031-510-0070</span></span></a><a class="btn btn--outline-navy btn--sm" href="#doctors" data-modal-close>의료진 보기</a></div>';
      }
    },
    'dept-radio': {
      title: '영상의학과 진료 안내',
      html: function () {
        return '' +
          '<p class="modal-lead">MRI, CT, 초음파 등 영상 장비로 질병을 정확하게 진단합니다. 영상의학과 전문의가 직접 판독합니다.</p>' +
          '<h4>정밀 영상 진단</h4><ul><li>1.5T MRI (뇌 · 척추 · 관절)</li><li>고해상도 CT (흉부 · 복부)</li><li>디지털 X-ray 촬영 · C-arm 투시 촬영</li></ul>' +
          '<h4>초음파 클리닉</h4><ul><li>복부 초음파 (간 · 담낭)</li><li>갑상선 · 경동맥 초음파</li><li>심장 초음파 · 근골격계 초음파</li><li>유방 초음파</li></ul>' +
          '<h4>특수 검사</h4><ul><li>골밀도 검사 (BMD)</li><li>유방 촬영술 (Mammography)</li><li>소화관 조영술 · 성장판 검사</li></ul>' +
          '<p class="modal-note">담당: 박준영(영상의학과 전문의)</p>' +
          '<div class="modal-cta"><a class="btn btn--navy btn--sm" href="tel:0315100070">' + ICO('phone') + '<span>대표전화 <span class="num">031-510-0070</span></span></a><a class="btn btn--outline-navy btn--sm" href="#doctors" data-modal-close>의료진 보기</a></div>';
      }
    },
    'legal-terms': {
      title: '이용약관',
      html: function () {
        return '' +
          '<p class="modal-lead">본 페이지는 구리센트럴병원 홈페이지 리뉴얼 시안(데모)입니다.</p>' +
          '<p>현재 시안 단계에서는 별도의 이용약관이 적용되지 않으며, 정식 홈페이지 오픈 시 병원이 제공하는 이용약관이 이 위치에 게시됩니다.</p>' +
          '<p class="modal-note">데모 페이지는 검색엔진에 노출되지 않도록 설정되어 있으며, 예약·결제·회원가입 기능을 포함하지 않습니다.</p>';
      }
    },
    'legal-privacy': {
      title: '개인정보처리방침',
      html: function () {
        return '' +
          '<p class="modal-lead">본 페이지는 시연용 시안으로, 방문자의 개인정보를 수집·저장하는 입력 폼이나 분석 도구를 포함하지 않습니다.</p>' +
          '<p>상담과 예약은 전화 연결만 제공합니다. 정식 오픈 시 병원의 공식 개인정보처리방침이 게시됩니다.</p>' +
          '<p class="modal-note">문의: 구리센트럴병원 대표전화 <a href="tel:0315100070">031-510-0070</a></p>';
      }
    }
  };

  function doctorHtml(id) {
    var d = DOCTORS[id];
    if (!d) return null;
    return {
      title: d.name + ' ' + d.role + ' — 주요 약력',
      html: function () {
        return '' +
          '<section class="profile">' +
            '<div class="profile-photo"><img src="' + d.img + '" width="480" height="600" alt="' + d.name + ' ' + d.role + '" loading="lazy"></div>' +
            '<div>' +
              '<p class="profile-role">' + d.dept + '</p>' +
              '<p class="profile-name">' + d.name + ' <small>' + d.role + '</small></p>' +
              '<p class="profile-specialty">' + d.specialty + '</p>' +
              '<span class="profile-badge">' + d.badge + '</span>' +
            '</div>' +
          '</section>' +
          '<h4>주요 약력</h4>' +
          '<ul class="career-list">' + d.career.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul>' +
          '<div class="modal-cta"><a class="btn btn--navy btn--sm" href="tel:0315100070">' + ICO('phone') + '<span>진료 문의 <span class="num">031-510-0070</span></span></a><a class="btn btn--outline-teal btn--sm" href="tel:0315101119">' + ICO('moon') + '<span>야간 <span class="num">031-510-1119</span></span></a></div>';
      }
    };
  }

  /* =========================================================
     6. Modal controller
     ========================================================= */
  var modal = $('#modal');
  var modalTitle = $('#modalTitle');
  var modalBody = $('#modalBody');
  var modalClose = $('#modalClose');
  var modalDialog = modal ? $('.modal-dialog', modal) : null;
  var lastFocused = null;

  function openModal(data) {
    if (!modal || !data) return;
    lastFocused = document.activeElement;
    if (modalTitle) modalTitle.textContent = data.title;
    if (modalBody) modalBody.innerHTML = data.html();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('modal-open');
    if (modalBody) modalBody.scrollTop = 0;
    if (modalClose) modalClose.focus();
  }

  function closeModal(restoreFocus) {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('modal-open');
    if (modalBody) modalBody.innerHTML = '';
    if (restoreFocus !== false && lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    lastFocused = null;
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest ? e.target.closest('[data-modal],[data-doctor],[data-news]') : null;
    if (trigger) {
      var data = null;
      if (trigger.hasAttribute('data-modal')) data = MODALS[trigger.getAttribute('data-modal')];
      else if (trigger.hasAttribute('data-doctor')) data = doctorHtml(trigger.getAttribute('data-doctor'));
      else if (trigger.hasAttribute('data-news')) data = NEWS[trigger.getAttribute('data-news')];
      if (data) { e.preventDefault(); openModal(data); }
      return;
    }
    var closer = e.target.closest ? e.target.closest('[data-modal-close]') : null;
    if (closer) {
      e.preventDefault();
      var href = closer.getAttribute('href');
      closeModal(href ? false : true);
      if (href && href.charAt(0) === '#') {
        var target = document.querySelector(href);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });

  if (modalClose) modalClose.addEventListener('click', function () { closeModal(true); });
  if (modal) {
    var overlay = $('.modal-overlay', modal);
    if (overlay) overlay.addEventListener('click', function () { closeModal(true); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (modal && modal.classList.contains('is-open')) closeModal(true);
      else if (drawer && drawer.classList.contains('is-open')) closeDrawer(true);
    }
    if (e.key === 'Tab' && modal && modal.classList.contains('is-open') && modalDialog) {
      var focusables = $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', modalDialog).filter(function (el) { return el.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* =========================================================
     7. Scroll spy + back to top
     ========================================================= */
  var navLinks = $$('.main-nav a[data-spy]');
  function updateSpy() {
    if (!navLinks.length) return;
    var pos = window.scrollY + 140;
    navLinks.forEach(function (a) {
      var ids = (a.getAttribute('data-spy') || '').split(' ');
      var active = ids.some(function (id) {
        var el = document.getElementById(id);
        if (!el) return false;
        var top = el.offsetTop;
        var bottom = top + el.offsetHeight;
        return pos >= top && pos < bottom;
      });
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  var spyTicking = false;
  window.addEventListener('scroll', function () {
    if (spyTicking) return;
    spyTicking = true;
    window.requestAnimationFrame(function () { updateSpy(); spyTicking = false; });
  }, { passive: true });
  updateSpy();

  var toTop = $('#toTop');
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    var onScrollTop = function () {
      toTop.classList.toggle('is-visible', window.scrollY > 640);
    };
    onScrollTop();
    window.addEventListener('scroll', onScrollTop, { passive: true });
  }
})();
