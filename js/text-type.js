/**
 * TextType — vanilla JS port (React Bits / shadcn pattern)
 * Typing effect with optional word highlight, no React/GSAP required.
 */
class TextType {
  constructor(element, options = {}) {
    if (!element) return;

    this.element = element;
    this.options = {
      text: "",
      texts: null,
      typingSpeed: 50,
      initialDelay: 0,
      pauseDuration: 2000,
      deletingSpeed: 30,
      loop: true,
      showCursor: true,
      hideCursorWhileTyping: false,
      hideCursorOnComplete: false,
      cursorCharacter: "|",
      cursorBlinkDuration: 0.5,
      variableSpeed: null,
      startOnVisible: false,
      reverseMode: false,
      highlight: null,
      onSentenceComplete: null,
      onComplete: null,
      ...options,
    };

    const raw = this.options.texts ?? this.options.text;
    this.textArray = Array.isArray(raw) ? raw : [raw];

    this.displayedText = "";
    this.currentCharIndex = 0;
    this.isDeleting = false;
    this.currentTextIndex = 0;
    this.isVisible = !this.options.startOnVisible;
    this.timeoutId = null;
    this.observer = null;

    this.fallbackText = this.textArray.join(" ");
    this.initDOM();
    this.bindVisibility();
    this.start();
  }

  initDOM() {
    this.element.classList.add("text-type");
    this.element.setAttribute("aria-live", "polite");

    this.contentEl = document.createElement("span");
    this.contentEl.className = "text-type__content";

    this.cursorEl = document.createElement("span");
    this.cursorEl.className = "text-type__cursor";
    this.cursorEl.setAttribute("aria-hidden", "true");
    this.cursorEl.textContent = this.options.cursorCharacter;
    this.cursorEl.style.setProperty(
      "--blink-duration",
      `${this.options.cursorBlinkDuration}s`
    );

    this.element.replaceChildren(this.contentEl);
    if (this.options.showCursor) {
      this.element.appendChild(this.cursorEl);
    }
  }

  bindVisibility() {
    if (!this.options.startOnVisible) {
      this.isVisible = true;
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.isVisible = true;
            this.tick();
          }
        });
      },
      { threshold: 0.1 }
    );

    this.observer.observe(this.element);
  }

  start() {
    if (this.currentCharIndex === 0 && !this.isDeleting && this.displayedText === "") {
      this.timeoutId = setTimeout(() => this.tick(), this.options.initialDelay);
    } else {
      this.tick();
    }
  }

  getRandomSpeed() {
    const { variableSpeed, typingSpeed } = this.options;
    if (!variableSpeed) return typingSpeed;
    const { min, max } = variableSpeed;
    return Math.random() * (max - min) + min;
  }

  getCurrentText() {
    const current = this.textArray[this.currentTextIndex] ?? "";
    return this.options.reverseMode
      ? current.split("").reverse().join("")
      : current;
  }

  escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  renderContent(text) {
    const { highlight } = this.options;
    if (!highlight?.word) {
      this.contentEl.textContent = text;
      return;
    }

    const { word, tag = "em" } = highlight;
    const idx = text.indexOf(word);

    if (idx === -1) {
      for (let len = word.length - 1; len > 0; len -= 1) {
        const partial = word.slice(0, len);
        if (text.endsWith(partial)) {
          const before = text.slice(0, -len);
          this.contentEl.innerHTML =
            this.escapeHtml(before) + this.escapeHtml(partial);
          return;
        }
      }
      this.contentEl.textContent = text;
      return;
    }

    const before = this.escapeHtml(text.slice(0, idx));
    const highlighted = this.escapeHtml(text.slice(idx, idx + word.length));
    const after = this.escapeHtml(text.slice(idx + word.length));

    if (highlighted.length === word.length) {
      this.contentEl.innerHTML =
        `${before}<${tag}>${highlighted}</${tag}>${after}`;
    } else {
      this.contentEl.innerHTML = before + highlighted + after;
    }
  }

  updateCursor() {
    if (!this.options.showCursor || !this.cursorEl) return;

    const currentText = this.getCurrentText();
    const typing =
      this.currentCharIndex < currentText.length || this.isDeleting;
    const hideWhileTyping =
      this.options.hideCursorWhileTyping && typing;

    this.cursorEl.classList.toggle(
      "text-type__cursor--hidden",
      hideWhileTyping
    );
  }

  tick() {
    if (!this.isVisible) return;

    clearTimeout(this.timeoutId);

    const currentText = this.getCurrentText();
    const isLastText = this.currentTextIndex === this.textArray.length - 1;
    const speed = this.options.variableSpeed
      ? this.getRandomSpeed()
      : this.options.typingSpeed;

    if (this.isDeleting) {
      if (this.displayedText === "") {
        this.isDeleting = false;

        if (this.options.onSentenceComplete) {
          this.options.onSentenceComplete(
            this.textArray[this.currentTextIndex],
            this.currentTextIndex
          );
        }

        if (isLastText && !this.options.loop) {
          this.finish();
          return;
        }

        this.currentTextIndex = (this.currentTextIndex + 1) % this.textArray.length;
        this.currentCharIndex = 0;
        this.timeoutId = setTimeout(() => this.tick(), this.options.pauseDuration);
      } else {
        this.timeoutId = setTimeout(() => {
          this.displayedText = this.displayedText.slice(0, -1);
          this.renderContent(this.displayedText);
          this.updateCursor();
          this.tick();
        }, this.options.deletingSpeed);
      }
      return;
    }

    if (this.currentCharIndex < currentText.length) {
      this.timeoutId = setTimeout(() => {
        this.displayedText += currentText[this.currentCharIndex];
        this.currentCharIndex += 1;
        this.renderContent(this.displayedText);
        this.updateCursor();
        this.tick();
      }, speed);
      return;
    }

    if (isLastText && !this.options.loop) {
      this.finish();
      return;
    }

    this.timeoutId = setTimeout(() => {
      this.isDeleting = true;
      this.updateCursor();
      this.tick();
    }, this.options.pauseDuration);
  }

  finish() {
    this.renderContent(this.displayedText);
    this.updateCursor();
    this.element.classList.add("is-complete");

    if (this.options.hideCursorOnComplete && this.cursorEl) {
      this.cursorEl.classList.add("text-type__cursor--done");
    }

    if (this.options.onComplete) {
      this.options.onComplete(this.displayedText);
    }
  }

  destroy() {
    clearTimeout(this.timeoutId);
    if (this.observer) this.observer.disconnect();
  }

  static showFallback(element, html) {
    if (!element) return;
    element.classList.add("text-type", "is-complete");
    element.innerHTML = html;
  }
}

window.TextType = TextType;
