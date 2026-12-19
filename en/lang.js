(() => {
  const en = document.documentElement.lang === 'en';
  const local = en ? location.pathname.slice(3) : location.pathname;
  const target = (en ? '' : '/en') + local;
  const key = 'portfolio-lang';
  const resume = 'portfolio-position';
  try {
    if (!en && localStorage.getItem(key) === 'en' && local === '/' && !location.hash && !location.search &&
        !document.referrer && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
      location.replace('/en/');
      return;
    }
  } catch {}
  function init() {
    const bar = document.querySelector('.header-inner');
    const theme = bar?.querySelector('.modes');
    if (!theme) return;
    const link = document.createElement('a');
    link.className = 'lang-switch';
    link.lang = link.hreflang = en ? 'zh-CN' : 'en';
    link.textContent = en ? '中文' : 'EN';
    link.title = en ? '切换到中文' : 'Read in English';
    link.setAttribute('aria-label',link.title);
    const sync = () => link.href = target + location.search + location.hash;
    sync();
    addEventListener('hashchange',sync);
    bar.insertBefore(link,theme);
    if (!en) {
      link.style.cssText = 'position:absolute;z-index:3;color:var(--accent);font:700 13px var(--sans);text-decoration:none;border:1px solid var(--line);border-radius:20px;padding:6px 9px;background:var(--bar);white-space:nowrap';
      const place = () => {
        const t = theme.getBoundingClientRect();
        const items = [...bar.querySelectorAll('.brand,.site-nav,.modes')].map(el=>el.getBoundingClientRect()).filter(r=>r.top<t.bottom && r.bottom>t.top).sort((a,b)=>a.left-b.left);
        const rect = link.offsetParent.getBoundingClientRect();
        const gap = items.slice(1).map((r,i)=>[r.left-items[i].right,r.left]).reverse().find(g=>g[0]>=link.offsetWidth+8);
        const bounds = bar.getBoundingClientRect();
        link.style.left = (gap ? gap[1]-link.offsetWidth-Math.min(14,(gap[0]-link.offsetWidth)/2) : bounds.right-link.offsetWidth)-rect.left+'px';
        link.style.top = (gap ? t.top+(theme.offsetHeight-link.offsetHeight)/2 : bounds.bottom+3)-rect.top+'px';
      };
      new ResizeObserver(place).observe(bar);
      addEventListener('resize',place);
      document.fonts.ready.then(place);
      place();
    }
    const anchors = () => [...document.querySelectorAll('main section, main figure, main h2, main h3, main p, main .project-card')].filter(x=>x.offsetHeight);
    const top = () => document.querySelector('.site-header').getBoundingClientRect().height+12;
    link.addEventListener('click',event=>{
      sync();
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const nodes = anchors();
      const i = nodes.findLastIndex(x=>x.getBoundingClientRect().top<=top());
      const r = nodes[i]?.getBoundingClientRect();
      try {
        localStorage.setItem(key,en?'zh':'en');
        sessionStorage.setItem(resume,JSON.stringify({target,i,dy:r?(top()-r.top)/r.height:0,y:scrollY}));
      } catch {}
    });
    let state;
    try {
      state = JSON.parse(sessionStorage.getItem(resume));
      sessionStorage.removeItem(resume);
    } catch {}
    if (state?.target===location.pathname && state.y>0) {
      const restore = ()=>requestAnimationFrame(()=>{
        const r = anchors()[state.i]?.getBoundingClientRect();
        scrollTo({top:r?scrollY+r.top+r.height*state.dy-top():state.y,behavior:'instant'});
      });
      if(document.readyState==='complete') restore();
      else addEventListener('pageshow',restore,{once:true});
    }
  }
  if(!document.querySelector('.header-inner .modes') && document.readyState!=='complete') document.addEventListener('DOMContentLoaded',init);
  else init();
})();
