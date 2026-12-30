"use strict";

// Also covers previews created when a portfolio tile opens.
function protectSiteImage(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest("img, .project-tile, .scene, .feature-tab, .logo, .legal-logo") ||
      target.matches(".hero, .hero-images, .business-card-container, .legal-page, .error-page, .offline-page")) {
    event.preventDefault();
  }
}

document.addEventListener("contextmenu", protectSiteImage, true);
document.addEventListener("dragstart", protectSiteImage, true);
