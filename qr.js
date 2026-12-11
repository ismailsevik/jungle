/**
 * Jungle — Minimal Zero-Dependency QR Code SVG Encoder
 * Supports ISO/IEC 18004 Byte Mode, Error Correction Level M, Versions 1..10.
 */
(function () {
  'use strict';

  // GF(256) log/exp tables with primitive polynomial 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  }

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEcc(data, eccLen) {
    const gen = rsGeneratorPoly(eccLen);
    const rem = new Uint8Array(eccLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      rem.copyWithin(0, 1);
      rem[eccLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < eccLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // Version specs for EC Level M (versions 1..10):
  // [totalCodewords, eccPerBlock, numBlocks, alignCoords]
  // Note: for versions with two block groups, group2 = totalCodewords % numBlocks blocks with +1 data byte.
  const VERSIONS_M = [
    null,
    [26, 10, 1, []],
    [44, 16, 1, [6, 18]],
    [70, 26, 1, [6, 22]],
    [100, 18, 2, [6, 26]],
    [134, 24, 2, [6, 30]],
    [172, 16, 4, [6, 34]],
    [196, 18, 4, [6, 22, 38]],
    [242, 22, 4, [6, 24, 42]],
    [292, 22, 5, [6, 26, 46]],
    [346, 26, 5, [6, 28, 50]]
  ];

  // Exact EC-M block structure overrides where group 1 & 2 differ:
  // [g1Count, g1Data, g2Count, g2Data, eccPerBlock]
  const BLOCKS_M = [
    null,
    [1, 16, 0, 0, 10],
    [1, 28, 0, 0, 16],
    [1, 44, 0, 0, 26],
    [2, 32, 0, 0, 18],
    [2, 43, 0, 0, 24],
    [4, 27, 0, 0, 16],
    [4, 31, 0, 0, 18],
    [2, 38, 2, 39, 22],
    [3, 36, 2, 37, 22],
    [4, 43, 1, 44, 26]
  ];

  // Precomputed 15-bit format strings for EC Level M (bits 00) & masks 0..7 (already XORed with 0x5412)
  const FORMAT_BITS_M = [
    0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0
  ];

  // Version info 18-bit BCH codes for versions 7..10
  const VERSION_BITS = {
    7: 0x07c94,
    8: 0x085bc,
    9: 0x09a99,
    10: 0x0a4d3
  };

  function encodeUtf8(str) {
    if (window.TextEncoder) return Array.from(new TextEncoder().encode(str));
    const encoded = unescape(encodeURIComponent(str));
    const out = [];
    for (let i = 0; i < encoded.length; i++) out.push(encoded.charCodeAt(i));
    return out;
  }

  function pickVersion(byteLen) {
    for (let v = 1; v <= 10; v++) {
      const [g1c, g1d, g2c, g2d] = BLOCKS_M[v];
      const dataCap = g1c * g1d + g2c * g2d;
      const countBits = v <= 9 ? 8 : 16;
      const neededBytes = Math.ceil((4 + countBits + byteLen * 8) / 8);
      if (neededBytes <= dataCap) return v;
    }
    return 10;
  }

  function buildCodewords(bytes, version) {
    const [g1c, g1d, g2c, g2d, eccLen] = BLOCKS_M[version];
    const dataCap = g1c * g1d + g2c * g2d;
    const countBits = version <= 9 ? 8 : 16;
    const clipped = bytes.slice(0, Math.max(0, dataCap - 3));

    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }

    pushBits(0b0100, 4); // Byte mode
    pushBits(clipped.length, countBits);
    for (const b of clipped) pushBits(b, 8);

    // Terminator + pad to byte boundary
    const maxBits = dataCap * 8;
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataBytes.push(b);
    }
    const pads = [0xec, 0x11];
    let p = 0;
    while (dataBytes.length < dataCap) {
      dataBytes.push(pads[p & 1]);
      p++;
    }

    // Split into RS blocks
    const dataBlocks = [];
    const eccBlocks = [];
    let offset = 0;
    for (let i = 0; i < g1c; i++) {
      const blk = dataBytes.slice(offset, offset + g1d);
      offset += g1d;
      dataBlocks.push(blk);
      eccBlocks.push(rsComputeEcc(blk, eccLen));
    }
    for (let i = 0; i < g2c; i++) {
      const blk = dataBytes.slice(offset, offset + g2d);
      offset += g2d;
      dataBlocks.push(blk);
      eccBlocks.push(rsComputeEcc(blk, eccLen));
    }

    // Interleave data & ECC
    const result = [];
    const maxDataLen = Math.max(g1d, g2d);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) result.push(blk[i]);
      }
    }
    for (let i = 0; i < eccLen; i++) {
      for (const ecc of eccBlocks) result.push(ecc[i]);
    }
    return result;
  }

  function makeMatrix(version, codewords) {
    const size = version * 4 + 17;
    const mat = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(r, c, dark) {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      mat[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    }

    // Finder patterns + separators
    function drawFinder(top, left) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const dist = Math.max(Math.abs(r - 3), Math.abs(c - 3));
          setFunc(top + r, left + c, dist !== 2 && dist !== 4);
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    const coords = VERSIONS_M[version][3];
    for (let i = 0; i < coords.length; i++) {
      for (let j = 0; j < coords.length; j++) {
        const cr = coords[i];
        const cc = coords[j];
        if (isFunc[cr][cc]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setFunc(cr + dr, cc + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    // Dark module & reserve format info areas
    setFunc(size - 8, 8, true);
    for (let i = 0; i <= 8; i++) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, false);
      setFunc(size - 1 - i, 8, false);
    }

    // Version info for v >= 7
    if (version >= 7) {
      const vbits = VERSION_BITS[version];
      for (let i = 0; i < 18; i++) {
        const bit = ((vbits >>> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = size - 11 + (i % 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // Place data bits in zig-zag columns
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      const upward = (((right + 1) & 2) === 0);
      for (let vert = 0; vert < size; vert++) {
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (isFunc[r][c]) continue;
          let dark = 0;
          if (bitIdx < totalBits) {
            dark = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          mat[r][c] = dark;
        }
      }
    }

    // Evaluate masks 0..7 and choose lowest penalty
    const maskFns = [
      (r, c) => (r + c) % 2 === 0,
      (r, c) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ];

    function applyFormat(grid, mask) {
      const f = FORMAT_BITS_M[mask];
      for (let i = 0; i <= 5; i++) grid[8][i] = (f >>> (14 - i)) & 1;
      grid[8][7] = (f >>> 8) & 1;
      grid[8][8] = (f >>> 7) & 1;
      grid[7][8] = (f >>> 6) & 1;
      for (let i = 0; i <= 5; i++) grid[5 - i][8] = (f >>> (5 - i)) & 1;

      for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = (f >>> i) & 1;
      for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = (f >>> (14 - i)) & 1;
    }

    function penaltyScore(grid) {
      let score = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (grid[r][c] === grid[r][c - 1]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (grid[r][c] === grid[r - 1][c]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
        }
      }
      let dark = 0;
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (grid[r][c]) dark++;
      score += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
      return score;
    }

    let bestGrid = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const g = mat.map((row) => new Uint8Array(row));
      const fn = maskFns[m];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && fn(r, c)) g[r][c] ^= 1;
        }
      }
      applyFormat(g, m);
      const sc = penaltyScore(g);
      if (sc < bestScore) {
        bestScore = sc;
        bestGrid = g;
      }
    }
    return bestGrid;
  }

  window.generateQrSvg = function (text, pixelSize = 196) {
    const bytes = encodeUtf8(String(text || ''));
    const version = pickVersion(bytes.length);
    const codewords = buildCodewords(bytes, version);
    const grid = makeMatrix(version, codewords);
    const size = grid.length;
    const quiet = 4;
    const total = size + quiet * 2;

    let pathD = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c]) {
          pathD += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" role="img" aria-label="QR Kod"><rect width="${total}" height="${total}" rx="1.5" fill="#ffffff"/><path d="${pathD}" fill="#1b3225"/></svg>`;
  };
})();
