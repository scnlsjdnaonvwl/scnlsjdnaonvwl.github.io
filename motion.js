(() => {
  if (!('IntersectionObserver' in window)) return;

  const blocks = document.querySelectorAll(
    '.hero-text, .hero-preview, .section-head, .project-card, .detail-head-inner, ' +
    '.detail-section > .prose, .detail-section .figure, .contact-panel'
  );
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      target.classList.toggle('reveal-in', isIntersecting);
    }
  }, { rootMargin: '12px 0px' });

  for (const block of blocks) observer.observe(block);
})();
