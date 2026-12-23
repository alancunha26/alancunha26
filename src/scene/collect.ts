import type { Coat } from './cats';

export const collectCats = () => {
  const atlas = document.querySelector<HTMLElement>('#atlas')!;
  const notice = document.querySelector<HTMLButtonElement>('#notice')!;
  const count = document.querySelector<HTMLElement>('[data-count]')!;
  const reward = document.querySelector<HTMLAnchorElement>('#reward')!;
  const storageKey = 'alancunha:cats';
  const cats = new Set<Coat>();
  let timer: number;
  atlas.querySelectorAll('nav a').forEach((link) => link.addEventListener('click', () => atlas.hidePopover()));
  const display = () => {
    document.querySelectorAll<HTMLElement>('[data-cat]').forEach((mark) => {
      mark.classList.toggle('found', cats.has(mark.dataset.cat as Coat));
    });
    count.textContent = `${cats.size}/4`;
    reward.hidden = cats.size !== 4;
  };

  let saved = '';
  try {
    saved = localStorage.getItem(storageKey) ?? '';
  } catch {}
  for (const coat of ['seal', 'calico', 'lilac', 'lynx'] as const) if (saved.split(',').includes(coat)) cats.add(coat);
  display();

  return (coat: Coat) => {
    if (cats.has(coat)) return;
    cats.add(coat);
    try {
      localStorage.setItem(storageKey, [...cats].join(','));
    } catch {}
    display();
    notice.querySelector('img')!.src = `/cat-${coat}.png`;
    notice.querySelector('span')!.textContent = cats.size === 4 ? notice.dataset.reward! : count.textContent;
    notice.hidden = false;
    clearTimeout(timer);
    timer = window.setTimeout(() => (notice.hidden = true), cats.size === 4 ? 6500 : 1700);
  };
};
