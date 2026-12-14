(() => {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wide = window.matchMedia("(min-width: 901px)");
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- 바깥 연결 주소: 받으면 여기 세 줄만 채우면 됩니다 ----------
     비어 있으면 카톡 단추는 상담 양식(#letter)으로, 안내서 단추는 문 구역으로 가고, 오늘 방문 숫자 줄은 보이지 않으며,
     상담 양식은 접수 준비 중이라고 알립니다. */
  const LINKS = {
    kakao: "https://pf.kakao.com/_hJxdjX",   // 카카오톡 비즈니스 채널 채팅 주소. 예: "https://pf.kakao.com/_abcde/chat"
    guide: "",   // 셜록홈즈 가맹 책자 파일. 예: "assets/guide/sherlock-franchise-guide.pdf"
    server: "https://script.google.com/macros/s/AKfycbz0ugLF547PwJpHVGLUFpycE0NcB8xk-lLsBv6w1EzpbwS8ZbzBZ4YfrXaI-p9PZLmg/exec",  // 상담 신청 저장·메일 알림·문별 오늘 방문 숫자를 맡는 서버 주소 (구글 시트 Apps Script 웹 앱, 연결/구글시트_스크립트.gs). 예: "https://script.google.com/macros/s/…/exec"
  };
  const NEAR_QUERY = "셜록홈즈 방탈출"; // 네이버 지도에서 찾을 말

  /* ---------- 부드러운 스크롤 ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ autoRaf: true, anchors: true });
    window.__lenis = lenis;
  }

  const hero = $("[data-hero]");

  /* ---------- 쇼츠 줄: 한 쪽씩 넘기기 ---------- */
  const film = $("[data-film]");
  if (film) {
    const prev = $("[data-film-prev]");
    const next = $("[data-film-next]");
    const count = $("[data-film-count]");
    const gap = () => parseFloat(getComputedStyle(film).columnGap) || 0;
    const pageW = () => film.clientWidth + gap();
    const state = () => {
      const max = film.scrollWidth - film.clientWidth;
      const pages = Math.max(1, Math.ceil((film.scrollWidth + gap()) / pageW() - 0.02));
      const page = film.scrollLeft >= max - 2 ? pages - 1 : Math.min(pages - 1, Math.round(film.scrollLeft / pageW()));
      return { max, pages, page };
    };
    const sync = () => {
      const { max, pages, page } = state();
      if (prev) prev.disabled = film.scrollLeft <= 2;
      if (next) next.disabled = film.scrollLeft >= max - 2;
      if (count) count.textContent = page + 1 + " / " + pages;
    };
    // 쪽 번호로 넘김: 마지막 쪽은 끝에 맞추고, 거기서 이전을 누르면 바로 앞 쪽의 첫 장으로
    const step = (dir) => {
      const { max, pages, page } = state();
      const to = Math.max(0, Math.min(pages - 1, page + dir));
      film.scrollTo({ left: Math.min(to * pageW(), max), behavior: reduce ? "auto" : "smooth" });
    };
    prev?.addEventListener("click", () => step(-1));
    next?.addEventListener("click", () => step(1));
    film.addEventListener("keydown", (e) => {
      if (e.target !== film) return;
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });
    film.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }

  /* ---------- 나한테 맞는지 체크 ---------- */
  const checks = $("[data-checks]");
  if (checks) {
    const boxes = $$("input", checks);
    const WORDS = [
      "해당하는 것을 눌러 보세요.",
      "하나만 맞아도 이야기해 볼 만해요.",
      "잘 맞는 편이에요. 내 상황을 놓고 이야기해 봐요.",
      "딱 찾던 분이에요. 편하게 남겨주세요.",
    ];
    const paint = () => {
      const n = boxes.filter((b) => b.checked).length;
      $("[data-check-count]").textContent = String(n);
      $("[data-check-verdict]").textContent = WORDS[n];
    };
    boxes.forEach((b) => b.addEventListener("change", paint));
    paint();
  }

  /* ---------- 많이 받는 질문: 카드 뒤집기 ---------- */
  $$(".flip").forEach((card) => card.addEventListener("click", () => {
    card.setAttribute("aria-pressed", String(card.getAttribute("aria-pressed") !== "true"));
  }));

  /* ---------- 120일: 스크롤에 맞춰 채워짐 ---------- */
  const axis = $("[data-axis]");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const vh = window.innerHeight;
      if (axis && wide.matches) {
        const r = axis.getBoundingClientRect();
        const p = clamp((vh * 0.82 - r.top) / (vh * 0.5), 0, 1);
        $("[data-axis-fill]", axis).style.transform = "scaleX(" + p + ")";
        $$(".axis__item", axis).forEach((li) => {
          const at = parseFloat(li.style.getPropertyValue("--at")) || 0;
          li.classList.toggle("is-on", p >= at - 0.001 && p > 0);
        });
      }
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- 세 개의 문 ---------- */
  $$("[data-door]").forEach((door) => {
    const leaf = $(".door__leaf", door);
    leaf.addEventListener("click", () => {
      const open = door.classList.toggle("is-open");
      leaf.setAttribute("aria-expanded", String(open));
      if (open) $("a", door)?.focus({ preventScroll: true });
    });
  });

  /* ---------- 영상 팝업 ---------- */
  const player = $("[data-player]");
  const frame = $("[data-player-frame]");
  const openPlayer = (id, short) => {
    player.classList.toggle("is-short", !!short);
    frame.innerHTML = "";
    const iframe = document.createElement("iframe");
    iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
    iframe.title = "유튜브 영상";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.allowFullscreen = true;
    frame.appendChild(iframe);
    lenis?.stop();
    player.showModal();
    // 열리면 초점이 유튜브 틀로 들어가 Esc 가 안 먹음. 닫기 단추에 초점을 둔다
    $("[data-player-close]")?.focus({ preventScroll: true });
  };
  const closePlayer = () => player.close();
  player.addEventListener("close", () => {
    frame.innerHTML = "";
    lenis?.start();
  });
  player.addEventListener("click", (e) => {
    if (e.target === player) closePlayer();
  });
  $("[data-player-close]").addEventListener("click", closePlayer);

  /* ---------- 매장 지도: 연도 강조와 점 안내 ---------- */
  const omap = document.querySelector("[data-omap]");
  if (omap) {
    const tip = omap.querySelector(".omap__tip");
    const keys = [...omap.querySelectorAll(".omap__key")];
    const dots = [...omap.querySelectorAll(".omap__dot")];
    let pinned = "";
    let lastPointer = "mouse";
    const highlight = (year) => {
      if (year) omap.dataset.hl = year;
      else delete omap.dataset.hl;
    };
    keys.forEach((key) => {
      const year = key.dataset.year;
      key.addEventListener("pointerenter", () => highlight(year));
      key.addEventListener("pointerleave", () => highlight(pinned));
      key.addEventListener("focus", () => highlight(year));
      key.addEventListener("blur", () => highlight(pinned));
      // 누르면 그해 강조를 붙잡아 둔다 (손가락으로 볼 때). 다시 누르면 풀린다
      key.addEventListener("click", () => {
        pinned = pinned === year ? "" : year;
        keys.forEach((k) => k.setAttribute("aria-pressed", String(k.dataset.year === pinned)));
        // 손가락으로 누른 뒤에는 hover 가 남아 있으므로 마우스일 때만 hover 를 본다
        highlight(pinned || (lastPointer === "mouse" && key.matches(":hover") ? year : ""));
      });
      key.addEventListener("pointerdown", (e) => { lastPointer = e.pointerType; });
    });
    let shown = null;
    let lit = [];
    const hideTip = () => {
      lit.forEach((d) => d.classList.remove("is-on"));
      lit = [];
      shown = null;
      tip.hidden = true;
    };
    // 점의 가운데와 크기 (커졌다 작아지는 안쪽 점 말고, 크기가 그대로인 누름 영역으로 잰다)
    const spot = (d) => {
      const r = d.querySelector(".omap__hit").getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width };
    };
    const showTip = (dot) => {
      lit.forEach((d) => d.classList.remove("is-on"));
      shown = dot;
      // 수도권처럼 점이 겹친 곳은 가까운 매장을 한꺼번에 알려 준다
      const here = spot(dot);
      lit = dots.filter((d) => {
        const s = spot(d);
        return Math.hypot(s.x - here.x, s.y - here.y) <= here.size * 0.8;
      });
      lit.forEach((d) => d.classList.add("is-on"));
      tip.replaceChildren(
        ...lit.map((d) => {
          const line = document.createElement("span");
          line.dataset.year = d.dataset.year;
          line.textContent = d.dataset.name + " · " + d.dataset.open;
          return line;
        })
      );
      tip.hidden = false;
      const box = omap.getBoundingClientRect();
      const half = tip.offsetWidth / 2;
      const x = Math.min(Math.max(here.x - box.left, half + 6), box.width - half - 6);
      tip.style.left = x + "px";
      tip.style.top = here.y - box.top - here.size / 2 - 6 + "px";
    };
    dots.forEach((dot) => {
      dot.addEventListener("pointerenter", () => showTip(dot));
      dot.addEventListener("pointerleave", (e) => {
        if (e.pointerType === "mouse" && document.activeElement !== dot) hideTip();
      });
      dot.addEventListener("focus", () => showTip(dot));
      dot.addEventListener("blur", hideTip);
      dot.addEventListener("click", () => showTip(dot));
    });
    document.addEventListener("pointerdown", (e) => {
      if (shown && !e.target.closest(".omap__dot")) hideTip();
    });
  }

  /* ---------- 질문 둘러보기 팝업 ---------- */
  const qlist = document.querySelector("[data-qlist]");
  if (qlist) {
    document.querySelectorAll("[data-qlist-open]").forEach((button) => {
      button.addEventListener("click", () => {
        lenis?.stop();
        qlist.showModal();
      });
    });
    qlist.addEventListener("close", () => lenis?.start());
    qlist.addEventListener("click", (e) => {
      // 바깥(어두운 곳)을 누르거나 닫기·남기기 버튼을 누르면 닫힌다
      if (e.target !== qlist && !e.target.closest("[data-qlist-close]")) return;
      qlist.close();
      lenis?.start();
    });
  }
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-video]");
    if (!trigger) return;
    openPlayer(trigger.dataset.video, trigger.dataset.shape === "short");
  });

  /* ---------- 따라다니는 상담 버튼 ---------- */
  const dock = $("[data-dock]");
  const letter = $("#letter");
  if (dock && hero && letter) {
    let pastHero = false;
    let atLetter = false;
    const sync = () => { dock.hidden = !(pastHero && !atLetter); };
    new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; sync(); }, { threshold: 0.15 }).observe(hero);
    new IntersectionObserver(([e]) => { atLetter = e.isIntersecting; sync(); }, { threshold: 0.2 }).observe(letter);
  }

  /* ---------- 세 개의 문: 누르면 카톡 / 책자 / 가까운 매장 ---------- */
  $$('[data-needs-url="kakao"]').forEach((a) => {
    if (!LINKS.kakao) return;
    a.href = LINKS.kakao; a.target = "_blank"; a.rel = "noopener";
  });
  $$('[data-needs-url="guide"]').forEach((a) => {
    if (!LINKS.guide) return;
    a.href = LINKS.guide; a.setAttribute("download", "셜록홈즈_가맹안내서" + (LINKS.guide.match(/\.[a-z0-9]+$/i) || [".pdf"])[0]);
    const desc = $("[data-gate-desc]", a.closest("[data-gate]") || document);
    if (desc && desc.dataset.readyText) desc.textContent = desc.dataset.readyText;
  });

  // 가까운 매장: 위치를 써도 되는지 먼저 묻고, 네이버 지도를 그 자리 중심으로 연다
  const near = $("[data-near]");
  const naverMap = (pos) => {
    const base = "https://map.naver.com/p/search/" + encodeURIComponent(NEAR_QUERY);
    if (!pos) return base;
    // 네이버 지도 주소의 c 값은 웹 메르카토르 좌표(미터), 확대 단계 순서
    const x = (pos.longitude * 20037508.34) / 180;
    const y = (Math.log(Math.tan(((90 + pos.latitude) * Math.PI) / 360)) / (Math.PI / 180)) * (20037508.34 / 180);
    return base + "?c=" + x.toFixed(2) + "," + y.toFixed(2) + ",12,0,0,0,dh";
  };
  if (near) {
    const go = $("[data-near-go]", near);
    const open = $("[data-near-open]", near);
    const plain = $("[data-near-plain]", near);
    const status = $("[data-near-status]", near);
    plain.href = naverMap(null);
    const reset = () => { go.hidden = false; go.disabled = false; open.hidden = true; status.textContent = ""; };
    const fail = (msg) => { go.disabled = false; status.textContent = msg; };
    go.addEventListener("click", () => {
      if (!navigator.geolocation) return fail("이 브라우저에서는 위치를 쓸 수 없어요. 위치 없이 지도를 열어 주세요.");
      go.disabled = true;
      status.textContent = "위치를 확인하는 중이에요…";
      navigator.geolocation.getCurrentPosition(
        (p) => {
          const url = naverMap(p.coords);
          const w = window.open(url, "_blank");
          if (w) { w.opener = null; near.close(); return; }
          // 새 창이 막힌 브라우저: 누를 수 있는 단추로 바꿔 보여 준다
          open.href = url; open.hidden = false; go.hidden = true;
          status.textContent = "위치를 찾았어요. 아래 단추로 지도를 열어 주세요.";
          open.focus();
        },
        () => fail("위치를 확인하지 못했어요. 위치 없이 지도를 열어 주세요."),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
      );
    });
    near.addEventListener("close", () => { lenis?.start(); reset(); });
    near.addEventListener("click", (e) => {
      if (e.target === near || e.target.closest("[data-near-close], [data-near-open], [data-near-plain]")) near.close();
    });
  }
  $$('[data-needs-url="stores"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      if (!near) return;
      e.preventDefault();
      lenis?.stop();
      near.showModal();
    });
  });

  // 오늘 방문 숫자: 한국 시간 자정에 0 부터. 한 사람이 여러 번 눌러도 하루 한 번만 +1.
  // 여러 사람의 숫자를 모으려면 서버가 필요해서, LINKS.server 가 비어 있으면 줄을 보이지 않는다.
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date()); // 2026-12-13
  const gates = $$("[data-gate]");
  const seen = (key) => { try { return localStorage.getItem("gate:" + today + ":" + key) === "1"; } catch { return false; } };
  const mark = (key) => {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("gate:") && !k.startsWith("gate:" + today)).forEach((k) => localStorage.removeItem(k));
      localStorage.setItem("gate:" + today + ":" + key, "1");
    } catch { /* 저장이 막힌 브라우저: 서버 쪽에서 한 번만 세도록 둔다 */ }
  };
  const showCount = (gate, n) => {
    const line = $("[data-gate-count]", gate);
    if (!line || !Number.isFinite(n)) return;
    $("b", line).textContent = String(n);
    line.dataset.n = String(n);
    line.hidden = false;
  };
  if (LINKS.server) {
    fetch(LINKS.server)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((counts) => gates.forEach((g) => showCount(g, Number(counts[g.dataset.gate] ?? 0))))
      .catch(() => { /* 서버가 답하지 않으면 줄을 숨긴 채 둔다 */ });
  }
  gates.forEach((gate) => {
    const key = gate.dataset.gate;
    const button = $("[data-needs-url]", gate);
    const door = $(".og-door", gate);
    // 문 그림을 눌러도 아래 단추와 같은 일을 한다
    door?.addEventListener("click", () => button?.click());
    button?.addEventListener("click", () => {
      if (!LINKS.server || seen(key)) return;
      mark(key);
      const line = $("[data-gate-count]", gate);
      if (line && !line.hidden) showCount(gate, Number(line.dataset.n || 0) + 1);
      fetch(LINKS.server, { method: "POST", body: JSON.stringify({ type: "count", door: key }), keepalive: true }).catch(() => {});
    });
  });

  /* ---------- 편지 양식: LINKS.server 로 보내 저장하고 메일로 알린다 ---------- */
  const form = $("[data-letter-form]");
  const sent = $("[data-letter-sent]");
  const error = $("[data-letter-error]");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const missing = [];
      if (!String(data.get("name") || "").trim()) missing.push("이름");
      if (!String(data.get("contact") || "").trim()) missing.push("연락처");
      if (!String(data.get("question") || "").trim()) missing.push("궁금한 것 한 줄");
      if (missing.length) {
        error.textContent = missing.join(", ") + "을(를) 적어주세요.";
        error.hidden = false;
        return;
      }
      if (!data.get("agree")) {
        error.textContent = "개인정보 수집·이용 동의에 체크해 주세요.";
        error.hidden = false;
        return;
      }
      error.hidden = true;
      const fail = (msg) => { error.textContent = msg; error.hidden = false; };
      if (!LINKS.server) return fail("지금은 신청 접수를 준비하고 있어요. 조금만 기다려 주세요.");
      // 숫자만 적은 휴대폰 번호는 010-1234-5678 꼴로 보낸다. 구글 시트가 숫자로 바꾸면서 앞자리 0 을 지우는 것을 막는다.
      const phone = (s) => { const d = s.replace(/[\s.]/g, ""); return /^01\d{8,9}$/.test(d) ? d.replace(/^(01\d)(\d{3,4})(\d{4})$/, "$1-$2-$3") : s; };
      const submit = $("[type=submit]", form);
      const label = submit.textContent;
      submit.disabled = true; submit.textContent = "보내는 중이에요…";
      fetch(LINKS.server, {
        method: "POST",
        body: JSON.stringify({
          type: "letter",
          name: String(data.get("name")).trim(),
          contact: phone(String(data.get("contact")).trim()),
          question: String(data.get("question")).trim(),
          agree: true,
        }),
      })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((res) => {
          if (!res || !res.ok) return Promise.reject();
          form.hidden = true;
          sent.hidden = false;
          $("h3", sent).focus();
        })
        .catch(() => fail("전송이 안 됐어요. 잠시 뒤에 다시 눌러 주세요."))
        .finally(() => { submit.disabled = false; submit.textContent = label; });
    });
    $("[data-letter-reset]").addEventListener("click", () => {
      form.reset();
      sent.hidden = true;
      form.hidden = false;
      $("input", form).focus();
    });
  }
})();
