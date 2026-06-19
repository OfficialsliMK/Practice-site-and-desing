document.addEventListener("DOMContentLoaded", () => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  const burger = document.querySelector(".burger");
  const mobileNav = document.querySelector(".mobile-nav");
  const header = document.querySelector(".header");
  const progressBar = document.querySelector(".scroll-progress__bar");
  const atmosphere = document.querySelector(".atmosphere");
  const gridLines = document.querySelector(".grid-lines");
  const glows = document.querySelectorAll(".glow");
  const navLinks = document.querySelectorAll("[data-nav]");

  /* ── Target cursor ── */
  const cursorTargets = [
    "a",
    "button",
    ".card",
    ".project",
    ".badge",
    ".audience__list li",
    ".why__tags span:not(.why__plus)",
    ".hero__photo-frame",
    ".testimonial-card",
    ".testimonials__btn",
  ].join(", ");

  document.querySelectorAll(cursorTargets).forEach((el) => {
    el.classList.add("cursor-target");
  });

  if (finePointer && !reducedMotion && window.TargetCursor) {
    new TargetCursor({
      spinDuration: 2,
      hideDefaultCursor: true,
      parallaxOn: true,
      hoverDuration: 0.2,
      targetSelector: ".cursor-target",
    });
  }

  /* ── Mobile menu ── */
  if (burger && mobileNav) {
    burger.addEventListener("click", () => {
      const open = mobileNav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open);
      document.body.style.overflow = open ? "hidden" : "";
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileNav.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      });
    });
  }

  /* ── Hero: typing title ── */
  const heroTypeEl = document.getElementById("hero-text-type");
  const heroContent = document.querySelector(".hero__content");
  const heroTitleText =
    heroTypeEl?.dataset.text ??
    "Я делаю сайты, интерфейсы и digital-проекты, которые выглядят как вайб, а работают как система";

  if (heroTypeEl) {
    if (reducedMotion) {
      TextType.showFallback(
        heroTypeEl,
        heroTitleText.replace(
          "вайб",
          "<em>вайб</em>"
        )
      );
      heroContent?.classList.add("hero__content--title-done");
    } else {
      new TextType(heroTypeEl, {
        text: heroTitleText,
        typingSpeed: 45,
        deletingSpeed: 28,
        pauseDuration: 1800,
        initialDelay: 350,
        loop: false,
        showCursor: true,
        hideCursorOnComplete: true,
        cursorCharacter: "_",
        cursorBlinkDuration: 0.5,
        highlight: { word: "вайб", tag: "em" },
        onComplete: () => {
          heroContent?.classList.add("hero__content--title-done");
        },
      });
    }
  }

  /* ── Hero: photo reveal ── */
  const photoWrap = document.querySelector(".hero__photo-wrap");
  const photoFrame = document.querySelector(".hero__photo-frame");
  if (photoWrap && photoFrame && !reducedMotion) {
    requestAnimationFrame(() => {
      setTimeout(() => photoWrap.classList.add("is-revealed"), 400);
    });
  } else if (photoWrap) {
    photoWrap.classList.add("is-revealed");
  }

  /* ── Magnetic buttons ── */
  if (finePointer && !reducedMotion) {
    document.querySelectorAll(".btn, .header-cta").forEach((btn) => {
      btn.classList.add("magnetic");
      btn.addEventListener("mousemove", (e) => {
        const rect = btn.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.22;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.22;
        btn.style.setProperty("--mx", `${x}px`);
        btn.style.setProperty("--my", `${y}px`);
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.setProperty("--mx", "0px");
        btn.style.setProperty("--my", "0px");
      });
    });
  }

  /* ── Smooth anchor scroll ── */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    });
  });

  /* ── Scroll reveal ── */
  const revealSelectors = [
    ".section__header",
    ".card",
    ".project",
    ".approach__item",
    ".about__grid",
    ".why__grid",
    ".badges",
    ".audience__list li",
    ".testimonials__intro",
    ".testimonials__stack-wrap",
    ".quote__text",
    ".cta__inner",
  ];

  const revealElements = document.querySelectorAll(revealSelectors.join(", "));
  revealElements.forEach((el) => el.classList.add("reveal"));

  document.querySelectorAll(".badge").forEach((badge, i) => {
    badge.style.setProperty("--i", i);
  });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -32px 0px" }
  );

  revealElements.forEach((el) => revealObserver.observe(el));

  /* ── Testimonials shuffle ── */
  const testimonialsStack = document.getElementById("testimonials-stack");
  if (testimonialsStack && window.TestimonialsShuffle) {
    new TestimonialsShuffle(testimonialsStack);
  }

  /* ── Active nav ── */
  const navSections = ["about", "skills", "projects", "contact"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.dataset.nav === id);
          });
        }
      });
    },
    { rootMargin: "-42% 0px -50% 0px", threshold: 0 }
  );

  navSections.forEach((section) => navObserver.observe(section));

  /* ── Scroll: progress, header, parallax ── */
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? (y / docHeight) * 100 : 0;

    if (progressBar) {
      progressBar.style.width = `${progress}%`;
    }

    if (header) {
      header.classList.toggle("is-scrolled", y > 80);
    }

    if (!reducedMotion && atmosphere) {
      if (gridLines) {
        gridLines.style.transform = `translateY(${y * 0.07}px)`;
      }
      glows.forEach((glow, i) => {
        glow.style.transform = `translateY(${y * (0.035 + i * 0.018)}px)`;
      });
    }

    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        requestAnimationFrame(onScroll);
        ticking = true;
      }
    },
    { passive: true }
  );

  onScroll();

  /* ── Hero photo parallax ── */
  if (photoWrap && finePointer && !reducedMotion) {
    window.addEventListener("mousemove", (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 14;
      const y = (e.clientY / window.innerHeight - 0.5) * 14;
      photoWrap.style.setProperty("--px", `${x}px`);
      photoWrap.style.setProperty("--py", `${y}px`);
    });
  }
});
