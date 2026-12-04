(() => {
  const { esc, extractYouTubeId, load } = window.PortfolioStore;

  function categoryLabel(cat) {
    if (cat === 'unreal') return 'Unreal Engine';
    if (cat === 'unity') return 'Unity Engine';
    if (cat === 'cinematic') return 'UE Cinematic';
    return cat;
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

        ${ytId ? `
          <div class="video-frame">
            <iframe
              src="https://www.youtube.com/embed/${encodeURIComponent(ytId)}?rel=0"
              title="${esc(project.title)} Gameplay"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
              loading="lazy"></iframe>
          </div>
        ` : `
          <div class="video-frame">
            <img src="${esc(project.thumbnail)}" alt="${esc(project.title)}" style="width:100%;height:100%;object-fit:cover;" />
          </div>
        `}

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
      `;
    } catch (err) {
      container.innerHTML = `<p style="color:#fca5a5;">Failed to load project: ${esc(err.message)}</p>`;
    }
  });
})();
