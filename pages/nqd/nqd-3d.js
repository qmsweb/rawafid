/* ============================================================
   «النقد الحديث» — طبقة العناصر ثلاثية الأبعاد والتحسينات
   منشور ورقي ثلاثي، حلقة رواد، بطاقات مفاهيم.
   لا تعتمد على app.js ولا تعدّله.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ----------------------------------------------------------
     ترويسة الهاتف: تقلّص عند التمرير + شريط تقدّم القراءة
     ---------------------------------------------------------- */
  var nav = document.getElementById("nqd-nav");
  var progressBar = document.getElementById("nqd-progress-bar");
  var scrollFrame = 0;

  function updateScrollUI() {
    scrollFrame = 0;
    var y = window.scrollY || document.documentElement.scrollTop || 0;

    if (nav) {
      nav.classList.toggle("is-compact", y > 24);
    }

    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    }
  }

  function requestScrollUI() {
    if (scrollFrame) {
      return;
    }
    scrollFrame = window.requestAnimationFrame(updateScrollUI);
  }

  window.addEventListener("scroll", requestScrollUI, { passive: true });
  window.addEventListener("resize", requestScrollUI);
  updateScrollUI();

  /* إبقاء التبويب النشط داخل مدى التمرير الأفقي للترويسة */
  var navMenu = document.getElementById("nqd-menu");

  if (navMenu && "MutationObserver" in window) {
    var navLinks = Array.prototype.slice.call(navMenu.querySelectorAll("a"));

    function centerActiveTab() {
      var active = navMenu.querySelector("a.is-active");
      if (!active) {
        return;
      }
      var menuRect = navMenu.getBoundingClientRect();
      var linkRect = active.getBoundingClientRect();
      if (linkRect.left < menuRect.left + 16 || linkRect.right > menuRect.right - 16) {
        active.scrollIntoView({
          behavior: reduceMotion.matches ? "auto" : "smooth",
          block: "nearest",
          inline: "center"
        });
      }
    }

    var navObserver = new MutationObserver(function () {
      centerActiveTab();
    });

    navLinks.forEach(function (link) {
      navObserver.observe(link, { attributes: true, attributeFilter: ["class"] });
    });
  }

  /* ----------------------------------------------------------
     منشور الثلاثية: خطوات 120° + سحب يُقرّب لأقرب خطوة
     ---------------------------------------------------------- */
  var prism = document.querySelector("[data-prism-3d]");

  if (prism) {
    var hint = document.querySelector("[data-prism-hint]");
    var stepDeg = 120;
    var angle = 0;
    var dragging = false;
    var pointerId = null;
    var startX = 0;
    var startAngle = 0;
    var snapFrame = 0;
    var autoTimer = 0;
    var prismInView = false;
    var prismInteracted = false;
    var autoDelay = 8000;

    function renderPrism() {
      prism.style.transform = "rotateY(" + angle + "deg)";
    }

    function stopPrismAuto() {
      if (autoTimer) {
        window.clearTimeout(autoTimer);
        autoTimer = 0;
      }
    }

    function startPrismAuto() {
      if (reduceMotion.matches || prismInteracted || !prismInView || document.hidden) {
        return;
      }
      stopPrismAuto();
      autoTimer = window.setTimeout(function () {
        autoTimer = 0;
        if (!prismInView || prismInteracted) {
          return;
        }
        angle += stepDeg;
        renderPrism();
        startPrismAuto();
      }, autoDelay);
    }

    function dismissHint() {
      if (hint) {
        hint.classList.add("is-dismissed");
      }
    }

    function snapToStep(target) {
      if (snapFrame) {
        window.cancelAnimationFrame(snapFrame);
      }
      if (reduceMotion.matches) {
        prism.classList.remove("is-dragging");
        angle = target;
        renderPrism();
        return;
      }
      // ننتظر إطارًا واحدًا بلا انتقال حتى يُلتقط الموضع ثم نُحرّك نحو الخطوة
      snapFrame = window.requestAnimationFrame(function () {
        snapFrame = 0;
        prism.classList.remove("is-dragging");
        angle = target;
        renderPrism();
      });
    }

    document.querySelectorAll("[data-prism-dir]").forEach(function (button) {
      button.addEventListener("click", function () {
        var direction = Number(button.getAttribute("data-prism-dir")) || 1;
        if (dragging) {
          return;
        }
        prismInteracted = true;
        dismissHint();
        stopPrismAuto();
        if (snapFrame) {
          window.cancelAnimationFrame(snapFrame);
          snapFrame = 0;
          prism.classList.remove("is-dragging");
        }
        angle += direction * stepDeg;
        renderPrism();
      });
    });

    prism.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      prismInteracted = true;
      dismissHint();
      stopPrismAuto();
      dragging = true;
      prism.classList.add("is-dragging");
      pointerId = event.pointerId;
      startX = event.clientX;
      startAngle = angle;
      try {
        prism.setPointerCapture(pointerId);
      } catch (error) {
        void error;
      }
    });

    prism.addEventListener("pointermove", function (event) {
      if (!dragging || event.pointerId !== pointerId) {
        return;
      }
      // سحب أفقي فقط؛ التمرير الرأسي يبقى للصفحة
      var dx = event.clientX - startX;
      angle = startAngle + dx * 0.5;
      renderPrism();
    });

    function endDrag(event) {
      if (!dragging || (event && event.pointerId !== pointerId)) {
        return;
      }
      dragging = false;
      try {
        prism.releasePointerCapture(pointerId);
      } catch (error) {
        void error;
      }
      pointerId = null;
      snapToStep(Math.round(angle / stepDeg) * stepDeg);
    }

    prism.addEventListener("pointerup", endDrag);
    prism.addEventListener("pointercancel", endDrag);

    if ("IntersectionObserver" in window) {
      var prismObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          prismInView = entry.isIntersecting;
          if (prismInView) {
            startPrismAuto();
          } else {
            stopPrismAuto();
          }
        });
      }, { threshold: 0.2 });
      prismObserver.observe(prism);
    } else {
      prismInView = true;
      startPrismAuto();
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopPrismAuto();
      } else {
        startPrismAuto();
      }
    });

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", function () {
        if (reduceMotion.matches) {
          stopPrismAuto();
        } else {
          startPrismAuto();
        }
      });
    }

    renderPrism();
  }

  /* ----------------------------------------------------------
     حلقة الرواد: دوران أفقي بأزرار، وتُوقف خارج الشاشة
     ---------------------------------------------------------- */
  var ring = document.querySelector("[data-ring]");

  if (ring) {
    var ringCards = ring.querySelectorAll(".nqd-ring__card");
    var ringStatus = document.getElementById("nqd-ring-status");
    var ringIndex = 0;
    var ringTimer = 0;
    var ringInView = false;
    var ringInteracted = false;
    var ringDelay = 9000;

    function renderRing() {
      ring.style.setProperty("--ring-rotate", (-ringIndex * 120) + "deg");
      ringCards.forEach(function (card, index) {
        card.classList.toggle("is-active", index === ringIndex);
        card.classList.toggle("is-side", index !== ringIndex);
      });
      if (!ringStatus || !ringCards.length) {
        return;
      }
      var current = ringCards[ringIndex];
      var title = current ? current.querySelector("h3") : null;
      ringStatus.textContent = (ringIndex + 1) + " / " + ringCards.length
        + (title ? " — " + title.textContent : "");
    }

    function stopRingAuto() {
      if (ringTimer) {
        window.clearTimeout(ringTimer);
        ringTimer = 0;
      }
    }

    function startRingAuto() {
      if (reduceMotion.matches || ringInteracted || !ringInView || document.hidden) {
        return;
      }
      stopRingAuto();
      ringTimer = window.setTimeout(function () {
        ringTimer = 0;
        if (!ringInView || ringInteracted) {
          return;
        }
        ringIndex = (ringIndex + 1) % ringCards.length;
        renderRing();
        startRingAuto();
      }, ringDelay);
    }

    document.querySelectorAll("[data-ring-dir]").forEach(function (button) {
      button.addEventListener("click", function () {
        ringInteracted = true;
        stopRingAuto();
        var direction = Number(button.getAttribute("data-ring-dir")) || 1;
        ringIndex = (ringIndex + direction + ringCards.length) % ringCards.length;
        renderRing();
      });
    });

    if ("IntersectionObserver" in window) {
      var ringObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          ringInView = entry.isIntersecting;
          if (ringInView) {
            startRingAuto();
          } else {
            stopRingAuto();
          }
        });
      }, { threshold: 0.2 });
      ringObserver.observe(ring);
    } else {
      ringInView = true;
      startRingAuto();
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopRingAuto();
      } else {
        startRingAuto();
      }
    });

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", function () {
        if (reduceMotion.matches) {
          stopRingAuto();
        } else {
          startRingAuto();
        }
      });
    }

    renderRing();
  }

  /* ----------------------------------------------------------
     بطاقات المفاهيم: قلب ثلاثي الأبعاد
     ---------------------------------------------------------- */
  document.querySelectorAll("[data-flip]").forEach(function (card) {
    card.addEventListener("click", function () {
      var flipped = !card.classList.contains("is-flipped");
      card.classList.toggle("is-flipped", flipped);
      card.setAttribute("aria-pressed", String(flipped));
    });
  });

  /* ----------------------------------------------------------
     المختبر: مزامنة نقاط الخطوات التسع مع شريط app.js
     ---------------------------------------------------------- */
  var labTrack = document.querySelector(".nqd-lab__track");
  var labSteps = document.querySelectorAll(".nqd-lab__step");

  if (labTrack && labSteps.length) {
    function syncLabSteps() {
      var done = parseInt(labTrack.getAttribute("aria-valuenow"), 10) || 0;
      labSteps.forEach(function (step, index) {
        step.classList.toggle("is-on", index < done);
      });
    }

    if ("MutationObserver" in window) {
      new MutationObserver(syncLabSteps).observe(labTrack, {
        attributes: true,
        attributeFilter: ["aria-valuenow"]
      });
    }
    syncLabSteps();
  }

  /* ----------------------------------------------------------
     الاختبار: إظهار أفضل نتيجة داخل شاشة النتيجة أيضًا
     ---------------------------------------------------------- */
  var quizBest = document.getElementById("nqd-quiz-best");
  var quizResultBest = document.getElementById("nqd-quiz-result-best");

  if (quizBest && quizResultBest) {
    function syncQuizBest() {
      quizResultBest.textContent = quizBest.textContent;
    }

    if ("MutationObserver" in window) {
      new MutationObserver(syncQuizBest).observe(quizBest, {
        childList: true,
        characterData: true,
        subtree: true
      });
    }
    syncQuizBest();
  }
})();
