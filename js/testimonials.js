/**
 * Testimonials shuffle cards — vanilla JS (React Bits pattern)
 */
class TestimonialsShuffle {
  constructor(root, options = {}) {
    this.root = root;
    if (!this.root) return;

    this.options = {
      dragThreshold: 150,
      ...options,
    };

    this.cards = Array.from(this.root.querySelectorAll(".testimonial-card"));
    this.positions = this.cards.map((card) => card.dataset.position || "back");
    this.dragStartX = 0;
    this.dragging = false;
    this.activeCard = null;
    this.counterEl = document.querySelector("[data-testimonials-counter]");
    this.btnNext = document.querySelector("[data-testimonials-next]");

    this.bindEvents();
    this.render();
  }

  bindEvents() {
    this.btnNext?.addEventListener("click", () => this.shuffle());

    this.cards.forEach((card) => {
      card.addEventListener("pointerdown", (e) => this.onPointerDown(e, card));
    });

    window.addEventListener("pointermove", (e) => this.onPointerMove(e));
    window.addEventListener("pointerup", (e) => this.onPointerUp(e));
    window.addEventListener("pointercancel", (e) => this.onPointerUp(e));
  }

  getFrontCard() {
    return this.cards.find((card) => card.dataset.position === "front");
  }

  onPointerDown(e, card) {
    if (card.dataset.position !== "front") return;
    if (e.button !== undefined && e.button !== 0) return;

    this.dragging = true;
    this.activeCard = card;
    this.dragStartX = e.clientX;
    card.classList.add("is-dragging");
    card.setPointerCapture?.(e.pointerId);
  }

  onPointerMove(e) {
    if (!this.dragging || !this.activeCard) return;

    const deltaX = e.clientX - this.dragStartX;
    const rotate = -5 + deltaX * 0.04;
    this.activeCard.style.transform = `rotate(${rotate}deg) translateX(${deltaX}px)`;
  }

  onPointerUp(e) {
    if (!this.dragging || !this.activeCard) return;

    const deltaX = e.clientX - this.dragStartX;
    const card = this.activeCard;

    card.classList.remove("is-dragging");
    card.style.transform = "";

    if (this.dragStartX - e.clientX > this.options.dragThreshold) {
      this.shuffle();
    }

    this.dragging = false;
    this.activeCard = null;
    this.dragStartX = 0;
  }

  shuffle() {
    this.positions.unshift(this.positions.pop());
    this.render();
  }

  render() {
    this.cards.forEach((card, index) => {
      const position = this.positions[index];
      card.dataset.position = position;
      card.classList.remove("testimonial-card--front", "testimonial-card--middle", "testimonial-card--back");
      card.classList.add(`testimonial-card--${position}`);
      card.style.transform = "";
    });

    if (this.counterEl) {
      const frontIndex = this.positions.indexOf("front") + 1;
      this.counterEl.textContent = `${frontIndex} / ${this.cards.length}`;
    }
  }
}

window.TestimonialsShuffle = TestimonialsShuffle;
