"use strict";

document.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("has-js");

  /* Accessible advert modal: delayed, focus-contained and hidden for 30 days after dismissal. */
  const modal = document.getElementById("advModal");
  const closeAdvertButton = document.getElementById("closeAdvBtn");
  const dismissAdvertButton = document.getElementById("advDismissButton");
  const advertCallToAction = document.getElementById("advCtaLink");
  const advertImage = modal?.querySelector(".adv-popup-img");
  const advertStorageKey = "campbellwebAdvertHiddenUntil";
  const advertHideDuration = 30 * 24 * 60 * 60 * 1000;
  let advertTimer;
  let advertImageTimer;
  let advertImageLoadPromise;
  let advertRevealed = false;
  let previouslyFocusedElement = null;

  const getFocusableElements = () => {
    if (!modal) return [];
    return Array.from(
      modal.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((element) => !element.hasAttribute("hidden") && element.offsetParent !== null);
  };

  const advertIsHidden = () => {
    try {
      return Number(localStorage.getItem(advertStorageKey) || 0) > Date.now();
    } catch {
      return false;
    }
  };

  const rememberAdvertDismissal = () => {
    try {
      localStorage.setItem(advertStorageKey, String(Date.now() + advertHideDuration));
    } catch {
      // The popup still closes when storage is unavailable.
    }
  };

  const prepareAdvertImage = () => {
    if (!advertImage?.dataset.src) return Promise.resolve();
    if (advertImageLoadPromise) return advertImageLoadPromise;

    advertImageLoadPromise = new Promise((resolve) => {
      const finishLoading = () => resolve();
      advertImage.addEventListener("load", finishLoading, { once: true });
      advertImage.addEventListener("error", finishLoading, { once: true });
      advertImage.sizes = "(max-width: 460px) 94vw, 430px";
      advertImage.srcset = "images/flyer-720.webp 720w, " + advertImage.dataset.src + " 1054w";
      advertImage.src = advertImage.dataset.src;
      advertImage.removeAttribute("data-src");
      if (advertImage.complete) finishLoading();
    });

    return advertImageLoadPromise;
  };

  const revealAdvert = () => {
    if (!modal || !advertImage?.naturalWidth) return;
    if (document.querySelector("dialog[open], .nav-links.is-open") ||
        document.activeElement?.closest("#enquiry, #contact") ||
        ["#enquiry", "#contact"].includes(location.hash)) {
      advertRevealed = false;
      return;
    }
    previouslyFocusedElement = document.activeElement;
    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    document.querySelectorAll("body > :not(.adv-modal, script)").forEach(el => { el.inert = true; });
    window.setTimeout(() => closeAdvertButton?.focus(), 80);
  };

  const showAdvert = () => {
    if (!modal || advertRevealed || advertIsHidden()) return;
    advertRevealed = true;
    window.clearTimeout(advertTimer);
    window.clearTimeout(advertImageTimer);
    prepareAdvertImage().finally(revealAdvert);
  };

  const closeAdvert = ({ remember = true } = {}) => {
    if (!modal || !modal.classList.contains("show")) return;
    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    document.querySelectorAll("body > [inert]").forEach(el => { el.inert = false; });
    if (remember) rememberAdvertDismissal();
    if (previouslyFocusedElement instanceof HTMLElement) {
      previouslyFocusedElement.focus({ preventScroll: true });
    }
  };

  if (modal && !advertIsHidden()) {
    // Load the flyer after critical page content, then display it later.
    advertImageTimer = window.setTimeout(prepareAdvertImage, 2500);
    advertTimer = window.setTimeout(showAdvert, 8000);

    const showAfterMeaningfulScroll = () => {
      const scrollableDistance = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollableDistance > 0 && window.scrollY / scrollableDistance >= 0.35) {
        window.removeEventListener("scroll", showAfterMeaningfulScroll);
        showAdvert();
      }
    };
    window.addEventListener("scroll", showAfterMeaningfulScroll, { passive: true });

    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeAdvert();
    });

    modal.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const focusable = getFocusableElements();
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  closeAdvertButton?.addEventListener("click", () => closeAdvert());
  dismissAdvertButton?.addEventListener("click", () => closeAdvert());
  advertCallToAction?.addEventListener("click", () => closeAdvert());

  /* Shared desktop and mobile navigation. */
  const header = document.querySelector(".theme-header");
  const navToggle = document.getElementById("navToggle");
  const primaryNavigation = document.getElementById("primaryNavigation");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const stickyHeight = () => {
    const pinned = getComputedStyle(navToggle).display === "none"
      ? primaryNavigation : header;
    return Math.ceil(pinned?.getBoundingClientRect().height || 0);
  };
  const updateHeaderOffset = () => {
    const headerHeight = stickyHeight();
    document.documentElement.style.setProperty("--sticky-header-offset", `${headerHeight}px`);
  };

  const setNavigation = (open) => {
    if (!navToggle || !primaryNavigation) return;

    navToggle.setAttribute("aria-expanded", String(open));
    primaryNavigation.classList.toggle("is-open", open);

    const icon = navToggle.querySelector("i");
    icon?.classList.toggle("fa-bars", !open);
    icon?.classList.toggle("fa-xmark", open);

    updateHeaderOffset();
  };

  const closeNavigation = () => setNavigation(false);

  if (navToggle && primaryNavigation) {
    navToggle.addEventListener("click", () => {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      setNavigation(!isOpen);
    });

    document.addEventListener("click", (event) => {
      if (primaryNavigation.classList.contains("is-open") && !event.target.closest(".nav-container")) closeNavigation();
    });

    let previousViewportWidth = window.innerWidth;
    window.addEventListener(
      "resize",
      () => {
        if (window.innerWidth === previousViewportWidth) return;
        previousViewportWidth = window.innerWidth;
        closeNavigation();
        updateHeaderOffset();
      },
      { passive: true }
    );
  }

  if (header && "ResizeObserver" in window) {
    new ResizeObserver(updateHeaderOffset).observe(header);
  }
  updateHeaderOffset();

  const getPageTarget = (hash) => {
    if (!hash || hash === "#") return null;
    try {
      return document.getElementById(decodeURIComponent(hash.slice(1)));
    } catch {
      return null;
    }
  };

  const scrollToPageTarget = (target, hash, { smooth = true, updateHistory = true } = {}) => {
    if (!target) return;

    const isTopTarget = target.id === "top" || target.id === "main-content";
    const headerHeight = stickyHeight();
    const destination = isTopTarget
      ? 0
      : Math.max(0, Math.round(window.scrollY + target.getBoundingClientRect().top - headerHeight));

    window.scrollTo({
      top: destination,
      behavior: smooth && !reducedMotionQuery.matches ? "smooth" : "auto"
    });

    if (updateHistory && hash && window.location.hash !== hash) {
      window.history.pushState(null, "", hash);
    }
  };

  /* Use one offset-aware handler for every same-page link. */
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    const hash = link.getAttribute("href");
    const target = getPageTarget(hash);
    if (!target) return;

    event.preventDefault();
    closeNavigation();

    if (link.classList.contains("skip-link")) {
      target.tabIndex = -1;
      target.focus({preventScroll: true});
    }
    // Wait for the collapsed header layout to settle before measuring the section.
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => scrollToPageTarget(target, hash));
    });
  });

  /* Correct direct links such as index.html#projects after all assets have loaded. */
  window.addEventListener(
    "load",
    () => {
      const target = getPageTarget(window.location.hash);
      if (!target) return;
      closeNavigation();
      window.requestAnimationFrame(() => scrollToPageTarget(target, window.location.hash, { smooth: false, updateHistory: false }));
    },
    { once: true }
  );

  const menuLinks = [...primaryNavigation.querySelectorAll('a[href^="#"]')];
  const sections = menuLinks.map(link => getPageTarget(link.hash));
  let previousSection = -1;
  const updateSection = () => {
    const boundary = stickyHeight() + 55;
    let selected = -1;
    sections.forEach((el, i) => {
      const box = el.getBoundingClientRect();
      if (box.top <= boundary && box.bottom > boundary) selected = i;
    });
    if (selected === previousSection) return;
    menuLinks[previousSection]?.removeAttribute("aria-current");
    menuLinks[selected]?.setAttribute("aria-current", "location");
    previousSection = selected;
  };
  window.addEventListener("scroll", updateSection, { passive: true });
  updateSection();

  const backToTopButton = document.getElementById("backToTop");
  if (backToTopButton) {
    const rightControls = document.querySelectorAll(".slider .next, .footer-submit-btn, .business-card-save-button");
    const updateBackToTopVisibility = () => {
      const nearControl = window.innerWidth <= 760 && [...rightControls].some(item => {
        const rect = item.getBoundingClientRect();
        return rect.bottom > window.innerHeight - 65 && rect.top < window.innerHeight && rect.right > window.innerWidth - 58;
      });
      backToTopButton.classList.toggle("show", window.scrollY > 300);
      backToTopButton.classList.toggle("near-control", nearControl);
    };
    window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });
    window.addEventListener("resize", updateBackToTopVisibility, { passive: true });
    updateBackToTopVisibility();
  }

  /* The three feature thumbnails reuse the copy from the benefits section. */
  const hero = document.querySelector(".hero");
  const heading = hero.querySelector("h1");
  const description = hero.querySelector(".hero-description");
  const tabs = [...hero.querySelectorAll(".feature-tab")];
  const scenes = hero.querySelectorAll(".scene");
  const features = document.querySelectorAll(".trust-slider article");
  const slides = [
    [heading.textContent, description.textContent],
    [tabs[1].textContent, features[5].querySelector("span").textContent],
    [tabs[2].textContent, features[4].querySelector("span").textContent]
  ];
  let slide = 0;
  const selectSlide = (number) => {
    slide = (number + tabs.length) % tabs.length;
    heading.textContent = slides[slide][0].trim();
    description.textContent = slides[slide][1].trim();
    tabs.forEach((tab, index) => {
      tab.setAttribute("aria-pressed", String(index === slide));
      scenes[index].classList.toggle("is-current", index === slide);
    });
  };
  tabs.forEach((tab, i) => {
    tab.disabled = false;
    tab.addEventListener("click", () => selectSlide(i));
  });
  const enableArrows = (container, handler) => {
    container.querySelectorAll(".step-arrow").forEach((button) => {
      button.hidden = false;
      button.addEventListener("click", () => handler(button.classList.contains("next") ? 1 : -1));
    });
  };
  enableArrows(hero, step => selectSlide(slide + step));
  hero.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    selectSlide(slide + (event.key === "ArrowRight" ? 1 : -1));
    if (event.target.closest(".feature-tab")) tabs[slide].focus({ preventScroll: true });
  });
  let touch;
  hero.addEventListener("touchstart", event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  hero.addEventListener("touchend", event => {
    if (!touch || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8) selectSlide(slide + (dx < 0 ? 1 : -1));
    touch = null;
  }, { passive: true });
  selectSlide(0);

  /* Feature and service rows retain native horizontal scrolling on touch screens. */
  document.querySelectorAll(".slider").forEach((slider) => {
    const track = slider.querySelector(".slider-track");
    const cards = [...track.children];
    const pages = slider.querySelector(".slider-pages");
    const label = slider.getAttribute("aria-label");
    const showPrices = slider.classList.contains("service-slider");
    let size = 1, steps = 1, spacing = 1, queued;
    track.tabIndex = 0;
    track.setAttribute("aria-label", label);
    track.setAttribute("role", "group");
    const current = () => Math.max(0, Math.min(steps - 1, Math.round(track.scrollLeft / spacing)));
    const move = (number) => {
      const index = (number + steps) % steps;
      track.scrollTo({ left: index * spacing, behavior: reducedMotionQuery.matches ? "auto" : "smooth" });
    };
    const update = () => {
      const index = current();
      [...pages.children].forEach((dot, i) => dot.setAttribute("aria-pressed", String(i === index)));
      if (showPrices) {
        // Let shorter packages take only the height of the current group.
        cards.forEach((card, i) => card.classList.toggle("offscreen", i < index || i >= index + size));
      }
    };
    const measure = () => {
      const previous = current();
      const count = Number(getComputedStyle(slider).getPropertyValue("--count")) || 1;
      const changed = count !== size;
      size = count;
      steps = Math.max(1, cards.length - size + 1);
      spacing = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
      if (pages.childElementCount !== steps) {
        pages.replaceChildren();
        for (let i = 0; i < steps; i++) {
          const button = document.createElement("button");
          const last = size === 1 ? "" : "–" + (i + size);
          button.type = "button";
          button.setAttribute("aria-label", label + " " + (i + 1) + last);
          button.addEventListener("click", () => move(i));
          pages.append(button);
        }
      }
      if (changed) track.scrollLeft = Math.min(previous, steps - 1) * spacing;
      update();
    };
    const schedule = () => {
      cancelAnimationFrame(queued);
      queued = requestAnimationFrame(measure);
    };
    enableArrows(slider, step => move(current() + step));
    pages.hidden = false;
    slider.classList.add("enhanced");
    track.addEventListener("scroll", update, { passive: true });
    track.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      move(current() + (event.key === "ArrowRight" ? 1 : -1));
    });
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(schedule);
      cards.forEach(card => observer.observe(card));
    }
    window.addEventListener("resize", measure, { passive: true });
    document.fonts?.ready.then(schedule);
    measure();
  });

  /* Every project keeps its original caption and links, including private examples. */
  const gallery = document.querySelector(".projects-section");
  const dialog = gallery.querySelector(".project-dialog");
  if (typeof dialog.showModal === "function") {
    const view = dialog.querySelector(".project-view");
    let activeCard;
    const restoreCaption = () => {
      if (!activeCard) return;
      const caption = view.querySelector(".project-caption");
      caption.hidden = true;
      activeCard.append(caption);
      activeCard = null;
      view.replaceChildren();
    };
    const closeProject = () => {
      dialog.close();
      restoreCaption();
    };
    dialog.querySelector(".dialog-close").addEventListener("click", closeProject);
    dialog.addEventListener("close", () => {
      if (!dialog.open) restoreCaption();
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog || event.target.closest('a[href^="#"]')) closeProject();
    });
    gallery.querySelectorAll(".project-card").forEach(card => {
      const img = card.querySelector("img");
      const caption = card.querySelector(".project-caption");
      const title = caption.querySelector("h3");
      const tile = document.createElement("button");
      const label = document.createElement("span");
      tile.className = "project-tile";
      tile.type = "button";
      tile.setAttribute("aria-haspopup", "dialog");
      label.className = "tile-title";
      label.textContent = title.textContent.trim();
      tile.append(label);
      card.append(tile);
      caption.hidden = true;
      tile.addEventListener("click", () => {
        activeCard = card;
        const preview = img.cloneNode();
        preview.loading = "eager";
        preview.fetchPriority = "high";
        preview.sizes = "min(840px, 95vw)";
        caption.hidden = false;
        dialog.setAttribute("aria-label", title.textContent.trim());
        view.replaceChildren(preview, caption);
        dialog.showModal();
        dialog.scrollTop = 0;
      });
    });
    gallery.classList.add("gallery-ready");
  }

  /* Service quote links. */
  const contactForm = document.getElementById("footerContactForm");
  const serviceSelect = contactForm?.querySelector('select[name="service"]');
  const nameField = contactForm?.querySelector('input[name="name"]');

  let quoteFocusTimer;
  document.querySelectorAll(".quote-link[data-service]").forEach((link) => {
    link.addEventListener("click", () => {
      const requestedService = link.dataset.service;
      if (serviceSelect && requestedService) {
        const matchingOption = Array.from(serviceSelect.options).find(
          (option) => option.text.trim().toLowerCase() === requestedService.trim().toLowerCase()
        );
        serviceSelect.value = matchingOption ? matchingOption.value : "Not Sure Yet";
      }
      // A pending click must never pull focus out of a field the visitor is editing.
      window.clearTimeout(quoteFocusTimer);
      quoteFocusTimer = window.setTimeout(() => {
        const active = document.activeElement;
        if (location.hash === "#enquiry" &&
            (active === link || active === document.body || active?.classList.contains("project-tile"))) {
          nameField?.focus({ preventScroll: true });
        }
      }, reducedMotionQuery.matches ? 90 : 650);
    });
  });

  /* Enquiry-form feedback and duplicate-submission protection. */
  const formStatus = document.getElementById("footerFormStatus");
  const submitButton = document.getElementById("footerSubmitButton");
  const originalSubmitMarkup = submitButton?.innerHTML || "";
  let formResetTimer;

  const setFormStatus = (message = "", state = "") => {
    if (!formStatus) return;
    formStatus.textContent = message;
    formStatus.classList.remove("is-loading", "is-success", "is-error");
    if (state) formStatus.classList.add(`is-${state}`);
  };

  const resetSubmitButton = () => {
    window.clearTimeout(formResetTimer);
    if (!submitButton) return;
    submitButton.disabled = false;
    submitButton.innerHTML = originalSubmitMarkup;
  };

  if (contactForm) {
    contactForm.addEventListener(
      "invalid",
      () => setFormStatus("Please complete all required fields before sending your enquiry.", "error"),
      true
    );

    contactForm.addEventListener("input", () => {
      if (formStatus?.classList.contains("is-error")) setFormStatus();
    });

    contactForm.addEventListener("submit", (event) => {
      if (!contactForm.checkValidity()) return;

      if (!navigator.onLine) {
        event.preventDefault();
        resetSubmitButton();
        setFormStatus("You appear to be offline. Please reconnect and try again.", "error");
        formStatus?.focus?.();
        return;
      }

      const honeypot = contactForm.querySelector('input[name="_honey"]');
      if (honeypot instanceof HTMLInputElement && honeypot.value.trim()) {
        event.preventDefault();
        setFormStatus("Your enquiry could not be sent. Please refresh the page and try again.", "error");
        return;
      }

      setFormStatus("Sending… You may be asked to complete a quick security check.", "loading");
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.innerHTML = '<span>Sending…</span><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>';
      }

      formResetTimer = window.setTimeout(() => {
        resetSubmitButton();
        setFormStatus("The form is taking longer than expected. Please try again or contact CampbellWeb on WhatsApp.", "error");
      }, 15000);
    });

    window.addEventListener("pageshow", () => {
      resetSubmitButton();
      setFormStatus();
    });
  }

  /* Shared keyboard controls. */
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (modal?.classList.contains("show")) closeAdvert();
    if (primaryNavigation?.classList.contains("is-open")) {
      closeNavigation();
      navToggle?.focus();
    }
  });

  const currentYear = document.getElementById("currentYear");
  if (currentYear) currentYear.textContent = String(new Date().getFullYear());
});

/* Register the offline-capable service worker after the page has loaded. */
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {
      // The website remains fully usable when service workers are unsupported or blocked.
    });
  });
}
