(() => {
  const header = document.querySelector('[data-header]');
  const menuButton = document.querySelector('[data-menu-toggle]');
  const nav = document.querySelector('[data-nav]');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 18);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  const closeMenu = () => {
    header?.classList.remove('nav-open');
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', '打开导航菜单');
  };
  menuButton?.addEventListener('click', () => {
    const willOpen = !header.classList.contains('nav-open');
    header.classList.toggle('nav-open', willOpen);
    menuButton.setAttribute('aria-expanded', String(willOpen));
    menuButton.setAttribute('aria-label', willOpen ? '关闭导航菜单' : '打开导航菜单');
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header?.classList.contains('nav-open')) {
      closeMenu();
      menuButton?.focus();
    }
  });
  document.addEventListener('click', event => {
    if (header?.classList.contains('nav-open') && !header.contains(event.target)) closeMenu();
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 960) closeMenu();
  });

  document.querySelectorAll('[data-preview]').forEach(preview => {
    const buttons = [...preview.querySelectorAll('[data-preview-view]')];
    const content = [...preview.querySelectorAll('[data-preview-content]')];
    buttons.forEach(button => button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const view = button.dataset.previewView;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      content.forEach(item => {
        const active = item.dataset.previewContent === view;
        item.hidden = !active;
        item.classList.toggle('is-entering', active);
      });
    }));
  });

  const diagram = document.querySelector('.context-diagram');
  const diagramLines = diagram?.querySelector('[data-diagram-lines]');
  const diagramConnectors = diagram?.querySelector('[data-diagram-connectors]');
  if (diagram && diagramLines && diagramConnectors) {
    const sources = [...diagram.querySelectorAll('.diagram-sources article')];
    const outputs = [...diagram.querySelectorAll('.diagram-outputs article')];
    const core = diagram.querySelector('.context-core');
    let diagramTimer;
    const layoutRect = element => {
      let x = 0;
      let y = 0;
      let current = element;
      while (current && current !== diagram) {
        x += current.offsetLeft;
        y += current.offsetTop;
        current = current.offsetParent;
      }
      return { x, y, width: element.offsetWidth, height: element.offsetHeight };
    };
    const point = value => Math.round(value * 100) / 100;
    const drawDiagram = () => {
      if (getComputedStyle(diagramLines).display === 'none' || !core) return;
      const width = diagram.clientWidth;
      const height = diagram.clientHeight;
      if (!width || !height) return;
      const sourceRects = sources.map(layoutRect);
      const outputRects = outputs.map(layoutRect);
      const coreRect = layoutRect(core);
      const sourceRight = Math.max(...sourceRects.map(rect => rect.x + rect.width));
      const outputLeft = Math.min(...outputRects.map(rect => rect.x));
      const coreLeft = coreRect.x;
      const coreRight = coreRect.x + coreRect.width;
      const coreY = coreRect.y + coreRect.height / 2;
      if (coreLeft <= sourceRight || outputLeft <= coreRight) return;
      const leftRail = sourceRight + (coreLeft - sourceRight) * 0.58;
      const rightRail = coreRight + (outputLeft - coreRight) * 0.42;
      const sourceY = sourceRects.map(rect => rect.y + rect.height / 2);
      const outputY = outputRects.map(rect => rect.y + rect.height / 2);
      const segments = sourceY.map(y => `M${point(sourceRight)} ${point(y)}H${point(leftRail)}`);
      segments.push(`M${point(leftRail)} ${point(sourceY[0])}V${point(sourceY.at(-1))}`);
      segments.push(`M${point(leftRail)} ${point(coreY)}H${point(coreLeft)}`);
      segments.push(`M${point(coreRight)} ${point(coreY)}H${point(rightRail)}`);
      segments.push(`M${point(rightRail)} ${point(outputY[0])}V${point(outputY.at(-1))}`);
      outputY.forEach((y, index) => segments.push(`M${point(rightRail)} ${point(y)}H${point(outputRects[index].x)}`));
      diagramLines.setAttribute('viewBox', `0 0 ${width} ${height}`);
      diagramConnectors.setAttribute('d', segments.join(''));
      diagramLines.classList.add('is-ready');
    };
    const scheduleDiagram = () => {
      window.clearTimeout(diagramTimer);
      diagramTimer = window.setTimeout(drawDiagram, 32);
    };
    drawDiagram();
    if ('ResizeObserver' in window) {
      const diagramObserver = new ResizeObserver(scheduleDiagram);
      [diagram, ...sources, ...outputs, core].filter(Boolean).forEach(element => diagramObserver.observe(element));
    }
    window.addEventListener('resize', scheduleDiagram);
    window.addEventListener('load', scheduleDiagram, { once: true });
    document.fonts?.ready.then(scheduleDiagram);
  }

  document.querySelectorAll('[data-tour]').forEach(tour => {
    const tabs = [...tour.querySelectorAll('[data-tour-tab]')];
    const panels = [...tour.querySelectorAll('[data-tour-panel]')];
    const selectTab = (name, moveFocus = false) => {
      tabs.forEach(tab => {
        const active = tab.dataset.tourTab === name;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        if (active && moveFocus) tab.focus();
      });
      panels.forEach(panel => {
        const active = panel.dataset.tourPanel === name;
        panel.hidden = !active;
        panel.classList.toggle('is-entering', active);
      });
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(tab.dataset.tourTab));
      tab.addEventListener('keydown', event => {
        let nextIndex;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex !== undefined) {
          event.preventDefault();
          selectTab(tabs[nextIndex].dataset.tourTab, true);
        }
      });
    });
  });

  document.querySelectorAll('.faq-item button').forEach(button => {
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      const answer = document.getElementById(button.getAttribute('aria-controls'));
      button.setAttribute('aria-expanded', String(!expanded));
      answer?.setAttribute('aria-hidden', String(expanded));
    });
  });

  const clippedLabels = [...document.querySelectorAll('[data-truncate]')];
  const updateClippedLabels = () => {
    clippedLabels.forEach(label => {
      if (label.scrollWidth > label.clientWidth) label.title = label.textContent.trim();
      else label.removeAttribute('title');
    });
  };
  if ('ResizeObserver' in window) {
    const labelObserver = new ResizeObserver(updateClippedLabels);
    clippedLabels.forEach(label => labelObserver.observe(label));
  } else {
    window.addEventListener('resize', updateClippedLabels);
  }
  document.fonts?.ready.then(updateClippedLabels);
  updateClippedLabels();

  const groups = [...document.querySelectorAll('[data-reveal]')];
  const pendingGroups = new Set();
  let revealObserver;

  const revealGroup = (group, immediate = false) => {
    group.classList.remove('reveal-awaiting');
    const items = group.__revealItems || [];
    items.forEach(item => {
      item.classList.add('is-revealed');
      if (immediate) item.classList.add('reveal-now');
    });
    revealObserver?.unobserve(group);
    pendingGroups.delete(group);
    window.setTimeout(() => {
      items.forEach(item => item.classList.remove('reveal-pending', 'is-revealed', 'reveal-now'));
    }, 1050);
  };

  if (!motionQuery.matches && 'IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) revealGroup(entry.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -7% 0px' });

    groups.forEach(group => {
      const descendants = [...group.querySelectorAll('[data-reveal-item]')];
      const items = descendants.length ? descendants : [group];
      group.__revealItems = items;
      items.forEach((item, index) => item.style.setProperty('--reveal-index', Math.min(index, 5)));
      const rect = group.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.94) {
        group.classList.add('reveal-awaiting');
        items.forEach(item => item.classList.add('reveal-pending'));
        pendingGroups.add(group);
        revealObserver.observe(group);
      }
    });
  }

  document.addEventListener('focusin', event => {
    const group = event.target.closest('[data-reveal]');
    if (group && pendingGroups.has(group)) revealGroup(group, true);
  });
  motionQuery.addEventListener('change', event => {
    if (!event.matches) return;
    pendingGroups.forEach(group => revealGroup(group, true));
    revealObserver?.disconnect();
  });

  const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  const observedSections = navLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && observedSections.length) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => {
          const active = link.getAttribute('href') === `#${entry.target.id}`;
          link.classList.toggle('is-active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-25% 0px -60% 0px', threshold: 0 });
    observedSections.forEach(section => sectionObserver.observe(section));
  }
})();
