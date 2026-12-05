const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');
const ease = 'cubic-bezier(.16,.82,.24,1)';
let shelfObserver;

function enter(element, from, delay = 0) {
  if (!element || !motionAllowed.matches) return;
  element.animate([from, { opacity: 1, transform: 'none' }], {
    duration: 510, delay, easing: ease, fill: 'backwards'
  });
}

export function animatePage(main) {
  shelfObserver?.disconnect();
  if (!motionAllowed.matches) return;
  enter(main.querySelector('.pagehead, .crumb'), { opacity: .15, transform: 'translateY(12px)' });
  enter(main.querySelector('.productphoto'), { opacity: .4, transform: 'perspective(1000px) rotateY(-5deg) scale(.97)' });
  enter(main.querySelector('.productcopy'), { opacity: .3, transform: 'translateX(20px)' }, 65);
  main.querySelectorAll('.twocol > *, .recordlayout > *, .desk > .panel, .prose').forEach((el,index) =>
    enter(el, { opacity: .35, transform: 'translateY(18px)' }, index * 55));
  shelfObserver = new IntersectionObserver(entries => {
    let index = 0;
    for (const entry of entries) if (entry.isIntersecting) {
      enter(entry.target, { opacity: .35, transform: 'translateY(18px) scale(.985)' }, Math.min(index++,3)*42);
      shelfObserver.unobserve(entry.target);
    }
  }, {threshold:.05});
  main.querySelectorAll('.card,.bagline,.queue,.steps > div,.dept').forEach(el => shelfObserver.observe(el));
}

export function animateStatus(main) {
  enter(main.querySelector('.timeline li'), {opacity:.35, transform:'translateX(-12px)'});
  enter(main.querySelector('.pagehead p'), {opacity:.35, transform:'translateY(5px)'});
}

document.addEventListener('toggle', event => {
  const details=event.target;
  if (details.tagName === 'DETAILS' && details.open) {
    for(const el of [...details.children].slice(1,5)) enter(el,{opacity:.35, transform:'translateY(-5px)'});
  }
},true);
