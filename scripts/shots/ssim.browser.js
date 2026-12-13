(async ([a, b]) => {
  const load = (src) =>
    new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = src;
    });
  const gray = (img) => {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const g = new Float64Array(c.width * c.height);
    for (let i = 0; i < g.length; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    return { g, w: c.width, h: c.height };
  };
  const [ia, ib] = await Promise.all([load(a), load(b)]);
  const A = gray(ia);
  const B = gray(ib);
  if (A.w !== B.w || A.h !== B.h) return { ssim: 0, error: 'size mismatch' };
  const C1 = (0.01 * 255) ** 2;
  const C2 = (0.03 * 255) ** 2;
  const N = 8;
  let sum = 0;
  let n = 0;
  for (let y = 0; y + N <= A.h; y += 4) {
    for (let x = 0; x + N <= A.w; x += 4) {
      let ma = 0, mb = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = (y + j) * A.w + x + i;
        ma += A.g[k];
        mb += B.g[k];
      }
      ma /= N * N;
      mb /= N * N;
      let va = 0, vb = 0, cv = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = (y + j) * A.w + x + i;
        const da = A.g[k] - ma, db = B.g[k] - mb;
        va += da * da;
        vb += db * db;
        cv += da * db;
      }
      const m = N * N - 1;
      va /= m; vb /= m; cv /= m;
      sum += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
      n++;
    }
  }
  return { ssim: n ? sum / n : 1 };
})
