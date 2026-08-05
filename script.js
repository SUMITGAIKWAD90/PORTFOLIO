document.addEventListener("DOMContentLoaded", () => {
  const state = {
    prefersReducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    isTouch: window.matchMedia("(pointer: coarse)").matches,
  };

  initNavigation();
  initCursor(state);
  initMagnetic(state);
  initContactForm();
  initCanvasSequence(state);
  initScrollAnimations(state);
});

function initNavigation() {
  const header = document.querySelector("[data-header]");
  const hamburger = document.querySelector(".hamburger");
  const navLinks = document.querySelector(".nav-links");
  const links = [...document.querySelectorAll("[data-link]")];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  const updateHeader = () => {
    header?.classList.toggle("scrolled", window.scrollY > 40);
  };

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  hamburger?.addEventListener("click", () => {
    const isOpen = hamburger.classList.toggle("active");
    navLinks?.classList.toggle("active", isOpen);
    document.body.classList.toggle("nav-open", isOpen);
    hamburger.setAttribute("aria-expanded", String(isOpen));
  });

  links.forEach((link) => {
    link.addEventListener("click", () => {
      closeMenu();
    });
  });

  function closeMenu() {
    hamburger?.classList.remove("active");
    navLinks?.classList.remove("active");
    document.body.classList.remove("nav-open");
    hamburger?.setAttribute("aria-expanded", "false");
  }

  document.addEventListener("click", (event) => {
    if (!navLinks?.classList.contains("active")) return;
    if (!navLinks.contains(event.target) && !hamburger?.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 980) closeMenu();
  });

  if (!("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    },
    { rootMargin: "-35% 0px -55% 0px", threshold: 0.01 }
  );

  sections.forEach((section) => observer.observe(section));
}

function initCursor({ isTouch }) {
  const dot = document.querySelector("[data-cursor-dot]");
  const ring = document.querySelector("[data-cursor-ring]") || document.querySelector(".cursor-outline");
  if (isTouch || !dot || !ring) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;

  window.addEventListener(
    "mousemove",
    (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate3d(-50%, -50%, 0)`;
    },
    { passive: true }
  );

  const animate = () => {
    ringX += (mouseX - ringX) * 0.16;
    ringY += (mouseY - ringY) * 0.16;
    ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate3d(-50%, -50%, 0)`;
    requestAnimationFrame(animate);
  };

  animate();
}

function initMagnetic({ isTouch }) {
  if (isTouch) return;

  document.querySelectorAll("[data-magnetic]").forEach((element) => {
    element.addEventListener("mouseenter", () => document.body.classList.add("is-hovering"));

    element.addEventListener("mousemove", (event) => {
      const rect = element.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      element.style.transform = `translate3d(${x * 0.08}px, ${y * 0.12}px, 0)`;
    });

    element.addEventListener("mouseleave", () => {
      document.body.classList.remove("is-hovering");
      element.style.transform = "";
    });
  });
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  const message = document.querySelector("[data-form-message]");
  if (!form) return;

  const emailConfig =
    window.EMAILJS_CONFIG ||
    (typeof EMAILJS_CONFIG !== "undefined" ? EMAILJS_CONFIG : null);
  const hasEmailJs = Boolean(
    window.emailjs &&
      emailConfig?.PUBLIC_KEY &&
      emailConfig?.SERVICE_ID &&
      emailConfig?.TEMPLATE_ID
  );

  if (hasEmailJs) {
    window.emailjs.init(emailConfig.PUBLIC_KEY);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const button = form.querySelector(".submit-btn");
    const originalText = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Sending';

    const finish = (text, type) => {
      if (message) {
        message.textContent = text;
        message.className = `form-message ${type}`;
      }
      button.disabled = false;
      button.innerHTML = originalText;
      if (type === "success") form.reset();
    };

    if (!hasEmailJs) {
      finish("Email service is not configured yet. Please try again later.", "error");
      return;
    }

    window.emailjs
      .sendForm(emailConfig.SERVICE_ID, emailConfig.TEMPLATE_ID, form)
      .then(() => finish("Message sent. I will get back to you soon.", "success"))
      .catch((error) => {
        console.error("EmailJS send failed:", error);
        finish("Message could not be sent. Please check the form and try again.", "error");
      });
  });
}

function initCanvasSequence({ prefersReducedMotion }) {
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d", { alpha: false });
  const loader = document.querySelector("[data-frame-loader]");
  const progressText = document.querySelector("[data-frame-progress]");
  const kicker = document.querySelector("[data-hero-kicker]");
  const frameCount = 85;
  const firstPaintFrames = 12;
  const images = new Array(frameCount);
  const loaded = new Set();
  const sequence = { frame: 0 };
  let renderQueued = false;
  let canvasWidth = 0;
  let canvasHeight = 0;

  const copy = [
    "Software Developer focused on React frontends, Python systems and polished web experiences.",
    // "Turning ideas into responsive interfaces, dashboards and practical software workflows.",
    // "Building clean frontend experiences with reliable Python-backed logic.",
  ];

  const framePath = (index) => `images/${String(index).padStart(4, "0")}.png`;

  const resizeCanvas = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    canvas.width = Math.round(canvasWidth * dpr);
    canvas.height = Math.round(canvasHeight * dpr);
    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    requestRender();
  };

  const nearestLoadedFrame = (target) => {
    if (loaded.has(target)) return target;
    for (let offset = 1; offset < frameCount; offset += 1) {
      const previous = target - offset;
      const next = target + offset;
      if (previous >= 0 && loaded.has(previous)) return previous;
      if (next < frameCount && loaded.has(next)) return next;
    }
    return 0;
  };

  const drawCinematicFit = (img) => {
    if (!img?.complete || !img.naturalWidth) return;
    const isNarrow = canvasWidth < 720;
    const maxWidthRatio = isNarrow ? 1.18 : 0.56;
    const maxHeightRatio = isNarrow ? 0.9 : 0.94;
    const ratio = Math.min(
      (canvasWidth * maxWidthRatio) / img.naturalWidth,
      (canvasHeight * maxHeightRatio) / img.naturalHeight
    );
    const width = img.naturalWidth * ratio;
    const height = img.naturalHeight * ratio;
    const focalX = isNarrow ? canvasWidth * 0.5 : canvasWidth * 0.68;
    const x = Math.max((canvasWidth - width) / 2, Math.min(focalX - width / 2, canvasWidth - width));
    const y = (canvasHeight - height) / 2;

    ctx.fillStyle = "#020307";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, x, y, width, height);
  };

  const render = () => {
    renderQueued = false;
    const target = Math.max(0, Math.min(frameCount - 1, Math.round(sequence.frame)));
    const index = nearestLoadedFrame(target);
    drawCinematicFit(images[index]);
    updateHeroCopy(target);
  };

  const requestRender = () => {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(render);
  };

  const updateHeroCopy = (frame) => {
    const copyIndex = Math.min(copy.length - 1, Math.floor((frame / frameCount) * copy.length));
    if (kicker && kicker.textContent !== copy[copyIndex]) {
      kicker.textContent = copy[copyIndex];
    }
  };

  const loadFrame = (index) => {
    const img = new Image();
    img.decoding = "async";
    images[index] = img;

    let hasRendered = false;
    const markLoaded = () => {
      if (hasRendered || !img.naturalWidth) return;
      hasRendered = true;
      loaded.add(index);
      const percent = Math.round((loaded.size / frameCount) * 100);
      if (progressText) progressText.textContent = `${percent}%`;
      if (index === 0) {
        canvas.style.opacity = "1";
        requestRender();
      }
      if (loaded.size >= firstPaintFrames) {
        loader?.classList.add("is-hidden");
      }
    };

    img.onload = () => {
      if (img.decode) {
        img.decode().then(markLoaded).catch(markLoaded);
      } else {
        markLoaded();
      }
    };
    img.src = framePath(index);
  };

  const preloadFrames = () => {
    loadFrame(0);

    const priority = [];
    for (let i = 1; i < Math.min(firstPaintFrames, frameCount); i += 1) priority.push(i);
    for (let i = firstPaintFrames; i < frameCount; i += 1) priority.push(i);

    let cursor = 0;
    const batch = () => {
      const deadline = performance.now() + 10;
      while (cursor < priority.length && performance.now() < deadline) {
        loadFrame(priority[cursor]);
        cursor += 1;
      }
      if (cursor < priority.length) {
        window.requestIdleCallback ? window.requestIdleCallback(batch, { timeout: 300 }) : setTimeout(batch, 24);
      }
    };

    batch();
  };

  resizeCanvas();
  preloadFrames();
  updateHeroCopy(0);
  window.addEventListener("resize", debounce(resizeCanvas, 120), { passive: true });

  const setupScroll = () => {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    if (prefersReducedMotion) {
      sequence.frame = frameCount - 1;
      requestRender();
      return;
    }

    gsap.to(sequence, {
      frame: frameCount - 1,
      snap: "frame",
      ease: "none",
      scrollTrigger: {
        trigger: ".cinema-hero",
        start: "top top",
        end: "+=520%",
        scrub: 0.16,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
      onUpdate: requestRender,
    });

    gsap.fromTo(
      ".hero-copy",
      { yPercent: 0, opacity: 1 },
      {
        yPercent: -16,
        opacity: 0.72,
        ease: "none",
        scrollTrigger: {
          trigger: ".cinema-hero",
          start: "top top",
          end: "+=520%",
          scrub: true,
        },
      }
    );
  };

  if (window.gsap && window.ScrollTrigger) {
    setupScroll();
  } else {
    window.addEventListener("load", setupScroll, { once: true });
  }
}

function initScrollAnimations({ prefersReducedMotion }) {
  if (!window.gsap || !window.ScrollTrigger || prefersReducedMotion) {
    document.querySelectorAll(".reveal").forEach((element) => {
      element.style.opacity = "1";
      element.style.transform = "none";
    });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  gsap.utils.toArray(".reveal").forEach((element) => {
    gsap.to(element, {
      opacity: 1,
      y: 0,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: {
        trigger: element,
        start: "top 82%",
        once: true,
      },
    });
  });

  gsap.utils.toArray(".project-card").forEach((card) => {
    gsap.fromTo(
      card.querySelector("img"),
      { yPercent: -4 },
      {
        yPercent: 4,
        ease: "none",
        scrollTrigger: {
          trigger: card,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      }
    );
  });
}

function debounce(callback, wait) {
  let timeout;
  return (...args) => {
    window.clearTimeout(timeout);
    timeout = window.setTimeout(() => callback(...args), wait);
  };
}

 // just added this sumit knows only why
