(() => {
  const { esc, load, clearDraft } = window.PortfolioStore;

  let state = {
    data: null,
    filter: 'all',
    search: '',
    showAllArchive: false,
    initialLimit: 6
  };

  function categoryLabel(cat) {
    if (cat === 'unreal') return 'Unreal Engine';
    if (cat === 'unity') return 'Unity Engine';
    if (cat === 'cinematic') return 'UE Cinematic';
    return cat;
  }

  function renderProjectCard(project) {
    const tagsHtml = (project.tags || []).slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join('');
    return `
      <a class="project-card" href="project.html?id=${encodeURIComponent(project.id)}">
        <div class="card-media">
          <img src="${esc(project.thumbnail)}" alt="${esc(project.title)}" loading="lazy" />
          <span class="engine-badge ${esc(project.category)}">${esc(categoryLabel(project.category))}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(project.title)}</h3>
          <p class="card-summary">${esc(project.summary)}</p>
          <div class="tag-row">${tagsHtml}</div>
          <div class="card-footer">
            <span>View Breakdown &amp; Video</span>
            <span>→</span>
          </div>
        </div>
      </a>
    `;
  }

  function renderArchive() {
    const grid = document.getElementById('archive-grid');
    const wrap = document.getElementById('show-more-wrap');
    const btn = document.getElementById('show-more-btn');

    const visibleProjects = (state.data.projects || []).filter(p => p.visible !== false);
    const q = state.search.trim().toLowerCase();

    const filtered = visibleProjects.filter(p => {
      if (state.filter !== 'all' && p.category !== state.filter) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.summary} ${(p.tags || []).join(' ')} ${p.category}`.toLowerCase();
      return hay.includes(q);
    });

    const isDefaultAll = state.filter === 'all' && !q;
    const list = (isDefaultAll && !state.showAllArchive)
      ? filtered.slice(0, state.initialLimit)
      : filtered;

    grid.innerHTML = list.length
      ? list.map(renderProjectCard).join('')
      : '<p style="color: var(--text-muted); grid-column: 1 / -1;">No matching projects found.</p>';

    if (isDefaultAll && filtered.length > state.initialLimit) {
      wrap.hidden = false;
      btn.textContent = state.showAllArchive
        ? 'Show Fewer Projects'
        : `Show All ${filtered.length} Projects`;
    } else {
      wrap.hidden = true;
    }

    applyScrollReveals(grid);
  }

  let revealObserver = null;

  function applyScrollReveals(scope = document) {
    if (!('IntersectionObserver' in window)) return;
    if (!revealObserver) {
      document.body.classList.add('anim-ready');
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-visible', 'true');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.04, rootMargin: '0px 0px 90px 0px' });
    }

    const targets = scope.querySelectorAll(
      '.section-head, .filter-bar, .stat-tile, .project-card, .timeline-card, .edu-card, .skill-group, .contact-panel'
    );
    const vh = window.innerHeight || 800;
    targets.forEach((el, idx) => {
      if (el.getAttribute('data-visible') === 'true') return;
      el.classList.add('reveal');
      el.style.setProperty('--reveal-delay', `${(idx % 3) * 65}ms`);
      const rect = el.getBoundingClientRect();
      if (rect.top < vh - 20 && rect.bottom > 0) {
        requestAnimationFrame(() => el.setAttribute('data-visible', 'true'));
      } else {
        revealObserver.observe(el);
      }
    });
  }

  function setupScrollFX() {
    const progressEl = document.getElementById('scroll-progress');
    const headerEl = document.getElementById('site-header');
    const navAnchors = [...document.querySelectorAll('#nav-links a[href^="#"]')];
    const sections = navAnchors
      .map(a => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    let ticking = false;
    const updateScroll = () => {
      ticking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progressEl) {
        const pct = Math.min(1, Math.max(0, y / maxScroll));
        progressEl.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
      if (headerEl) {
        headerEl.classList.toggle('scrolled', y > 24);
      }

      if (sections.length) {
        let activeId = '';
        const probe = y + 140;
        for (const sec of sections) {
          if (probe >= sec.offsetTop) activeId = sec.id;
        }
        navAnchors.forEach(a => {
          a.classList.toggle('active', activeId && a.getAttribute('href') === `#${activeId}`);
        });
      }
    };

    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScroll);
      }
    }, { passive: true });
    updateScroll();
  }

  function renderAll(data, isDraft) {
    state.data = data;
    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    if (isDraft) {
      const draftBanner = document.getElementById('draft-banner');
      if (draftBanner) draftBanner.hidden = false;
    }

    document.title = data.meta?.siteTitle || `${data.profile.name} — Portfolio`;
    setText('brand-name', data.meta?.brandName || 'NARESH.DEV');
    setText('hero-availability', data.profile.availability || '');
    setText('hero-name', data.profile.name || '');
    setText('hero-headline', data.profile.headline || '');
    setText('hero-location', data.profile.location || '');
    const heroAvatar = document.getElementById('hero-avatar');
    if (heroAvatar) {
      heroAvatar.src = data.profile.avatar || 'assets/images/Personal/NareshV2.png';
    }
    setText('about-text', data.profile.about || '');
    setText('footer-name', data.profile.name || '');
    setText('footer-year', new Date().getFullYear());

    const resumeBtn = document.getElementById('resume-btn');
    if (data.profile.resumeUrl) {
      resumeBtn.href = data.profile.resumeUrl;
      resumeBtn.hidden = false;
    }

    // Socials
    const c = data.contact || {};
    const socials = [
      { label: 'LinkedIn', url: c.linkedin },
      { label: 'GitHub', url: c.github },
      { label: 'Itch.io', url: c.itch },
      { label: 'Discord', url: c.discord }
    ].filter(s => s.url);

    document.getElementById('hero-socials').innerHTML = socials
      .map(s => `<a class="social-chip" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`)
      .join('');

    // Stats
    document.getElementById('stats-strip').innerHTML = (data.profile.stats || [])
      .map(st => `
        <div class="stat-tile">
          <div class="stat-value">${esc(st.value)}</div>
          <div class="stat-label">${esc(st.label)}</div>
        </div>
      `).join('');

    // Featured (Top 4-6)
    const featured = (data.projects || []).filter(p => p.visible !== false && p.featured);
    document.getElementById('featured-grid').innerHTML = featured.map(renderProjectCard).join('');

    // Archive
    renderArchive();

    // Experience
    document.getElementById('experience-list').innerHTML = (data.experience || []).map(exp => `
      <article class="timeline-card">
        <div class="exp-header">
          <div>
            <h3 class="exp-role">${esc(exp.role)}</h3>
            <div class="exp-company">${esc(exp.company)}</div>
          </div>
          <span class="exp-period">${esc(exp.period)}</span>
        </div>
        <p style="color: var(--text-muted); margin: 0;">${esc(exp.summary)}</p>
        <ul class="exp-list">
          ${(exp.highlights || []).map(h => `<li>${esc(h)}</li>`).join('')}
        </ul>
        <div class="tag-row" style="margin-bottom: 0;">
          ${(exp.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}
        </div>
      </article>
    `).join('');

    // Education
    document.getElementById('education-list').innerHTML = (data.education || []).map(ed => `
      <div class="edu-card">
        ${ed.logo ? `<img class="edu-logo" src="${esc(ed.logo)}" alt="${esc(ed.institution)}" loading="lazy" />` : ''}
        <div>
          <h4 class="edu-title">${esc(ed.title)}</h4>
          <div class="edu-meta">${esc(ed.institution)} · ${esc(ed.period)}</div>
          <div class="edu-meta" style="color: var(--blue-glow);">${esc(ed.grade)}</div>
        </div>
      </div>
    `).join('');

    // Skills
    document.getElementById('skills-grid').innerHTML = (data.skills || []).map(sg => `
      <div class="skill-group">
        <h3>${esc(sg.group)}</h3>
        <div class="skill-pills">
          ${(sg.items || []).map(item => `<span class="tag">${esc(item)}</span>`).join('')}
        </div>
      </div>
    `).join('');

    // Contact Info
    document.getElementById('contact-info').innerHTML = `
      <h3 style="font-family: var(--font-display); font-size: 1.45rem; letter-spacing: 0.04em; text-transform: uppercase; color: var(--chrome); margin: 0 0 12px;">Direct Channels</h3>
      <div class="contact-item">
        <div>
          <div style="font-size: 0.78rem; color: var(--text-muted); font-family: var(--font-mono);">EMAIL</div>
          <div>${esc(c.email)}</div>
        </div>
        <button id="copy-email-btn" type="button" class="btn btn-ghost">Copy</button>
      </div>
      <div class="contact-item">
        <div>
          <div style="font-size: 0.78rem; color: var(--text-muted); font-family: var(--font-mono);">PHONE</div>
          <div>${esc(c.phone)}</div>
        </div>
        <a class="btn btn-ghost" href="tel:${esc(c.phone)}">Call</a>
      </div>
      <div style="margin-top: 18px;">
        <div style="font-size: 0.78rem; color: var(--text-muted); font-family: var(--font-mono); margin-bottom: 10px;">PROFILES</div>
        <div class="social-row">
          ${socials.map(s => `<a class="social-chip" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join('')}
        </div>
      </div>
    `;

    const copyBtn = document.getElementById('copy-email-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(c.email || '');
          copyBtn.textContent = 'Copied!';
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1600);
        } catch (_) {}
      });
    }

    applyScrollReveals(document);
  }

  function setupEvents() {
    const toggle = document.getElementById('nav-toggle');
    const navLinks = document.getElementById('nav-links');
    toggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });

    document.getElementById('filter-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filter = btn.dataset.filter;
      state.showAllArchive = false;
      renderArchive();
    });

    document.getElementById('project-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderArchive();
    });

    document.getElementById('show-more-btn').addEventListener('click', () => {
      state.showAllArchive = !state.showAllArchive;
      renderArchive();
    });

    const discardBtn = document.getElementById('discard-draft-btn');
    if (discardBtn) {
      discardBtn.addEventListener('click', () => {
        clearDraft();
        location.reload();
      });
    }

    document.getElementById('contact-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = document.getElementById('form-status');
      const name = document.getElementById('c-name').value.trim();
      const email = document.getElementById('c-email').value.trim();
      const message = document.getElementById('c-message').value.trim();
      const endpoint = (state.data?.contact?.formEndpoint || '').trim();

      if (endpoint) {
        status.textContent = 'Sending...';
        try {
          const isUuidKey = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(endpoint);
          const web3Match = endpoint.match(/api\.web3forms\.com\/submit\?access_key=([^&]+)/i);
          const url = (isUuidKey || web3Match) ? 'https://api.web3forms.com/submit' : endpoint;
          const payload = (isUuidKey || web3Match)
            ? {
                access_key: isUuidKey ? endpoint : decodeURIComponent(web3Match[1]),
                subject: `Portfolio Inquiry from ${name}`,
                from_name: 'NARESH.DEV Portfolio',
                name,
                email,
                message
              }
            : { name, email, message };

          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload)
          });
          const result = await res.json().catch(() => ({}));
          if (!res.ok || result?.success === false) throw new Error(result?.message || 'Request failed');
          status.textContent = 'Message sent! Thanks for reaching out.';
          e.target.reset();
        } catch (_) {
          status.textContent = 'Could not send right now. Please try email directly.';
        }
      } else {
        const to = state.data?.contact?.email || 'choudharynaresh2018@gmail.com';
        window.location.href = `mailto:${to}?subject=${encodeURIComponent('Portfolio Inquiry from ' + name)}&body=${encodeURIComponent(message + '\n\nReply to: ' + email)}`;
        status.textContent = 'Opened your email app with the pre-filled message.';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    setupEvents();
    setupScrollFX();
    try {
      const { data, isDraft } = await load();
      renderAll(data, isDraft);
    } catch (err) {
      document.getElementById('featured-grid').innerHTML =
        `<p style="color:#fca5a5;">Could not load portfolio data (${esc(err.message)}). If opening locally via file://, run a local static server.</p>`;
    }
  });
})();
