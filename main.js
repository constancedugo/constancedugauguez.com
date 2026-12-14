/* Constance Dugauguez — Portfolio
   Le JS n’ajoute que du poli. Tout fonctionne sans lui. */

(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Révélation du hero au chargement ─────────────────────── */

  /* Le CSS cache le hero (opacité 0) en attendant cette classe. Tout
     ce qui la pose doit donc être increvable : un requestAnimationFrame
     seul ne suffit pas — il ne se déclenche pas tant que l’onglet est
     en arrière-plan, et le titre resterait invisible. Le rAF garde la
     main dans le cas normal, le délai rattrape le reste. */
  const show = () => document.documentElement.classList.add('is-loaded');

  const reveal = () => {
    requestAnimationFrame(show);
    setTimeout(show, 1200);
  };

  if (reduceMotion) {
    show();
  } else if (document.fonts && document.fonts.ready) {
    // On attend la fonte pour que les lignes se lèvent déjà composées.
    Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]).then(reveal);
  } else {
    window.addEventListener('DOMContentLoaded', reveal);
  }

  /* ── Révélations au défilement (sections à venir) ─────────── */

  const revealables = document.querySelectorAll('[data-reveal]');

  if (revealables.length && !reduceMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    revealables.forEach((el) => observer.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add('is-visible'));
  }

  /* ── Machine à écrire du hero ─────────────────────────────── */

  /* Le mot de départ est déjà dans le HTML : sans JS, la phrase reste
     complète et juste. On ne prend la main qu’une fois la fonte posée. */

  const typer = document.querySelector('[data-typewriter]');

  if (typer && !reduceMotion) {
    const words = (typer.dataset.words || '')
      .split('|')
      .map((w) => w.trim())
      .filter(Boolean);

    if (words.length > 1) {
      const text = document.createElement('span');
      const caret = document.createElement('span');
      caret.className = 'typewriter-caret';
      caret.setAttribute('aria-hidden', 'true');

      /* Le mot qui défile change trop vite pour une synthèse vocale :
         on annonce le premier, puis on laisse la zone muette. */
      typer.textContent = '';
      typer.append(text, caret);
      text.textContent = words[0];

      /* La frappe se lit, elle ne défile pas : un mot doit avoir le
         temps d’être lu avant de partir. TYPE et ERASE sont des
         vitesses de base — la courbe ci-dessous les module. */
      const TYPE = 72, ERASE = 34, HOLD = 2000, BREATH = 420;
      let word = 0, letters = words[0].length, erasing = false;

      /* Une lettre posée seule claque ; une lettre posée dans un
         mouvement se fond. On part lentement, on prend de la vitesse
         au milieu, on ralentit en arrivant — la même courbe que les
         transitions CSS du site, appliquée au rythme des lettres. */
      const adoucir = (base, i, total) => {
        if (total < 2) return base;
        const t = i / (total - 1);          /* 0 → 1 sur le mot */
        const elan = Math.sin(Math.PI * t); /* 0 aux bords, 1 au centre */
        return base * (1.5 - 0.7 * elan);
      };

      const frame = () => {
        const current = words[word];
        let delay;

        if (erasing) {
          letters -= 1;
          delay = adoucir(ERASE, letters, current.length);
          if (letters === 0) {
            erasing = false;
            word = (word + 1) % words.length;
            delay = BREATH;
          }
        } else {
          if (letters < current.length) {
            letters += 1;
            delay = letters === current.length
              ? HOLD
              : adoucir(TYPE, letters, current.length);
            if (letters === current.length) erasing = true;
          } else {
            erasing = true;
            delay = HOLD;
          }
        }

        text.textContent = words[word].slice(0, letters);
        /* Onglet caché : requestAnimationFrame dort, setTimeout traîne.
           On se contente de reprendre là où on en est au retour. */
        setTimeout(frame, delay);
      };

      /* On attend que les deux lignes et le rappel soient posés :
         la frappe commence après le hero, pas pendant. */
      setTimeout(frame, 1750);
    }
  }

  /* ── Curseur ──────────────────────────────────────────────── */

  /* Trois conditions avant de masquer le curseur système, parce que
     le remplacer mal vaut bien pire que ne pas le remplacer :
       — un vrai pointeur (ni doigt, ni stylet) ;
       — pas de demande de mouvement réduit, auquel cas on laisse la
         flèche d’origine plutôt que d’imposer un suiveur ;
       — et le point n’est posé qu’à la première vraie souris vue,
         pour qu’un écran tactile branché sur un portable ne se
         retrouve jamais sans curseur du tout. */

  const pointeurFin = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (pointeurFin && !reduceMotion) {
    const point = document.createElement('div');
    point.className = 'cursor';
    point.setAttribute('aria-hidden', 'true');
    point.appendChild(document.createElement('span'));

    let viseX = 0, viseY = 0, x = 0, y = 0, rafId = null, ne = false;

    const boucle = () => {
      /* interpolation : le point rattrape la souris sans la coller —
         c’est ce retard infime qui lui donne du poids */
      x += (viseX - x) * 0.22;
      y += (viseY - y) * 0.22;
      point.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      /* on s’arrête net une fois posé : pas de boucle qui tourne
         dans le vide tant que la souris ne bouge pas */
      if (Math.abs(viseX - x) > 0.1 || Math.abs(viseY - y) > 0.1) {
        rafId = requestAnimationFrame(boucle);
      } else {
        rafId = null;
      }
    };

    const suivre = (e) => {
      viseX = e.clientX;
      viseY = e.clientY;

      if (!ne) {
        /* première souris : on pose le point sous elle sans glisser
           depuis le coin, puis seulement on masque la flèche */
        ne = true;
        x = viseX; y = viseY;
        document.body.appendChild(point);
        document.documentElement.classList.add('has-cursor');
      }

      point.classList.remove('is-out');
      if (!rafId) rafId = requestAnimationFrame(boucle);
    };

    const cliquable = 'a, button, summary, [role="button"], input, textarea, select';

    document.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') suivre(e);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      if (!ne || !e.target.closest) return;
      point.classList.toggle('is-link', !!e.target.closest(cliquable));
    }, { passive: true });

    document.addEventListener('pointerdown', () => point.classList.add('is-down'), { passive: true });
    document.addEventListener('pointerup', () => point.classList.remove('is-down'), { passive: true });

    /* sorti de la fenêtre : le point s’efface au lieu de rester
       collé au bord */
    document.addEventListener('mouseleave', () => point.classList.add('is-out'));
    window.addEventListener('blur', () => point.classList.add('is-out'));

    /* Le fond bordeaux avalerait un point bordeaux. On inverse sur
       les zones sombres, en s’appuyant sur le survol plutôt que sur
       un relevé de couleur à chaque image. */
    const zonesSombres = document.querySelectorAll('.site-footer');
    zonesSombres.forEach((zone) => {
      zone.addEventListener('pointerenter', () => point.classList.add('is-inverted'));
      zone.addEventListener('pointerleave', () => point.classList.remove('is-inverted'));
    });
  }

  /* ── Horloge du colophon (heure de New York) ──────────────── */

  const clock = document.querySelector('[data-clock]');

  if (clock) {
    const tick = () => {
      /* en-GB plutôt que en-US : même langue, mais affichage 24 h,
         plus sobre qu’un « 10:51:29 PM » dans une ligne de colophon */
      clock.textContent = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'America/New_York',
      }).format(new Date());
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ── Filtres de la grille de travaux ──────────────────────── */

  /* Sans ce script, les boutons ne font rien et la grille reste
     entière : c'est l'état correct, pas une panne. */

  const filterBar = document.querySelector('[data-works-filters]');
  const worksGrid = document.querySelector('.works__grid');

  if (filterBar && worksGrid) {
    const works = Array.from(worksGrid.querySelectorAll('.work'));

    /* Plus rien à replacer : les trois colonnes n'assignent aucune
       cellule à personne, donc masquer un projet suffit — les
       suivants se retassent d'eux-mêmes. (Avec la composition
       d'avant, il fallait renuméroter les projets visibles à chaque
       clic, sans quoi la grille se trouait.) */

    /* Rythme 2 – 3 – 2… : une rangée de deux grandes vignettes, puis
       trois carrées, et ainsi de suite. La dernière rangée s'ajuste
       pour qu'aucun projet ne reste seul : 7 → 2·3·2, 8 → 2·3·3,
       6 → 2·2·2. Recalculé à chaque filtre. */
    const rowSizes = (n) => {
      if (n <= 3) return [n];
      const rows = [];
      let rest = n;
      for (let i = 0; rest > 0; i++) {
        let k = i % 2 === 0 ? 2 : 3;
        if (rest <= 3) k = rest;
        else if (rest - k === 1) k = k === 3 ? 2 : 3;
        rows.push(k);
        rest -= k;
      }
      return rows;
    };

    const balance = () => {
      const visible = works.filter((work) => !work.hidden);
      let index = 0;
      rowSizes(visible.length).forEach((size) => {
        for (let j = 0; j < size; j++) {
          visible[index++].dataset.size = size === 3 ? 'sm' : 'lg';
        }
      });
    };

    balance();

    filterBar.addEventListener('click', (event) => {
      const button = event.target.closest('[data-filter]');
      if (!button) return;

      const wanted = button.dataset.filter;

      filterBar.querySelectorAll('[data-filter]').forEach((other) => {
        other.setAttribute('aria-pressed', String(other === button));
      });

      works.forEach((work) => {
        /* un projet peut avoir plusieurs catégories, séparées par
           des espaces : data-category="identity art-direction" */
        const cats = work.dataset.category.split(' ');
        work.hidden = wanted !== 'all' && !cats.includes(wanted);
        /* Un projet resté sous le pli n'a jamais croisé l'observateur
           de défilement : réaffiché par un filtre, il resterait à
           l'opacité zéro. On le déclare vu. */
        work.classList.add('is-visible');
      });

      balance();
    });
  }

  /* ── Les pastilles de compétences (page About) ───────────── */

  /* Sans JS, elles sont déjà posées autour du titre. Le script ne
     fait que les faire tomber à l'arrivée, et les rendre mobiles
     à la souris — on peut les pousser, les lancer, elles restent
     sur la table. */

  const table = document.querySelector('[data-skills]');

  if (table) {
    if (!reduceMotion && 'IntersectionObserver' in window) {
      table.classList.add('is-armed');
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          table.classList.add('is-dropped');
          io.disconnect();
        }
      }, { threshold: 0.35 });
      io.observe(table);
    }

    const sourisFine = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 44.0625rem)');

    if (sourisFine.matches) {
      table.classList.add('is-draggable');

      table.querySelectorAll('.pill-slot').forEach((slot) => {
        let dx = 0, dy = 0, startX = 0, startY = 0, ox = 0, oy = 0;
        let vx = 0, vy = 0, lastX = 0, lastY = 0, lastT = 0, glisse = null;

        const poser = () => {
          slot.style.setProperty('--dx', `${dx}px`);
          slot.style.setProperty('--dy', `${dy}px`);
        };

        /* la pastille ne sort pas de la table */
        const borner = () => {
          const t = table.getBoundingClientRect();
          const r = slot.getBoundingClientRect();
          let rebond = false;
          if (r.left < t.left)     { dx += t.left - r.left;     vx = -vx * 0.5; rebond = true; }
          if (r.right > t.right)   { dx -= r.right - t.right;   vx = -vx * 0.5; rebond = true; }
          if (r.top < t.top)       { dy += t.top - r.top;       vy = -vy * 0.5; rebond = true; }
          if (r.bottom > t.bottom) { dy -= r.bottom - t.bottom; vy = -vy * 0.5; rebond = true; }
          if (rebond) poser();
        };

        slot.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          cancelAnimationFrame(glisse);
          slot.setPointerCapture(e.pointerId);
          slot.classList.add('is-dragging');
          startX = e.clientX; startY = e.clientY; ox = dx; oy = dy;
          lastX = e.clientX; lastY = e.clientY; lastT = performance.now();
          vx = vy = 0;
          e.preventDefault();
        });

        slot.addEventListener('pointermove', (e) => {
          if (!slot.hasPointerCapture(e.pointerId)) return;
          const now = performance.now();
          const dt = Math.max(now - lastT, 1);
          vx = (e.clientX - lastX) / dt * 16;
          vy = (e.clientY - lastY) / dt * 16;
          lastX = e.clientX; lastY = e.clientY; lastT = now;
          dx = ox + e.clientX - startX;
          dy = oy + e.clientY - startY;
          poser();
          borner();
        });

        const lacher = (e) => {
          if (!slot.hasPointerCapture(e.pointerId)) return;
          slot.releasePointerCapture(e.pointerId);
          slot.classList.remove('is-dragging');
          if (reduceMotion) return;
          /* un petit élan, qui s'éteint par frottement */
          const elan = () => {
            vx *= 0.92; vy *= 0.92;
            if (Math.abs(vx) < 0.2 && Math.abs(vy) < 0.2) return;
            dx += vx; dy += vy;
            poser();
            borner();
            glisse = requestAnimationFrame(elan);
          };
          glisse = requestAnimationFrame(elan);
        };

        slot.addEventListener('pointerup', lacher);
        slot.addEventListener('pointercancel', lacher);
      });
    }
  }

  /* ── Petit mot pour les curieuses et curieux ──────────────── */

  console.log(
    '%c\n' +
    '┌──────────────────────────────────────────────┐\n' +
    '│                                              │\n' +
    '│   Constance Dugauguez — Portfolio            │\n' +
    '│   Composé en Instrument Serif & Afacad.      │\n' +
    '│   Trois couleurs, un crayon, des marges.     │\n' +
    '│   Conçu & codé à la main — MMXXVI            │\n' +
    '│                                              │\n' +
    '└──────────────────────────────────────────────┘\n',
    'color:#FFFDEF; background:#580119; font-family:Georgia,serif; line-height:1.4;'
  );
})();
