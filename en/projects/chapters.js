(() => {
  const nav = document.querySelector('.article-nav');
  const desktop = matchMedia('(min-width: 1024px)');
  const overview = document.createElement('a');
  overview.href = '#main';
  overview.textContent = 'Overview';
  nav.prepend(overview);

  const sections = [...nav.querySelectorAll('a[href^="#"]')].map(link => ({
    link, target: document.getElementById(link.hash.slice(1))
  })).filter(item => item.target);
  let current;
  let queued = false;

  function update() {
    queued = false;
    if (!desktop.matches) return;
    const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let active = overview;
    for (const { link, target } of sections) {
      if (link.hidden || target.hidden) continue;
      if (bottom || target.getBoundingClientRect().top <= 116) active = link;
    }
    if (active === current) return;
    current?.removeAttribute('aria-current');
    current = active;
    current.setAttribute('aria-current', 'location');
    if (current.offsetTop < nav.scrollTop ||
        current.offsetTop + current.offsetHeight > nav.scrollTop + nav.clientHeight) {
      nav.scrollTop = current.offsetTop - (nav.clientHeight - current.offsetHeight) / 2;
    }
  }

  function schedule() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }

  function syncLayout() {
    if (desktop.matches) {
      window.addEventListener('scroll', schedule, { passive:true });
      schedule();
    } else {
      window.removeEventListener('scroll', schedule);
      current?.removeAttribute('aria-current');
      current = null;
    }
  }

  desktop.addEventListener('change', syncLayout);
  window.addEventListener('pageshow', schedule);
  const observer = new ResizeObserver(schedule);
  for (const { target } of sections) observer.observe(target);
  syncLayout();
})();
