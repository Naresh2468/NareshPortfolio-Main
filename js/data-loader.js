window.PortfolioStore = (() => {
  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function extractYouTubeId(input) {
    if (!input) return '';
    const trimmed = input.trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
    return match ? match[1] : trimmed;
  }

  async function load() {
    const res = await fetch('data/portfolio.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to load portfolio.json (${res.status})`);
    return { data: await res.json(), isDraft: false };
  }

  return { esc, extractYouTubeId, load };
})();
