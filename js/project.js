(() => {
  const { esc, extractYouTubeId, load } = window.PortfolioStore;

  function categoryLabel(cat) {
    if (cat === 'unreal') return 'Unreal Engine';
    if (cat === 'unity') return 'Unity Engine';
    if (cat === 'cinematic') return 'UE Cinematic';
    return cat;
  }

  function buildMediaItems(project, ytId) {
    const items = [];
    if (ytId) {
      items.push({
        type: 'video',
        ytId,
        thumb: `https://i.ytimg.com/vi/${encodeURIComponent(ytId)}/mqdefault.jpg`,
        label: 'Gameplay Video'
      });
    }
    const shots = Array.isArray(project.screenshots) ? project.screenshots.filter(Boolean) : [];
    shots.forEach((src, i) => {
      items.push({
        type: 'image',
        src,
        thumb: src,
        label: `Screenshot ${i + 1}`
      });
    });
    if (!items.length && project.thumbnail) {
      items.push({
        type: 'image',
        src: project.thumbnail,
        thumb: project.thumbnail,
        label: 'Preview'
      });
    }
    return items;
  }

  function initShowcase(project, mediaItems) {
    const stage = document.getElementById('steam-stage');
    const strip = document.getElementById('steam-thumb-strip');
    if (!stage || !mediaItems.length) return;

    let activeIdx = 0;
    const imageItems = mediaItems.filter(m => m.type === 'image');
    let lbIdx = 0;

    function renderStage(idx) {
      activeIdx = (idx + mediaItems.length) % mediaItems.length;
      const item = mediaItems[activeIdx];
      const arrows = mediaItems.length > 1
        ? `<button type="button" class="stage-nav-btn prev" id="stage-prev" aria-label="Previous media">‹</button>
           <button type="button" class="stage-nav-btn next" id="stage-next" aria-label="Next media">›</button>`
        : '';

      if (item.type === 'video') {
        stage.innerHTML = `
          <iframe
            src="https://www.youtube.com/embed/${encodeURIComponent(item.ytId)}?rel=0"
            title="${esc(project.title)} Gameplay"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen></iframe>
        `;
      } else {
        stage.innerHTML = `
          <img class="steam-stage-img" id="stage-active-img" src="${esc(item.src)}" alt="${esc(project.title)} — ${esc(item.label)}" />
          ${arrows}
          <button type="button" class="stage-expand-btn" id="stage-expand-btn">⛶ Fullscreen</button>
        `;
        const openLb = () => {
          const imgIndex = imageItems.findIndex(m => m.src === item.src);
          openLightbox(imgIndex >= 0 ? imgIndex : 0);
        };
        document.getElementById('stage-active-img').addEventListener('click', openLb);
        document.getElementById('stage-expand-btn').addEventListener('click', openLb);
        if (mediaItems.length > 1) {
          document.getElementById('stage-prev').addEventListener('click', () => renderStage(activeIdx - 1));
          document.getElementById('stage-next').addEventListener('click', () => renderStage(activeIdx + 1));
        }
      }

      if (strip) {
        strip.querySelectorAll('.steam-thumb').forEach((btn, i) => {
          btn.classList.toggle('active', i === activeIdx);
          if (i === activeIdx) {
            btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          }
        });
      }
    }

    if (strip) {
      strip.addEventListener('click', (e) => {
        const btn = e.target.closest('.steam-thumb');
        if (!btn) return;
        renderStage(Number(btn.dataset.idx));
      });
      const prevBtn = document.getElementById('strip-prev');
      const nextBtn = document.getElementById('strip-next');
      if (prevBtn) prevBtn.addEventListener('click', () => { strip.scrollLeft -= 260; });
      if (nextBtn) nextBtn.addEventListener('click', () => { strip.scrollLeft += 260; });
    }

    const lb = document.getElementById('steam-lightbox');
    const lbImg = document.getElementById('lb-img');
    const lbTitle = document.getElementById('lb-title');
    const lbCount = document.getElementById('lb-count');

    function renderLightbox(i) {
      if (!imageItems.length) return;
      lbIdx = (i + imageItems.length) % imageItems.length;
      const cur = imageItems[lbIdx];
      lbImg.src = cur.src;
      lbImg.alt = `${project.title} — ${cur.label}`;
      lbTitle.textContent = `${project.title} — Screenshots`;
      lbCount.textContent = `${lbIdx + 1} / ${imageItems.length}`;
    }

    function openLightbox(i) {
      renderLightbox(i);
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
      lb.hidden = true;
      document.body.style.overflow = '';
    }

    document.getElementById('lb-close').addEventListener('click', closeLightbox);
    document.getElementById('lb-prev').addEventListener('click', () => renderLightbox(lbIdx - 1));
    document.getElementById('lb-next').addEventListener('click', () => renderLightbox(lbIdx + 1));
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.classList.contains('lightbox-body')) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') renderLightbox(lbIdx - 1);
      if (e.key === 'ArrowRight') renderLightbox(lbIdx + 1);
    });

    renderStage(0);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    document.getElementById('footer-year').textContent = new Date().getFullYear();
    const container = document.getElementById('project-detail');
    const id = new URLSearchParams(location.search).get('id');

    try {
      const { data } = await load();
      const projects = (data.projects || []).filter(p => p.visible !== false);
      const idx = projects.findIndex(p => p.id === id);
      const project = idx >= 0 ? projects[idx] : projects[0];

      if (!project) {
        container.innerHTML = '<p>Project not found. <a href="index.html" class="back-link">Return home</a></p>';
        return;
      }

      document.title = `${project.title} — ${data.profile?.name || 'Naresh Choudhary'}`;
      const ytId = extractYouTubeId(project.youtubeId);
      const mediaItems = buildMediaItems(project, ytId);
      const prev = idx > 0 ? projects[idx - 1] : null;
      const next = idx >= 0 && idx < projects.length - 1 ? projects[idx + 1] : null;

      const cs = project.caseStudy;
      const caseHtml = cs && (cs.problem || cs.architecture || cs.result) ? `
        <div style="margin-top: 36px;">
          <div class="kicker">Engineering Breakdown</div>
          <h2 class="section-title" style="font-size: 1.5rem;">Case Study</h2>
          <div class="case-grid">
            ${cs.problem ? `<div class="case-box"><h4>Challenge</h4><p style="margin:0;color:var(--text-muted);">${esc(cs.problem)}</p></div>` : ''}
            ${cs.architecture ? `<div class="case-box"><h4>Architecture</h4><p style="margin:0;color:var(--text-muted);">${esc(cs.architecture)}</p></div>` : ''}
            ${cs.result ? `<div class="case-box"><h4>Outcome</h4><p style="margin:0;color:var(--text-muted);">${esc(cs.result)}</p></div>` : ''}
          </div>
        </div>
      ` : '';

      const links = project.links || {};
      const linkBtns = [
        links.play ? `<a class="btn btn-primary" href="${esc(links.play)}" target="_blank" rel="noopener">Play / Store ↗</a>` : '',
        links.repo ? `<a class="btn btn-secondary" href="${esc(links.repo)}" target="_blank" rel="noopener">Source Code ↗</a>` : ''
      ].filter(Boolean).join('');

      const thumbStripHtml = mediaItems.length > 1 ? `
        <div class="steam-strip-wrap">
          <button type="button" class="strip-arrow" id="strip-prev" aria-label="Scroll thumbnails left">‹</button>
          <div class="steam-thumb-strip" id="steam-thumb-strip">
            ${mediaItems.map((m, i) => `
              <button type="button" class="steam-thumb ${i === 0 ? 'active' : ''}" data-idx="${i}" title="${esc(m.label)}">
                <img src="${esc(m.thumb)}" alt="${esc(m.label)}" loading="lazy" />
                ${m.type === 'video' ? '<span class="thumb-play-badge" aria-hidden="true">▶</span>' : ''}
              </button>
            `).join('')}
          </div>
          <button type="button" class="strip-arrow" id="strip-next" aria-label="Scroll thumbnails right">›</button>
        </div>
      ` : '';

      container.innerHTML = `
        <a href="index.html#projects" class="back-link">← Back to Portfolio</a>
        <div class="kicker">${esc(categoryLabel(project.category))}</div>
        <h1 class="hero-title" style="font-size: clamp(2rem, 4vw, 2.9rem);">${esc(project.title)}</h1>
        <p class="hero-desc" style="margin-bottom: 16px;">${esc(project.summary)}</p>
        ${linkBtns ? `<div class="hero-ctas">${linkBtns}</div>` : ''}

        <div class="meta-strip">
          <div class="stat-tile">
            <div class="stat-label">Engine</div>
            <div class="stat-value" style="font-size:1.1rem;">${esc(categoryLabel(project.category))}</div>
          </div>
          <div class="stat-tile">
            <div class="stat-label">Role</div>
            <div class="stat-value" style="font-size:1.1rem;">${esc(project.role || 'Game Developer')}</div>
          </div>
          <div class="stat-tile">
            <div class="stat-label">Year</div>
            <div class="stat-value" style="font-size:1.1rem;">${esc(project.year || '2024')}</div>
          </div>
          <div class="stat-tile">
            <div class="stat-label">Status</div>
            <div class="stat-value" style="font-size:1.1rem;">${project.featured ? 'Featured' : 'Archive'}</div>
          </div>
        </div>

        <div class="media-showcase">
          <div class="steam-stage" id="steam-stage"></div>
          ${thumbStripHtml}
        </div>

        <div class="detail-cols">
          <div class="contact-panel">
            <h2 style="font-family: var(--font-display); margin: 0 0 14px; font-size: 1.3rem;">Key Features &amp; Systems</h2>
            <ul class="exp-list" style="margin: 0;">
              ${(project.features || []).map(f => `<li>${esc(f)}</li>`).join('')}
            </ul>
          </div>

          <div class="contact-panel">
            <h2 style="font-family: var(--font-display); margin: 0 0 14px; font-size: 1.3rem;">Tech &amp; Thumbnail</h2>
            <div class="tag-row">
              ${(project.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}
            </div>
            <img src="${esc(project.thumbnail)}" alt="${esc(project.title)}" style="border-radius: 8px; border: 1px solid var(--border); max-height: 220px; width: 100%; object-fit: cover;" />
          </div>
        </div>

        ${caseHtml}

        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px; margin-top:40px; padding-top:24px; border-top:1px solid var(--border);">
          ${prev ? `<a class="btn btn-secondary" href="project.html?id=${encodeURIComponent(prev.id)}">← ${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a class="btn btn-secondary" href="project.html?id=${encodeURIComponent(next.id)}">${esc(next.title)} →</a>` : '<span></span>'}
        </div>

        <div id="steam-lightbox" class="lightbox" hidden role="dialog" aria-modal="true" aria-label="Screenshot Viewer">
          <div class="lightbox-head">
            <span id="lb-title" class="lightbox-title"></span>
            <button id="lb-close" type="button" class="lightbox-close">✕ Close (Esc)</button>
          </div>
          <div class="lightbox-body">
            <button id="lb-prev" type="button" class="stage-nav-btn prev" aria-label="Previous screenshot">‹</button>
            <img id="lb-img" src="" alt="" />
            <button id="lb-next" type="button" class="stage-nav-btn next" aria-label="Next screenshot">›</button>
          </div>
          <div class="lightbox-foot">
            <span id="lb-count"></span>
          </div>
        </div>
      `;

      initShowcase(project, mediaItems);
    } catch (err) {
      container.innerHTML = `<p style="color:#fca5a5;">Failed to load project: ${esc(err.message)}</p>`;
    }
  });
})();
