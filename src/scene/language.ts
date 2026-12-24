import { paths } from '../i18n/routes';

// Both languages use the same Astro template. Bind only its copy and localized
// attributes so a language change never replaces the canvas or interactive controls.
function bindings(page: Document) {
  const fields: (Text | Attr)[] = [];
  const regions =
    'head title, head meta[name=description], head meta[property], link[rel=canonical], script[type="application/ld+json"], #controls, .job, .poster, main > section, .stepper, #pet, #atlas, #notice';
  for (const root of page.querySelectorAll(regions)) {
    const walk = (node: Node) => {
      if (node instanceof Text && node.data.trim()) fields.push(node);
      if (!(node instanceof HTMLElement)) return;
      for (const name of [
        'aria-label',
        'alt',
        'lang',
        'hreflang',
        'content',
        'title',
        'data-pause',
        'data-play',
        'data-reward',
        'data-result',
      ]) {
        const attr = node.getAttributeNode(name);
        if (attr) fields.push(attr);
      }
      const href = node.getAttributeNode('href');
      if (href && node.matches('.language,.resume,.links a,link[rel=canonical]')) fields.push(href);
      if (!node.matches('[data-count],#notice,#score')) node.childNodes.forEach(walk);
    };
    walk(root);
  }
  return fields;
}

export function switchLanguage(link: HTMLAnchorElement, refresh: () => void) {
  const fields = bindings(document);
  const translations = new Map([[location.pathname, fields.map((field) => field.nodeValue)]]);
  const motion = document.querySelector<HTMLButtonElement>('#motion')!;
  let pending: AbortController | undefined;

  async function select(path: string, push: boolean) {
    pending?.abort();
    if (path === location.pathname && push) return;
    const request = new AbortController();
    pending = request;
    link.setAttribute('aria-busy', 'true');
    try {
      const lang = path === paths.home.en ? 'en' : 'pt-BR';
      let values = translations.get(path);
      if (!values) {
        const response = await fetch(path, { signal: request.signal });
        if (!response.ok) throw new Error('Language unavailable');
        const page = new DOMParser().parseFromString(await response.text(), 'text/html');
        const target = bindings(page);
        if (
          page.documentElement.lang !== lang ||
          target.length !== fields.length ||
          target.some((field, i) => field.nodeName !== fields[i]!.nodeName)
        )
          throw new Error('Page template changed');
        values = target.map((field) => field.nodeValue);
        translations.set(path, values);
      }
      if (request.signal.aborted) return;
      if (push) history.pushState(null, '', path + link.hash);
      fields.forEach((field, i) => {
        if (field.nodeValue !== values![i]) field.nodeValue = values![i]!;
      });
      document.documentElement.lang = lang;
      link.hash = location.hash;
      motion.title = (motion.ariaPressed === 'true' ? motion.dataset.play : motion.dataset.pause)!;
      motion.setAttribute('aria-label', motion.title);
      document.getElementById('notice')!.hidden = true;
      refresh();
    } catch {
      // New deploy or network failure: use the normal, fully rendered language page.
      if (!request.signal.aborted) location.assign(path + location.hash);
    } finally {
      if (pending === request) {
        pending = undefined;
        link.removeAttribute('aria-busy');
      }
    }
  }

  link.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    void select(link.pathname, true);
  });
  window.addEventListener('popstate', () => {
    const lang = location.pathname === paths.home.en ? 'en' : 'pt-BR';
    if (document.documentElement.lang !== lang) void select(location.pathname, false);
    else pending?.abort();
  });
}
