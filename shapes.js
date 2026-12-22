// Slash-cut corners like the reference: any element with data-cut gets a clip-path where the
// listed corners are chamfered and both ends of each cut are softly rounded.
//   data-cut="bl:48x52/14 br:56x72/22"
//   corner : horizontal x vertical size of the cut / rounding where the cut meets the edges
//   (px at a 1440px-wide viewport; scaled with the viewport)
// Corners that aren't listed keep the element's own border-radius.
window.NeoShapes = (() => {
  const DEFAULT_JOIN = 12;
  const scale = () => Math.min(1.15, Math.max(0.6, innerWidth / 1440));

  function parse(spec) {
    const cuts = {};
    spec.trim().split(/\s+/).filter(Boolean).forEach(token => {
      const [corner, size = '56'] = token.split(':');
      const [dims, join = DEFAULT_JOIN] = size.split('/');
      const [x, y = x] = dims.split('x').map(Number);
      cuts[corner] = { x, y, join: Number(join) };
    });
    return cuts;
  }

  const format = cuts => Object.entries(cuts).map(([k, c]) => `${k}:${c.x}x${c.y}/${c.join}`).join(' ');

  function draw(el) {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const s = scale();
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const cuts = parse(el.dataset.cut);
    const c = k => cuts[k] && { x: cuts[k].x * s, y: cuts[k].y * s, j: cuts[k].join * s };

    // polygon vertices, clockwise, each with its own corner rounding
    const v = [];
    const tl = c('tl'), tr = c('tr'), br = c('br'), bl = c('bl');
    tl ? v.push([0, tl.y, tl.j], [tl.x, 0, tl.j]) : v.push([0, 0, radius]);
    tr ? v.push([w - tr.x, 0, tr.j], [w, tr.y, tr.j]) : v.push([w, 0, radius]);
    br ? v.push([w, h - br.y, br.j], [w - br.x, h, br.j]) : v.push([w, h, radius]);
    bl ? v.push([bl.x, h, bl.j], [0, h - bl.y, bl.j]) : v.push([0, h, radius]);

    const f = n => +n.toFixed(2);
    let d = '';
    v.forEach(([x, y, r], i) => {
      const [px, py] = v[(i + v.length - 1) % v.length];
      const [nx, ny] = v[(i + 1) % v.length];
      const lp = Math.hypot(px - x, py - y), ln = Math.hypot(nx - x, ny - y);
      const rr = Math.min(r, lp / 2, ln / 2);
      const ax = x + (px - x) / lp * rr, ay = y + (py - y) / lp * rr;
      const bx = x + (nx - x) / ln * rr, by = y + (ny - y) / ln * rr;
      const k = 0.55; // cubic handles pulled toward the vertex
      d += `${i ? 'L' : 'M'}${f(ax)} ${f(ay)}C${f(ax + (x - ax) * k)} ${f(ay + (y - ay) * k)} ${f(bx + (x - bx) * k)} ${f(by + (y - by) * k)} ${f(bx)} ${f(by)}`;
    });
    el.style.clipPath = `path('${d}Z')`;
  }

  const all = () => [...document.querySelectorAll('[data-cut]')];
  const refresh = () => all().forEach(draw);

  const ro = new ResizeObserver(entries => entries.forEach(e => draw(e.target)));
  all().forEach(el => ro.observe(el));

  return { parse, format, refresh };
})();
