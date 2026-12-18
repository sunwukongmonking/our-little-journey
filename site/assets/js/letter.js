/**
 * The birthday letter that covers the page on first load.
 * It is a modal dialog: focus is trapped inside, Escape closes it.
 */
export function createLetterDialog({ data, layer, appRoot, onClose }) {
  const letter = data.letter;
  let openFlag = false;
  let closeTimer = 0;
  let closeBtn = null;

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  layer.replaceChildren();
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-modal', 'true');
  layer.setAttribute('aria-labelledby', 'letter-title');
  layer.setAttribute('aria-hidden', 'true');
  layer.hidden = false;

  const paper = document.createElement('article');
  paper.id = 'letter-paper';
  paper.className = 'letter-paper';
  paper.setAttribute('role', 'document');

  const heading = document.createElement('h2');
  heading.id = 'letter-title';
  heading.className = 'sr-only';
  heading.textContent = '写给小敏的生日信';

  const top = document.createElement('div');
  top.className = 'letter-top';
  const kicker = document.createElement('span');
  kicker.className = 'letter-kicker';
  kicker.textContent = 'A LETTER FOR YOU';
  const dateTop = document.createElement('span');
  dateTop.className = 'letter-date-top';
  dateTop.textContent = letter.date;
  top.append(kicker, dateTop);

  const seal = document.createElement('div');
  seal.className = 'letter-seal';
  seal.setAttribute('aria-hidden', 'true');
  for (const ch of '生日快乐') {
    const s = document.createElement('span');
    s.textContent = ch;
    seal.appendChild(s);
  }

  const to = document.createElement('p');
  to.className = 'letter-to';
  to.textContent = letter.to;

  const body = document.createElement('div');
  body.className = 'letter-body';
  for (const text of letter.paragraphs) {
    const p = document.createElement('p');
    p.textContent = text;
    body.appendChild(p);
  }

  const sign = document.createElement('div');
  sign.className = 'letter-sign';
  const signoff = document.createElement('p');
  signoff.className = 'letter-signoff';
  signoff.textContent = letter.signoff;
  const signature = document.createElement('p');
  signature.className = 'letter-signature';
  signature.textContent = letter.signature;
  const date = document.createElement('p');
  date.className = 'letter-date';
  date.textContent = letter.date;
  sign.append(signoff, signature, date);

  closeBtn = document.createElement('button');
  closeBtn.id = 'letter-close';
  closeBtn.className = 'letter-btn';
  closeBtn.type = 'button';
  const btnText = document.createElement('span');
  btnText.textContent = '收好这封信，去看看我们走过的地方';
  const btnArrow = document.createElement('span');
  btnArrow.className = 'letter-btn__arrow';
  btnArrow.setAttribute('aria-hidden', 'true');
  btnArrow.textContent = '→';
  closeBtn.append(btnText, btnArrow);

  paper.append(heading, seal, top, to, body, sign, closeBtn);
  layer.appendChild(paper);

  function focusable() {
    return [closeBtn].filter((el) => !el.hidden && !el.disabled);
  }

  function onKeydown(event) {
    if (!openFlag) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Tab') {
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !layer.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!layer.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  document.addEventListener('keydown', onKeydown);
  closeBtn.addEventListener('click', close);

  function open() {
    window.clearTimeout(closeTimer);
    openFlag = true;
    layer.hidden = false;
    layer.setAttribute('aria-hidden', 'false');
    // Force a reflow so the transition runs when re-opening.
    void layer.offsetWidth;
    layer.classList.add('is-open');
    appRoot.setAttribute('aria-hidden', 'true');
    if ('inert' in appRoot) appRoot.inert = true;
    document.documentElement.classList.add('is-locked');
    requestAnimationFrame(() => {
      if (openFlag) closeBtn.focus({ preventScroll: true });
    });
  }

  function close() {
    if (!openFlag) return;
    openFlag = false;
    layer.classList.remove('is-open');
    layer.setAttribute('aria-hidden', 'true');
    appRoot.removeAttribute('aria-hidden');
    if ('inert' in appRoot) appRoot.inert = false;
    document.documentElement.classList.remove('is-locked');
    const wait = reduceMotion() ? 0 : 280;
    closeTimer = window.setTimeout(() => {
      if (!openFlag) layer.hidden = true;
    }, wait);
    if (typeof onClose === 'function') onClose();
  }

  return { open, close, isOpen: () => openFlag };
}
