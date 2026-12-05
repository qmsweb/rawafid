/* ============================================================
   الواجهة: شاشة التحميل، شريط الجولة، بطاقة المحطة، واللوحة الجانبية.
   RTL بالكامل، وكل النصوص العربية.
   ============================================================ */

const pad2 = (value) => String(value).padStart(2, "0");

export class MuseumUI {
  constructor(options) {
    this.stations = options.stations || [];
    this.onNext = options.onNext;
    this.onPrev = options.onPrev;
    this.onSelect = options.onSelect;
    this.onToggleFree = options.onToggleFree;
    this.onEnter = options.onEnter;
    this.entered = false;
    this.panelOpen = false;

    this.el = {
      loading: document.getElementById("loading"),
      loadingBar: document.getElementById("loading-bar"),
      loadingStatus: document.getElementById("loading-status"),
      loadingProgress: document.getElementById("loading-progress"),
      enter: document.getElementById("enter-museum"),
      stationNumber: document.getElementById("station-number"),
      stationTitle: document.getElementById("station-title"),
      stationLine: document.getElementById("station-line"),
      dots: document.getElementById("tour-dots"),
      prev: document.getElementById("tour-prev"),
      next: document.getElementById("tour-next"),
      currentName: document.getElementById("station-current"),
      free: document.getElementById("tour-free"),
      panel: document.getElementById("side-panel"),
      panelTitle: document.getElementById("panel-title"),
      panelBody: document.getElementById("panel-body"),
      panelClose: document.getElementById("panel-close"),
      topbar: document.getElementById("topbar")
    };

    this._buildDots();
    this._bind();
  }

  get isPanelOpen() {
    return this.panelOpen;
  }

  _buildDots() {
    if (!this.el.dots) return;
    this.el.dots.innerHTML = "";
    this.dotButtons = this.stations.map((station, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tour-dot";
      button.setAttribute("aria-label", `المحطة ${index + 1}: ${station.title}`);
      button.title = station.title;
      button.addEventListener("click", () => this.onSelect?.(index));
      this.el.dots.appendChild(button);
      return button;
    });
  }

  _bind() {
    this.el.prev?.addEventListener("click", () => this.onPrev?.());
    this.el.next?.addEventListener("click", () => this.onNext?.());
    this.el.free?.addEventListener("click", () => this.onToggleFree?.());
    this.el.enter?.addEventListener("click", () => {
      this.enter();
      this.onEnter?.();
    });
    this.el.panelClose?.addEventListener("click", () => this.closePanel());
  }

  setProgress(ratio, label) {
    const value = Math.max(0, Math.min(1, ratio));
    if (this.el.loadingBar) this.el.loadingBar.style.width = `${value * 100}%`;
    if (this.el.loadingStatus && label) this.el.loadingStatus.textContent = label;
    if (this.el.loadingProgress) {
      this.el.loadingProgress.setAttribute("aria-valuenow", String(Math.round(value * 100)));
    }
  }

  setReady() {
    this.setProgress(1, "المعرض جاهز");
    if (this.el.enter) this.el.enter.disabled = false;
    this.el.loading?.classList.add("is-ready");
  }

  enter() {
    if (this.entered) return;
    this.entered = true;
    document.body.classList.add("museum-entered");
    this.el.loading?.classList.add("is-hidden");
  }

  setStation(index) {
    const station = this.stations[index];
    if (!station) return;

    if (this.el.stationNumber) {
      this.el.stationNumber.textContent = `${pad2(index + 1)} / ${pad2(this.stations.length)}`;
      this.el.stationNumber.dir = "ltr";
    }
    if (this.el.stationTitle) this.el.stationTitle.textContent = station.title;
    if (this.el.stationLine) this.el.stationLine.textContent = station.line;

    this.dotButtons?.forEach((button, dotIndex) => {
      const active = dotIndex === index;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });

    if (this.el.prev) this.el.prev.disabled = index <= 0;
    if (this.el.next) this.el.next.disabled = index >= this.stations.length - 1;

    if (this.el.currentName) this.el.currentName.textContent = station.title;
  }

  openPanel(data) {
    if (!data || !this.el.panel) return;
    if (this.el.panelTitle) this.el.panelTitle.textContent = data.title || "";
    if (this.el.panelBody) {
      this.el.panelBody.innerHTML = "";
      const paragraphs = String(data.body || "").split("\n");
      for (const paragraph of paragraphs) {
        if (!paragraph.trim()) continue;
        const p = document.createElement("p");
        p.textContent = paragraph;
        this.el.panelBody.appendChild(p);
      }
    }
    this.panelOpen = true;
    this.el.panel.classList.add("is-open");
    this.el.panel.setAttribute("aria-hidden", "false");
  }

  openInteractive(type, content) {
    if (!this.el.panel) return;
    const title =
      type === "lab" ? "المختبر — صنّف الدليل" : "التقويم — اختبر فهمك";
    if (this.el.panelTitle) this.el.panelTitle.textContent = title;
    if (this.el.panelBody) {
      this.el.panelBody.innerHTML = "";
      if (type === "lab") this._buildLab(content);
      else this._buildQuiz(content);
    }
    this.panelOpen = true;
    this.el.panel.classList.add("is-open");
    this.el.panel.setAttribute("aria-hidden", "false");
  }

  _buildLab(content) {
    const lab = content?.lab || {};
    const categories = lab.categories || [];
    const cards = lab.cards || [];
    const body = this.el.panelBody;

    const counter = document.createElement("p");
    counter.className = "interactive-counter";
    counter.textContent = `0 / ${cards.length} صحيح`;
    body.appendChild(counter);

    let correctCount = 0;
    const updateCounter = () => {
      counter.textContent = `${correctCount} / ${cards.length} صحيح`;
    };

    const list = document.createElement("div");
    list.className = "interactive-cards";
    body.appendChild(list);

    cards.forEach((card) => {
      const item = document.createElement("div");
      item.className = "interactive-card";
      const text = document.createElement("p");
      text.textContent = card.text;
      item.appendChild(text);

      const actions = document.createElement("div");
      actions.className = "interactive-actions";
      categories.forEach((cat) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = cat.label;
        btn.className = "interactive-btn";
        btn.addEventListener("click", () => {
          if (item.dataset.done) return;
          item.dataset.done = "1";
          const ok = card.category === cat.id;
          if (ok) correctCount += 1;
          btn.classList.add(ok ? "is-correct" : "is-wrong");
          const why = document.createElement("p");
          why.className = "interactive-why";
          why.textContent = (ok ? "✓ صحيح — " : "✗ — ") + card.why;
          item.appendChild(why);
          updateCounter();
        });
        actions.appendChild(btn);
      });
      item.appendChild(actions);
      list.appendChild(item);
    });

    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "interactive-reset";
    reset.textContent = "إعادة";
    reset.addEventListener("click", () => this._buildLab(content));
    body.appendChild(reset);
  }

  _buildQuiz(content) {
    const quiz = content?.quiz || {};
    const questions = quiz.questions || [];
    const body = this.el.panelBody;

    const counter = document.createElement("p");
    counter.className = "interactive-counter";
    counter.textContent = `0 / ${questions.length} صحيح`;
    body.appendChild(counter);

    let correctCount = 0;
    const updateCounter = () => {
      counter.textContent = `${correctCount} / ${questions.length} صحيح`;
    };

    questions.forEach((q, qi) => {
      const item = document.createElement("div");
      item.className = "interactive-card";
      const qtext = document.createElement("p");
      qtext.className = "interactive-question";
      qtext.textContent = `${qi + 1}. ${q.question}`;
      item.appendChild(qtext);

      const actions = document.createElement("div");
      actions.className = "interactive-choices";
      q.choices.forEach((choice, ci) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = choice;
        btn.className = "interactive-btn";
        btn.addEventListener("click", () => {
          if (item.dataset.done) return;
          item.dataset.done = "1";
          const ok = q.answer === ci;
          if (ok) correctCount += 1;
          actions.querySelectorAll(".interactive-btn").forEach((b, bi) => {
            if (bi === q.answer) b.classList.add("is-correct");
            else if (bi === ci) b.classList.add("is-wrong");
          });
          const why = document.createElement("p");
          why.className = "interactive-why";
          why.textContent = (ok ? "✓ صحيح — " : "✗ — ") + q.explain;
          item.appendChild(why);
          updateCounter();
        });
        actions.appendChild(btn);
      });
      item.appendChild(actions);
      body.appendChild(item);
    });

    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "interactive-reset";
    reset.textContent = "إعادة";
    reset.addEventListener("click", () => this._buildQuiz(content));
    body.appendChild(reset);
  }

  closePanel() {
    this.panelOpen = false;
    this.el.panel?.classList.remove("is-open");
    this.el.panel?.setAttribute("aria-hidden", "true");
  }

  setFree(enabled) {
    if (!this.el.free) return;
    this.el.free.classList.toggle("is-active", enabled);
    this.el.free.setAttribute("aria-pressed", enabled ? "true" : "false");
    this.el.free.textContent = enabled ? "إنهاء التجول" : "تجول حر";
  }

  setQuality(quality) {
    document.body.dataset.quality = quality;
  }
}
