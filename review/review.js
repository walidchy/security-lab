// The list follows the reader, and the pen marks a finding when it comes into view.
const links = new Map([...document.querySelectorAll('nav a')].map(link => [link.hash.slice(1), link]));
const sheets = document.querySelectorAll('.sheet');

const current = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    const link = links.get(target.id);
    if (!link) continue;
    if (isIntersecting) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}, { rootMargin: '-40% 0px -59%' });

const pen = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    target.classList.add('read');
    pen.unobserve(target);
  }
}, { rootMargin: '0px 0px -30%' });

for (const sheet of sheets) {
  current.observe(sheet);
  sheet.classList.add('waits');
  pen.observe(sheet);
}

// The paper feeds in once per visit.
try {
  if (!sessionStorage.getItem('review.seen') && !location.hash) document.documentElement.classList.add('feeds');
  sessionStorage.setItem('review.seen', '1');
} catch { /* Storage is blocked. */ }
