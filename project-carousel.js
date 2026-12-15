(() => {
  const carousel = document.querySelector('.hero-preview');
  if (!carousel) return;

  const track = carousel.querySelector('.preview-track');
  const cards = document.querySelectorAll('.project-card');
  const slides = [];
  for (const card of cards) {
    const title = card.querySelector('h3')?.textContent.trim();
    const cover = card.querySelector('.project-cover img');
    const source = card.dataset.previewImage || cover?.getAttribute('src');
    if (!title || !source) continue;

    const slide = document.createElement('a');
    slide.href = card.href || card.querySelector('.card-links a').href;
    slide.className = 'preview-slide';
    const image = document.createElement('img');
    image.loading = slide.href === track.querySelector('a')?.href ? 'eager' : 'lazy';
    image.decoding = 'async';
    image.src = source;
    image.alt = '';
    const caption = document.createElement('span');
    caption.className = 'preview-caption';
    caption.textContent = title;
    slide.append(image, caption);
    slides.push(slide);
  }

  if (!slides.length) {
    carousel.hidden = true;
    return;
  }

  const first = slides.findIndex(slide => slide.href === track.querySelector('a')?.href);
  if (first > 0) slides.unshift(slides.splice(first, 1)[0]);
  track.replaceChildren(...slides);
  if (slides.length === 1) return;

  const controls = carousel.querySelector('.preview-controls');
  const counter = controls.querySelector('.preview-position');
  const toggle = controls.querySelector('.preview-toggle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const hoverPointer = matchMedia('(hover: hover)');
  const interval = 6000;
  let playing = !reducedMotion.matches;
  let visible = true;
  let timer;
  let trackWidth = track.clientWidth;
  let selectedSlide = 0;

  function currentSlide() {
    if (track.clientWidth !== trackWidth) return selectedSlide;
    const width = Math.max(trackWidth, 1);
    return Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / width)));
  }

  function updateCounter() {
    selectedSlide = currentSlide();
    slides.forEach((slide, index) => {
      slide.tabIndex = index === selectedSlide ? 0 : -1;
    });
    const position = (selectedSlide + 1) + ' / ' + slides.length;
    if (counter.textContent !== position) counter.textContent = position;
  }

  function move(offset) {
    const current = currentSlide();
    const next = (current + offset + slides.length) % slides.length;
    const wrap = Math.abs(next - current) > 1;
    slides[next].querySelector('img').loading = 'eager';
    track.scrollTo({
      left: next * track.clientWidth,
      behavior: reducedMotion.matches || wrap ? 'auto' : 'smooth'
    });
  }

  function schedule() {
    clearTimeout(timer);
    const reading = track.contains(document.activeElement) ||
      (hoverPointer.matches && track.matches(':hover'));
    if (!playing || !visible || document.hidden || reading) return;

    timer = setTimeout(() => {
      move(1);
      schedule();
    }, interval);
  }

  function setPlaying(enabled) {
    playing = enabled;
    toggle.textContent = playing ? '暂停轮播' : '播放轮播';
    counter.setAttribute('aria-live', playing ? 'off' : 'polite');
    schedule();
  }

  function browse(offset) {
    move(offset);
    schedule();
  }

  for (const button of controls.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => browse(Number(button.dataset.step)));
  }
  toggle.addEventListener('click', () => setPlaying(!playing));
  track.addEventListener('scroll', updateCounter, { passive: true });
  track.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const direction = event.key === 'ArrowLeft' ? -1 : 1;
    const next = (currentSlide() + direction + slides.length) % slides.length;
    browse(direction);
    slides[next].focus({ preventScroll: true });
  });
  for (const event of ['pointerenter', 'pointerleave', 'pointerdown', 'focusin', 'focusout']) {
    track.addEventListener(event, schedule);
  }
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', ({ matches }) => {
    if (matches) setPlaying(false);
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(track);
  }

  function alignSlide() {
    const width = track.clientWidth;
    if (!width || width === trackWidth) return;

    trackWidth = width;
    track.scrollTo({ left: selectedSlide * width, behavior: 'auto' });
  }

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(alignSlide);
    observer.observe(track);
  } else {
    window.addEventListener('resize', alignSlide);
  }

  track.setAttribute('role', 'group');
  track.setAttribute('aria-label', '用左右方向键切换项目展示图');
  controls.hidden = false;
  updateCounter();
  setPlaying(playing);
})();
