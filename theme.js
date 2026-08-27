/* ==========================================================================
   SIMSEO REALTORS — shared behavior
   Navbar scroll state + mobile toggle, scroll-spy, eased anchor scrolling,
   reveal-on-scroll, a shared modal system, and a full-size photo lightbox.

   All interaction is wired here via data attributes instead of inline
   onclick="" handlers scattered across every page:
     - data-open-modal="modalId"   click opens #modalId
                                    (visitModal reads the location from the
                                    closest [data-location]; vehicleModal
                                    reads the vehicle name from the closest
                                    [data-name])
     - data-close-modal            click closes the containing .modal
     - data-lightbox                on an <img>: click opens the full-size
                                    photo viewer instead of any modal/form
     - data-close-lightbox          click closes the lightbox

   All gated on prefers-reduced-motion.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------------
     Navbar scrolled state
  --------------------------------------------------------------------- */
  var navbar = document.getElementById("navbar");
  if (navbar) {
    window.addEventListener(
      "scroll",
      function () {
        navbar.classList.toggle("scrolled", window.scrollY > 30);
      },
      { passive: true }
    );
  }

  /* ---------------------------------------------------------------------
     Mobile nav toggle
  --------------------------------------------------------------------- */
  var toggle = document.querySelector(".nav-toggle");
  var navlinks = document.querySelector(".navlinks");
  if (toggle && navlinks) {
    toggle.addEventListener("click", function () {
      navlinks.classList.toggle("open");
    });
    navlinks.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        navlinks.classList.remove("open");
      });
    });
  }

  /* ---------------------------------------------------------------------
     Scroll-spy (anchors within the current page only)
  --------------------------------------------------------------------- */
  var navA = Array.prototype.slice.call(document.querySelectorAll("[data-nav]"));
  var sections = navA
    .map(function (a) {
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) !== "#") return null;
      return document.getElementById(href.slice(1));
    })
    .filter(Boolean);

  function setActive(id) {
    navA.forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("href") === "#" + id);
    });
  }

  if ("IntersectionObserver" in window && sections.length) {
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach(function (s) {
      spy.observe(s);
    });
  }

  /* ---------------------------------------------------------------------
     Eased anchor scrolling
  --------------------------------------------------------------------- */
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function smoothScrollTo(targetY, duration) {
    if (reduceMotion) {
      window.scrollTo(0, targetY);
      return;
    }
    var startY = window.scrollY,
      dist = targetY - startY,
      startTime = null;
    function step(ts) {
      if (!startTime) startTime = ts;
      var p = Math.min((ts - startTime) / duration, 1);
      window.scrollTo(0, startY + dist * easeInOutCubic(p));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var href = a.getAttribute("href");
      if (!href || href === "#") return;
      var target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      smoothScrollTo(target.getBoundingClientRect().top + window.scrollY - 70, 900);
      history.pushState(null, "", href);
    });
  });

  /* ---------------------------------------------------------------------
     Reveal on scroll

     Safety net: this only ever animates decorative elements (headings,
     badges, the manager bio card) — real inventory content (property and
     vehicle cards) is never gated behind this, so a JS/observer failure
     can't hide anything a visitor actually came to see. As a second layer
     of defense, anything still unrevealed 1.6s after load is force-shown,
     so even the decorative elements can't get stuck invisible if a
     browser extension, slow script load, or edge-case timing keeps the
     observer from firing.
  --------------------------------------------------------------------- */
  if ("IntersectionObserver" in window) {
    var ro = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry, i) {
          if (entry.isIntersecting) {
            setTimeout(function () {
              entry.target.classList.add("in-view");
            }, (i % 6) * 60);
            ro.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
    );
    document.querySelectorAll(".reveal, .card").forEach(function (el) {
      ro.observe(el);
    });
  } else {
    document.querySelectorAll(".reveal, .card").forEach(function (el) {
      el.classList.add("in-view");
    });
  }

  setTimeout(function () {
    document.querySelectorAll(".reveal:not(.in-view)").forEach(function (el) {
      el.classList.add("in-view");
    });
  }, 1600);

  /* ---------------------------------------------------------------------
     Shared modal system (booking / inquiry forms)
     Any trigger: <button data-open-modal="visitModal">…</button>
  --------------------------------------------------------------------- */
  function openModal(modal, trigger) {
    if (!modal) return;

    if (modal.id === "visitModal") {
      var locationField = document.getElementById("locationInput");
      var source = trigger && trigger.closest("[data-location]");
      if (locationField) locationField.value = source ? source.getAttribute("data-location") : "";
    }
    if (modal.id === "vehicleModal") {
      var vehicleField = document.getElementById("vehicleInput");
      var vSource = trigger && trigger.closest("[data-name]");
      if (vehicleField) vehicleField.value = vSource ? vSource.getAttribute("data-name") : "";
    }

    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove("open");
    if (!document.querySelector(".modal.open, .lightbox.open")) {
      document.body.style.overflow = "";
    }
  }

  document.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-open-modal]");
    if (opener) {
      e.preventDefault();
      var modal = document.getElementById(opener.getAttribute("data-open-modal"));
      openModal(modal, opener);
      return;
    }
    var closer = e.target.closest("[data-close-modal]");
    if (closer) {
      closeModal(closer.closest(".modal"));
      return;
    }
    // Clicking the modal backdrop itself (not its content) closes it.
    if (e.target.classList.contains("modal") && e.target.classList.contains("open")) {
      closeModal(e.target);
    }
  });

  /* ---------------------------------------------------------------------
     Full-size photo lightbox
     Any trigger: <img data-lightbox src="…" alt="…">
  --------------------------------------------------------------------- */
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightboxImage");
  var lightboxCaption = document.getElementById("lightboxCaption");

  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    if (lightboxCaption) lightboxCaption.textContent = alt || "";
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".modal.open, .lightbox.open")) {
      document.body.style.overflow = "";
    }
  }

  document.addEventListener("click", function (e) {
    var img = e.target.closest("img[data-lightbox]");
    if (img) {
      e.preventDefault();
      e.stopPropagation();
      openLightbox(img.currentSrc || img.src, img.getAttribute("alt"));
      return;
    }
    if (e.target.closest("[data-close-lightbox]")) {
      closeLightbox();
      return;
    }
    if (lightbox && e.target === lightbox) {
      closeLightbox();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (lightbox && lightbox.classList.contains("open")) {
      closeLightbox();
      return;
    }
    var openModalEl = document.querySelector(".modal.open");
    if (openModalEl) closeModal(openModalEl);
  });
})();
