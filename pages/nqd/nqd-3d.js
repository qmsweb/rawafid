/* ============================================================
   «النقد الحديث» — طبقة العناصر ثلاثية الأبعاد
   منشور ورقي ثلاثي، حلقة رواد، بطاقات مفاهيم.
   لا تعتمد على app.js ولا تعدّله.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ----------------------------------------------------------
     منشور الثلاثية: خطوات 120° + سحب يُقرّب لأقرب خطوة
     ---------------------------------------------------------- */
  var prism = document.querySelector("[data-prism-3d]");

  if (prism) {
    var stepDeg = 120;
    var angle = 0;
    var dragging = false;
    var pointerId = null;
    var startX = 0;
    var startAngle = 0;
    var snapFrame = 0;

    function renderPrism() {
      prism.style.transform = "rotateY(" + angle + "deg)";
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

    renderPrism();
  }

  /* ----------------------------------------------------------
     حلقة الرواد: دوران أفقي بأزرار
     ---------------------------------------------------------- */
  var ring = document.querySelector("[data-ring]");

  if (ring) {
    var ringCards = ring.querySelectorAll(".nqd-ring__card");
    var ringStatus = document.getElementById("nqd-ring-status");
    var ringIndex = 0;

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

    document.querySelectorAll("[data-ring-dir]").forEach(function (button) {
      button.addEventListener("click", function () {
        var direction = Number(button.getAttribute("data-ring-dir")) || 1;
        ringIndex = (ringIndex + direction + ringCards.length) % ringCards.length;
        renderRing();
      });
    });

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
})();
