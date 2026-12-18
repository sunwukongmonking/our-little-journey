/**
 * The city-name carousel at the top of a city page.
 *
 * Three names sit left / centre / right.  Choosing a side name rotates the
 * ring: the chosen neighbour glides to the centre and grows, the old centre
 * slides to the other side, shrinks and fades to grey, and the third name
 * slips off the edge only to peek back in from the opposite side.  A little
 * springy cubic-bezier gives the "duang" overshoot.
 */
export function createCitySwitcher({ track, data, onSelectCity }) {
  const cities = data.cities;
  const n = cities.length;
  let currentIndex = -1;
  let nodes = null; // { left, center, right } — the three resting slots
  let busy = false;

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function neighbors(i) {
    return {
      left: (i - 1 + n) % n,
      center: i,
      right: (i + 1) % n,
    };
  }

  function metrics() {
    const w = track.clientWidth || 340;
    const side = Math.min(112, Math.max(76, w * 0.27));
    const exit = side + Math.max(54, side * 0.58);
    return {
      center: { tx: 0, scale: 1, opacity: 1 },
      left: { tx: -side, scale: 0.62, opacity: 1 },
      right: { tx: side, scale: 0.62, opacity: 1 },
      offLeft: { tx: -exit, scale: 0.48, opacity: 0 },
      offRight: { tx: exit, scale: 0.48, opacity: 0 },
    };
  }

  const transformOf = (p) => `translate(-50%, -50%) translateX(${p.tx.toFixed(1)}px) scale(${p.scale})`;

  function place(el, p) {
    el.style.transform = transformOf(p);
    el.style.opacity = String(p.opacity);
  }

  function makeButton(city, role) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = role === 'center' ? 'city-switch is-center' : `city-switch is-side is-${role}`;
    b.dataset.cityId = city.id;
    b.textContent = city.name;
    if (role === 'center') {
      b.tabIndex = -1;
      b.setAttribute('aria-current', 'page');
      b.setAttribute('aria-label', `${city.name}，当前城市`);
    } else {
      b.setAttribute('aria-label', `切换到${city.name}`);
      b.addEventListener('click', () => {
        if (busy) return;
        onSelectCity(city.id);
      });
    }
    return b;
  }

  function renderInstant() {
    if (currentIndex < 0) return;
    const ix = neighbors(currentIndex);
    const P = metrics();
    const left = makeButton(cities[ix.left], 'left');
    const center = makeButton(cities[ix.center], 'center');
    const right = makeButton(cities[ix.right], 'right');
    place(left, P.left);
    place(center, P.center);
    place(right, P.right);
    track.replaceChildren(left, center, right);
    nodes = { left, center, right };
    track.dataset.current = cities[currentIndex].id;
  }

  function setCity(cityId, { animate = false } = {}) {
    const newIndex = cities.findIndex((c) => c.id === cityId);
    if (newIndex < 0) return;
    if (newIndex === currentIndex && nodes) return;

    const canAnimate = animate && currentIndex >= 0 && nodes && n > 1 && !reduceMotion();
    if (!canAnimate) {
      const hadFocus = track.contains(document.activeElement);
      currentIndex = newIndex;
      renderInstant();
      if (hadFocus) nodes.center.focus({ preventScroll: true });
      return;
    }

    rotateTo(newIndex);
  }

  function rotateTo(newIndex) {
    const oldIndex = currentIndex;
    const prev = (oldIndex - 1 + n) % n;
    const next = (oldIndex + 1) % n;
    let direction;
    if (newIndex === prev) direction = -1; // clicked left: everything drifts right
    else if (newIndex === next) direction = 1; // clicked right: everything drifts left
    else {
      currentIndex = newIndex;
      renderInstant();
      return;
    }

    const hadFocus = track.contains(document.activeElement);
    currentIndex = newIndex;
    busy = true;
    const P = metrics();
    const duration = 600;
    // A deliberately generous overshoot: the names glide past their slot a
    // little, then settle back with a soft springy "duang".
    const easing = 'cubic-bezier(0.22, 1.72, 0.36, 1)';
    const animations = [];

    function spring(el, from, to) {
      animations.push(el.animate(
        [
          { transform: transformOf(from), opacity: from.opacity },
          { transform: transformOf(to), opacity: to.opacity },
        ],
        { duration, easing, fill: 'both' },
      ));
    }

    // The three existing nodes: one becomes the new centre, one moves to the
    // side, and the outermost one slides off.
    const moves = direction === -1
      ? [[nodes.left, 'left', 'center'], [nodes.center, 'center', 'right'], [nodes.right, 'right', 'offRight']]
      : [[nodes.right, 'right', 'center'], [nodes.center, 'center', 'left'], [nodes.left, 'left', 'offLeft']];

    for (const [el, fromRole, toRole] of moves) {
      if (toRole === 'center') {
        const city = cities[newIndex];
        el.classList.remove('is-side', 'is-left', 'is-right');
        el.classList.add('is-center');
        el.tabIndex = -1;
        el.setAttribute('aria-current', 'page');
        el.setAttribute('aria-label', `${city.name}，当前城市`);
      } else if (toRole === 'left' || toRole === 'right') {
        const city = cities[cities.findIndex((c) => c.id === el.dataset.cityId)];
        el.classList.remove('is-center', 'is-left', 'is-right');
        el.classList.add('is-side', `is-${toRole}`);
        el.tabIndex = 0;
        el.removeAttribute('aria-current');
        el.setAttribute('aria-label', `切换到${city.name}`);
      }
      spring(el, P[fromRole], P[toRole]);
    }

    // The wrapped-around city: its old copy leaves one edge while a fresh
    // copy drifts in from the opposite edge.
    const incomingRole = direction === -1 ? 'left' : 'right';
    const incomingCityIndex = direction === -1 ? (newIndex - 1 + n) % n : (newIndex + 1) % n;
    const incoming = makeButton(cities[incomingCityIndex], incomingRole);
    const fromKey = direction === -1 ? 'offLeft' : 'offRight';
    place(incoming, P[fromKey]);
    track.appendChild(incoming);
    spring(incoming, P[fromKey], P[incomingRole]);

    Promise.allSettled(animations.map((a) => a.finished)).then(() => {
      busy = false;
      renderInstant();
      if (hadFocus && track.offsetParent !== null) {
        nodes.center.focus({ preventScroll: true });
      }
    });
  }

  window.addEventListener('resize', () => {
    if (busy || currentIndex < 0 || !nodes || track.offsetParent === null) return;
    renderInstant();
  });

  return {
    setCity,
    focusCurrent: () => { if (nodes) nodes.center.focus({ preventScroll: true }); },
    getCurrentId: () => cities[currentIndex]?.id ?? null,
    isBusy: () => busy,
  };
}
