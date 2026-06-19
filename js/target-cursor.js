/**
 * TargetCursor — vanilla JS port (React Bits / shadcn pattern)
 * Rotating corner brackets that frame interactive targets on hover.
 */
class TargetCursor {
  constructor(options = {}) {
    this.options = {
      targetSelector: ".cursor-target",
      spinDuration: 2,
      hideDefaultCursor: true,
      hoverDuration: 0.2,
      parallaxOn: true,
      borderWidth: 3,
      cornerSize: 10,
      ...options,
    };

    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;
    this.cursorX = this.mouseX;
    this.cursorY = this.mouseY;
    this.rotation = 0;
    this.spinning = true;
    this.alignRotation = false;
    this.activeStrength = 0;
    this.targetStrength = 0;
    this.activeTarget = null;
    this.targetCorners = null;
    this.cornerPositions = [];
    this.cornerCurrent = [];
    this.leaveHandler = null;
    this.containingBlock = null;
    this.rafId = null;
    this.lastTime = performance.now();
    this.resumeTimeout = null;

    if (this.isMobile()) return;

    this.createDOM();
    this.containingBlock = this.getContainingBlock(this.cursor);
    this.bindEvents();
    this.resetCornerPositions();
    this.loop();
  }

  isMobile() {
    const hasTouch =
      "ontouchstart" in window || navigator.maxTouchPoints > 0;
    const small = window.innerWidth <= 768;
    const ua = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
    return (hasTouch && small) || ua.test(navigator.userAgent.toLowerCase());
  }

  getContainingBlock(element) {
    let node = element?.parentElement;
    while (node && node !== document.documentElement) {
      const style = getComputedStyle(node);
      if (
        style.transform !== "none" ||
        style.perspective !== "none" ||
        style.filter !== "none" ||
        style.willChange.includes("transform") ||
        style.willChange.includes("perspective") ||
        style.willChange.includes("filter") ||
        /paint|layout|strict|content/.test(style.contain)
      ) {
        return node;
      }
      node = node.parentElement;
    }
    return null;
  }

  getContainingBlockOffset() {
    if (!this.containingBlock) return { x: 0, y: 0 };
    const rect = this.containingBlock.getBoundingClientRect();
    return {
      x: rect.left + this.containingBlock.clientLeft,
      y: rect.top + this.containingBlock.clientTop,
    };
  }

  createDOM() {
    this.cursor = document.createElement("div");
    this.cursor.className = "target-cursor-wrapper";
    this.cursor.setAttribute("aria-hidden", "true");
    this.cursor.innerHTML = `
      <div class="target-cursor-dot"></div>
      <div class="target-cursor-corner corner-tl"></div>
      <div class="target-cursor-corner corner-tr"></div>
      <div class="target-cursor-corner corner-br"></div>
      <div class="target-cursor-corner corner-bl"></div>
    `;
    document.body.appendChild(this.cursor);

    this.dot = this.cursor.querySelector(".target-cursor-dot");
    this.corners = Array.from(
      this.cursor.querySelectorAll(".target-cursor-corner")
    );

    if (this.options.hideDefaultCursor) {
      document.body.classList.add("has-target-cursor");
    }
  }

  resetCornerPositions() {
    const { cornerSize } = this.options;
    this.cornerPositions = [
      { x: -cornerSize * 1.5, y: -cornerSize * 1.5 },
      { x: cornerSize * 0.5, y: -cornerSize * 1.5 },
      { x: cornerSize * 0.5, y: cornerSize * 0.5 },
      { x: -cornerSize * 1.5, y: cornerSize * 0.5 },
    ];
    this.cornerCurrent = this.cornerPositions.map((p) => ({ ...p }));
    this.corners.forEach((corner, i) => {
      corner.style.transform = `translate(calc(-50% + ${this.cornerCurrent[i].x}px), calc(-50% + ${this.cornerCurrent[i].y}px))`;
    });
  }

  moveCursor(x, y) {
    const { x: ox, y: oy } = this.getContainingBlockOffset();
    this.cursorX = x - ox;
    this.cursorY = y - oy;
  }

  lerp(a, b, t) {
    return a + (b - a) * t;
  }

  easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  computeTargetCorners(rect) {
    const { borderWidth, cornerSize } = this.options;
    const { x: ox, y: oy } = this.getContainingBlockOffset();
    return [
      { x: rect.left - borderWidth - ox, y: rect.top - borderWidth - oy },
      {
        x: rect.right + borderWidth - cornerSize - ox,
        y: rect.top - borderWidth - oy,
      },
      {
        x: rect.right + borderWidth - cornerSize - ox,
        y: rect.bottom + borderWidth - cornerSize - oy,
      },
      {
        x: rect.left - borderWidth - ox,
        y: rect.bottom + borderWidth - cornerSize - oy,
      },
    ];
  }

  activateTarget(target) {
    if (this.activeTarget === target) return;

    this.deactivateTarget(false);

    if (this.resumeTimeout) {
      clearTimeout(this.resumeTimeout);
      this.resumeTimeout = null;
    }

    this.activeTarget = target;
    this.spinning = false;
    this.rotation = 0;
    this.alignRotation = true;
    this.cursor.classList.add("is-active");

    const rect = target.getBoundingClientRect();
    this.targetCorners = this.computeTargetCorners(rect);
    this.targetStrength = 1;

    this.corners.forEach((corner, i) => {
      const tx = this.targetCorners[i].x - this.cursorX;
      const ty = this.targetCorners[i].y - this.cursorY;
      this.cornerCurrent[i] = { x: tx, y: ty };
      corner.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px))`;
    });

    this.leaveHandler = () => this.deactivateTarget(true);
    target.addEventListener("mouseleave", this.leaveHandler);
  }

  deactivateTarget(resumeSpin = true) {
    if (!this.activeTarget) return;

    if (this.leaveHandler) {
      this.activeTarget.removeEventListener("mouseleave", this.leaveHandler);
    }

    this.activeTarget = null;
    this.leaveHandler = null;
    this.targetCorners = null;
    this.targetStrength = 0;
    this.alignRotation = this.activeStrength > 0.02;
    this.cursor.classList.remove("is-active");

    if (resumeSpin) {
      this.resumeTimeout = setTimeout(() => {
        this.spinning = true;
        this.resumeTimeout = null;
      }, 50);
    }
  }

  bindEvents() {
    this.onMouseMove = (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    };

    this.onMouseOver = (e) => {
      const target = e.target.closest(this.options.targetSelector);
      if (target) this.activateTarget(target);
    };

    this.onMouseDown = () => {
      this.cursor.classList.add("is-pressed");
    };

    this.onMouseUp = () => {
      this.cursor.classList.remove("is-pressed");
    };

    this.onScroll = () => {
      if (!this.activeTarget) return;
      const { x: ox, y: oy } = this.getContainingBlockOffset();
      const mx = this.cursorX + ox;
      const my = this.cursorY + oy;
      const under = document.elementFromPoint(mx, my);
      const stillOver =
        under &&
        (under === this.activeTarget ||
          under.closest(this.options.targetSelector) === this.activeTarget);
      if (!stillOver) this.deactivateTarget(true);
    };

    this.onResize = () => {
      this.containingBlock = this.getContainingBlock(this.cursor);
      if (this.activeTarget) {
        const rect = this.activeTarget.getBoundingClientRect();
        this.targetCorners = this.computeTargetCorners(rect);
      }
    };

    window.addEventListener("mousemove", this.onMouseMove);
    window.addEventListener("mouseover", this.onMouseOver, { passive: true });
    window.addEventListener("mousedown", this.onMouseDown);
    window.addEventListener("mouseup", this.onMouseUp);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    window.addEventListener("resize", this.onResize);
  }

  loop(now = performance.now()) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.cursorX = this.lerp(this.cursorX, this.mouseX - this.getContainingBlockOffset().x, 0.22);
    this.cursorY = this.lerp(this.cursorY, this.mouseY - this.getContainingBlockOffset().y, 0.22);

    const isHovering =
      this.activeTarget || this.targetStrength > 0.02 || this.alignRotation;

    if (isHovering) {
      this.rotation = 0;
    } else if (this.spinning) {
      this.rotation = (this.rotation + (360 / this.options.spinDuration) * dt) % 360;
    }

    if (!this.activeTarget && this.activeStrength < 0.02) {
      this.alignRotation = false;
    }

    this.activeStrength = this.lerp(
      this.activeStrength,
      this.targetStrength,
      this.targetStrength > this.activeStrength ? 0.18 : 0.12
    );

    if (this.targetCorners && this.activeStrength > 0.001) {
      this.corners.forEach((corner, i) => {
        const targetX = this.targetCorners[i].x - this.cursorX;
        const targetY = this.targetCorners[i].y - this.cursorY;
        const idle = this.cornerPositions[i];

        const goalX = this.lerp(idle.x, targetX, this.activeStrength);
        const goalY = this.lerp(idle.y, targetY, this.activeStrength);

        const speed = this.activeStrength >= 0.95 && this.options.parallaxOn ? 0.28 : 0.35;
        this.cornerCurrent[i].x = this.lerp(this.cornerCurrent[i].x, goalX, speed);
        this.cornerCurrent[i].y = this.lerp(this.cornerCurrent[i].y, goalY, speed);

        corner.style.transform = `translate(calc(-50% + ${this.cornerCurrent[i].x}px), calc(-50% + ${this.cornerCurrent[i].y}px))`;
      });
    } else if (this.activeStrength < 0.01 && !this.activeTarget) {
      this.corners.forEach((corner, i) => {
        this.cornerCurrent[i].x = this.lerp(
          this.cornerCurrent[i].x,
          this.cornerPositions[i].x,
          0.2
        );
        this.cornerCurrent[i].y = this.lerp(
          this.cornerCurrent[i].y,
          this.cornerPositions[i].y,
          0.2
        );
        corner.style.transform = `translate(calc(-50% + ${this.cornerCurrent[i].x}px), calc(-50% + ${this.cornerCurrent[i].y}px))`;
      });
    }

    this.cursor.style.transform = `translate(${this.cursorX}px, ${this.cursorY}px) rotate(${this.rotation}deg)`;

    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener("mousemove", this.onMouseMove);
    window.removeEventListener("mouseover", this.onMouseOver);
    window.removeEventListener("mousedown", this.onMouseDown);
    window.removeEventListener("mouseup", this.onMouseUp);
    window.removeEventListener("scroll", this.onScroll);
    window.removeEventListener("resize", this.onResize);
    this.deactivateTarget(false);
    this.cursor?.remove();
    document.body.classList.remove("has-target-cursor");
  }

  static attachTargets(selector = ".cursor-target") {
    document.querySelectorAll(selector).forEach((el) => {
      el.classList.add("cursor-target");
    });
  }
}

window.TargetCursor = TargetCursor;
