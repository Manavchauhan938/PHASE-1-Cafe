/* PHASE 1 Cafe */
(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     CONTACT DETAILS: change the phone / WhatsApp number HERE.
     Every link and number marked data-phone-link, data-phone-text or
     data-whatsapp-link is updated from these values on every page.
     The HTML also holds the same number as a fallback for search engines and
     visitors without JavaScript. To update that too, find and replace
     across the .html files:  917984289287  and  +91 79842 89287
     ------------------------------------------------------------------------ */
  const CONTACT = {
    phoneDisplay: "+91 79842 89287", // TEST NUMBER
    phoneDial: "+917984289287",      // TEST NUMBER, used in tel: links
    whatsapp: "917984289287"         // TEST NUMBER, digits only, with country code
  };

  /* Opening hours in minutes after midnight. 25 * 60 = 1:00 AM the next day. */
  const HOURS = { open: 11 * 60, close: 25 * 60, slot: 30 };
  const MAX_DAYS_AHEAD = 60;
  const MAX_GUESTS = 20;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Contact links ----------------------------------------------------------- */
  $$("[data-phone-link]").forEach((a) => { a.href = "tel:" + CONTACT.phoneDial; });
  $$("[data-phone-text]").forEach((el) => { el.textContent = CONTACT.phoneDisplay; });
  $$("[data-whatsapp-link]").forEach((a) => { a.href = "https://wa.me/" + CONTACT.whatsapp; });

  /* Time in Ahmedabad (UTC+5:30, no daylight saving), whatever the visitor's zone */
  function cafeNow() {
    const d = new Date(Date.now() + 330 * 60000);
    return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
  function addDays(iso, days) {
    const d = new Date(iso + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }
  function formatDate(iso) {
    return new Intl.DateTimeFormat("en-IN", {
      weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
    }).format(new Date(iso + "T00:00:00Z"));
  }
  function formatTime(mins) {
    const m = mins % 1440;
    const h = Math.floor(m / 60);
    return (h % 12 || 12) + ":" + String(m % 60).padStart(2, "0") + (h < 12 ? " AM" : " PM");
  }

  /* Open / closed line ------------------------------------------------------- */
  function updateOpenStatus() {
    const { minutes } = cafeNow();
    const isOpen = minutes >= HOURS.open || minutes < HOURS.close - 1440;
    $$("[data-open-status]").forEach((el) => {
      el.textContent = isOpen
        ? "Open now until " + formatTime(HOURS.close)
        : "Closed now. Opens at " + formatTime(HOURS.open);
    });
  }
  updateOpenStatus();
  setInterval(updateOpenStatus, 60000);

  /* Skip link (also works where 404.html sets a <base>) ----------------------- */
  const skip = $(".skip-link");
  if (skip) {
    skip.addEventListener("click", (e) => {
      e.preventDefault();
      const main = $("#main");
      main.focus({ preventScroll: true });
      main.scrollIntoView();
    });
  }

  /* Mobile navigation ---------------------------------------------------------- */
  const navToggle = $(".nav-toggle");
  const nav = $(".site-nav");
  if (navToggle && nav) {
    const setNav = (open) => {
      nav.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    };
    navToggle.addEventListener("click", () => setNav(!nav.classList.contains("is-open")));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setNav(false); navToggle.focus(); }
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".site-header")) setNav(false);
    });
  }

  /* Scroll reveals --------------------------------------------------------------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* Review carousel ----------------------------------------------------------
     Changes by itself while on screen. Stops on hover, a tap or keyboard focus,
     or with the Pause button that appears when reached with the Tab key. */
  const carousel = $("#review-carousel");
  const slides = carousel ? $$(".review-slide", carousel) : [];
  if (slides.length > 1) {
    const toggle = $("#review-toggle");
    const list = $("#review-slides");
    let index = 0;
    let timer = 0;
    let paused = false;
    let onScreen = !("IntersectionObserver" in window);

    const schedule = () => {
      clearTimeout(timer);
      if (paused || !onScreen || document.hidden || carousel.matches(":hover") || $(":focus-visible", carousel)) return;
      const words = slides[index].textContent.trim().split(/\s+/).length;
      timer = setTimeout(() => show(index + 1), 4500 + words * 120); // longer reviews stay longer
    };
    const show = (n) => {
      index = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle("is-current", i === index));
      schedule();
    };
    const setPaused = (value) => {
      paused = value;
      toggle.textContent = paused ? "Play reviews" : "Pause reviews";
      list.setAttribute("aria-live", paused ? "polite" : "off");
      schedule();
    };

    carousel.classList.add("is-carousel");
    $("#review-controls").hidden = false;
    $("#review-prev").addEventListener("click", () => show(index - 1));
    $("#review-next").addEventListener("click", () => show(index + 1));
    // Read reviews out only while someone is using the buttons
    carousel.addEventListener("focusin", () => list.setAttribute("aria-live", "polite"));
    carousel.addEventListener("focusout", () => list.setAttribute("aria-live", "off"));
    toggle.addEventListener("click", () => setPaused(!paused));
    ["mouseenter", "mouseleave", "focusin"].forEach((e) => carousel.addEventListener(e, schedule));
    carousel.addEventListener("focusout", () => setTimeout(schedule));
    document.addEventListener("visibilitychange", schedule);
    if (!onScreen) {
      new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; schedule(); }, { threshold: 0.4 }).observe(carousel);
    }
    setPaused(paused);
    show(0);
  }

  /* Background video ----------------------------------------------------------------
     Autoplay starts here rather than with the HTML attribute, so visitors who prefer
     reduced motion never see it move, and the file loads only when it is near view. */
  const video = $("#visit-video");
  const videoToggle = $("#video-toggle");
  if (video && videoToggle) {
    let userPaused = reducedMotion.matches;
    const syncToggle = () => {
      const playing = !video.paused;
      videoToggle.setAttribute("aria-label", playing ? "Pause background video" : "Play background video");
      $(".icon-pause", videoToggle).toggleAttribute("hidden", !playing);
      $(".icon-play", videoToggle).toggleAttribute("hidden", playing);
    };
    const play = () => { const p = video.play(); if (p) p.catch(syncToggle); };

    video.muted = true;
    video.addEventListener("play", syncToggle);
    video.addEventListener("pause", syncToggle);
    // Missing or unsupported file: keep the poster, drop the control
    const giveUp = () => { videoToggle.hidden = true; };
    video.addEventListener("error", giveUp);
    $$("source", video).forEach((s) => s.addEventListener("error", giveUp));

    videoToggle.hidden = false;
    syncToggle();
    videoToggle.addEventListener("click", () => {
      if (video.paused) { userPaused = false; play(); } else { userPaused = true; video.pause(); }
    });
    reducedMotion.addEventListener("change", (e) => {
      if (e.matches) { userPaused = true; video.pause(); }
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        const visible = entries[entries.length - 1].isIntersecting;
        if (visible && !userPaused) play();
        else if (!visible && !video.paused) video.pause();
      }, { rootMargin: "200px 0px" }).observe(video);
    } else if (!userPaused) {
      play();
    }
  }

  /* Filters (menu and gallery) -------------------------------------------------------- */
  function setupFilters(bar, items, onChange) {
    const buttons = $$("[data-filter]", bar);
    const apply = (value) => {
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === value)));
      items.forEach((item) => { item.hidden = value !== "all" && item.dataset.category !== value; });
      if (onChange) onChange(value);
    };
    buttons.forEach((b) => b.addEventListener("click", () => apply(b.dataset.filter)));
    bar.hidden = false;
    return apply;
  }

  const menuBar = $("#menu-filters");
  if (menuBar) {
    const groups = $$(".menu-group");
    const status = $("#menu-status");
    const apply = setupFilters(menuBar, groups, (value) => {
      const shown = groups.filter((g) => !g.hidden);
      const count = shown.reduce((n, g) => n + $$(".menu-item", g).length, 0);
      status.textContent = count + " items" + (value === "all" ? "" : " in " + $("h2", shown[0]).textContent);
      shown.forEach((g) => $$(".reveal", g).concat(g).forEach((el) => el.classList.add("is-in")));
      // Bring the list back into view if the visitor filtered from far down the page
      const list = $("#menu-groups");
      if (list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: "start" });
    });
    // menu.html#cold opens with that filter on
    const applyHash = () => {
      const group = groups.find((g) => "#" + g.id === location.hash);
      apply(group ? group.dataset.category : "all");
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
  }

  /* Gallery and lightbox ------------------------------------------------------------------ */
  const gallery = $("#gallery");
  const lightbox = $("#lightbox");
  if (gallery && lightbox) {
    const sections = $$("[data-category]", gallery);
    const visibleShots = () => sections.filter((s) => !s.hidden).flatMap((s) => $$(".shot", s));
    const status = $("#gallery-status");
    const applyGallery = setupFilters($("#gallery-filters"), sections, () => {
      const n = visibleShots().length;
      status.textContent = n + (n === 1 ? " photo" : " photos");
      $$(".reveal", gallery).forEach((i) => i.classList.add("is-in"));
    });
    applyGallery("all");

    const image = $("#lightbox-image");
    const caption = $("#lightbox-caption");
    const counter = $("#lightbox-counter");
    let set = [];
    let index = 0;
    let opener = null;

    const show = (i) => {
      index = (i + set.length) % set.length;
      const src = $("img", set[index]);
      image.src = set[index].dataset.full || src.currentSrc || src.src;
      image.alt = src.alt;
      caption.textContent = set[index].dataset.caption;
      counter.textContent = (index + 1) + " of " + set.length;
    };
    const open = (button) => {
      opener = button;
      set = visibleShots();
      show(set.indexOf(button));
      // Keep the page from shifting when its scrollbar disappears
      const bar = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.classList.add("scroll-locked");
      document.body.style.paddingRight = bar ? bar + "px" : "";
      lightbox.showModal();
      $("#lightbox-close").focus();
    };

    gallery.addEventListener("click", (e) => {
      const button = e.target.closest(".shot");
      if (button) open(button);
    });
    $("#lightbox-prev").addEventListener("click", () => show(index - 1));
    $("#lightbox-next").addEventListener("click", () => show(index + 1));
    $("#lightbox-close").addEventListener("click", () => lightbox.close());

    // Esc is handled by <dialog>; every way of closing ends up here
    lightbox.addEventListener("close", () => {
      document.documentElement.classList.remove("scroll-locked");
      document.body.style.paddingRight = "";
      if (opener) opener.focus();
    });
    lightbox.addEventListener("click", (e) => {
      if (e.target.classList.contains("lightbox-stage")) lightbox.close();
    });
    lightbox.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); }
      else if (e.key === "Tab") {
        const f = $$("button", lightbox);
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    let start = null;
    const stage = $(".lightbox-stage", lightbox);
    stage.addEventListener("touchstart", (e) => {
      start = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      start = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* Reservation form ----------------------------------------------------------------------------- */
  const form = $("#reserve-form");
  if (form) {
    const f = {
      name: $("#res-name"), phone: $("#res-phone"), date: $("#res-date"),
      time: $("#res-time"), guests: $("#res-guests")
    };
    const status = $("#form-status");

    const refreshDates = () => {
      const today = cafeNow().date;
      f.date.min = today;
      f.date.max = addDays(today, MAX_DAYS_AHEAD);
    };

    // Slots run 11:00 AM to 12:30 AM. Those after midnight belong to the chosen evening.
    const isSlotOpen = (date, mins) => {
      const now = cafeNow();
      return date !== now.date || mins > now.minutes;
    };
    const fillTimes = () => {
      const keep = f.time.value;
      f.time.length = 1;
      for (let t = HOURS.open; t < HOURS.close; t += HOURS.slot) {
        if (f.date.value && !isSlotOpen(f.date.value, t)) continue;
        f.time.add(new Option(formatTime(t) + (t >= 1440 ? " (after midnight)" : ""), String(t)));
      }
      f.time.value = keep;
      if (f.time.selectedIndex < 0) f.time.value = "";
    };

    const checks = {
      name: (v) => (v.trim().length < 2 ? "Enter your name." : ""),
      phone: (v) => {
        const n = v.replace(/[\s().-]/g, "");
        const indian = /^(?:\+?91|0)?[6-9]\d{9}$/.test(n);
        const international = /^\+(?!91)[1-9]\d{7,14}$/.test(n);
        return indian || international ? "" : "Enter a 10-digit mobile number, or start with + and your country code.";
      },
      date: (v) => {
        if (!v) return "Choose a date.";
        const today = cafeNow().date;
        if (v < today) return "That date has passed. Choose today or later.";
        if (v > addDays(today, MAX_DAYS_AHEAD)) return "Choose a date within the next " + MAX_DAYS_AHEAD + " days.";
        return "";
      },
      time: (v) => {
        if (!v) return "Choose a time.";
        const t = Number(v);
        if (t < HOURS.open || t >= HOURS.close) return "Choose a time between 11:00 AM and 12:30 AM.";
        return isSlotOpen(f.date.value, t) ? "" : "That time has passed. Choose a later one.";
      },
      guests: (v) => {
        const n = Number(v);
        return Number.isInteger(n) && n >= 1 && n <= MAX_GUESTS
          ? "" : "Enter between 1 and " + MAX_GUESTS + " guests. For larger groups, call us.";
      }
    };
    const validate = (key) => {
      const message = checks[key](f[key].value);
      $("#" + f[key].id + "-error").textContent = message;
      if (message) f[key].setAttribute("aria-invalid", "true");
      else f[key].removeAttribute("aria-invalid");
      return !message;
    };

    refreshDates();
    fillTimes();
    f.date.addEventListener("change", fillTimes);
    Object.keys(f).forEach((key) => {
      f[key].addEventListener("change", () => validate(key));
      f[key].addEventListener("input", () => { if (f[key].hasAttribute("aria-invalid")) validate(key); });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      refreshDates();
      status.textContent = "";
      const bad = Object.keys(f).filter((key) => !validate(key));
      if (bad.length) { f[bad[0]].focus(); return; }

      const mins = Number(f.time.value);
      let when = formatTime(mins);
      if (mins >= 1440) when += " (after midnight, so early " + formatDate(addDays(f.date.value, 1)) + ")";
      const text = [
        "Hi PHASE 1, I'd like to reserve a table.",
        "",
        "Name: " + f.name.value.trim(),
        "Phone: " + f.phone.value.trim(),
        "Date: " + formatDate(f.date.value),
        "Time: " + when,
        "Guests: " + Number(f.guests.value)
      ].join("\n");
      const url = "https://wa.me/" + CONTACT.whatsapp + "?text=" + encodeURIComponent(text);

      status.textContent = "WhatsApp should now be open with your request. Press send there, and we'll reply to confirm. ";
      const retry = document.createElement("a");
      retry.href = url;
      retry.target = "_blank";
      retry.rel = "noopener noreferrer";
      retry.dataset.testid = "reserve-whatsapp-retry";
      retry.textContent = "Open WhatsApp again";
      status.append(retry);

      const win = window.open(url, "_blank");
      if (win) win.opener = null;
      else window.location.href = url; // pop-up blocked
    });
  }
})();
