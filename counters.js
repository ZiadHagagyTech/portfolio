document.addEventListener('DOMContentLoaded', () => {
 const items = document.querySelectorAll('.counter[data-target], .stat-item h3[data-count]');
 const start = el => { const n = Number(el.dataset.target ?? el.dataset.count); if (!Number.isFinite(n)) return; const t = performance.now(); function tick(now) { const k = Math.min(1,(now-t)/900); el.textContent = Math.round(n*k); if(k<1) requestAnimationFrame(tick); } requestAnimationFrame(tick); };
 if (!('IntersectionObserver' in window)) { items.forEach(start); return; }
 const observer = new IntersectionObserver(entries => entries.forEach(e => { if(e.isIntersecting){observer.unobserve(e.target);start(e.target);} })); items.forEach(el=>observer.observe(el));
});