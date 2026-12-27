// Zero-dependency local SVG QR Code generator (Byte mode, ECC Level L, Versions 1-6).
// Runs 100% offline so local and tunnel URLs are never sent to external QR APIs.

const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
let x = 1
for (let i = 0; i < 255; i += 1) {
  GF_EXP[i] = x
  GF_LOG[x] = i
  x <<= 1
  if (x & 0x100) x ^= 0x11d
}
for (let i = 255; i < 512; i += 1) {
  GF_EXP[i] = GF_EXP[i - 255]
}

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGeneratorPoly(degree) {
  let poly = [1]
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0)
    const factor = GF_EXP[i]
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], factor)
    }
    poly = next
  }
  return poly
}

function rsComputeEcc(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount)
  const buf = new Array(data.length + ecCount).fill(0)
  for (let i = 0; i < data.length; i += 1) buf[i] = data[i]
  for (let i = 0; i < data.length; i += 1) {
    const coef = buf[i]
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        buf[i + j] ^= gfMul(gen[j], coef)
      }
    }
  }
  return buf.slice(data.length)
}

// Version capacity specs for Error Correction Level L, single-block (V1-V5) and 2-block (V6).
const VERSION_SPECS = [
  null,
  { size: 21, totalData: 19, ecPerBlock: 7, blocks: 1, dataPerBlock: 19, align: [] },
  { size: 25, totalData: 34, ecPerBlock: 10, blocks: 1, dataPerBlock: 34, align: [6, 18] },
  { size: 29, totalData: 55, ecPerBlock: 15, blocks: 1, dataPerBlock: 55, align: [6, 22] },
  { size: 33, totalData: 80, ecPerBlock: 20, blocks: 1, dataPerBlock: 80, align: [6, 26] },
  { size: 37, totalData: 108, ecPerBlock: 26, blocks: 1, dataPerBlock: 108, align: [6, 30] },
  { size: 41, totalData: 136, ecPerBlock: 18, blocks: 2, dataPerBlock: 68, align: [6, 34] },
]

function selectVersion(byteLen) {
  for (let v = 1; v <= 6; v += 1) {
    // 4-bit mode + 8-bit length + byteLen bytes + up to 4-bit terminator
    const neededBits = 4 + 8 + byteLen * 8
    if (neededBits <= VERSION_SPECS[v].totalData * 8) {
      return v
    }
  }
  throw new Error('QR payload too long for local encoder (max 134 bytes).')
}

function encodeDataCodewords(bytes, spec) {
  const bits = []
  const pushBits = (val, count) => {
    for (let i = count - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1)
  }
  pushBits(0b0100, 4) // Byte mode
  pushBits(bytes.length, 8) // V1-V9 uses 8-bit length
  for (const b of bytes) pushBits(b, 8)
  const totalBits = spec.totalData * 8
  const term = Math.min(4, totalBits - bits.length)
  pushBits(0, term)
  while (bits.length % 8 !== 0) bits.push(0)

  const codewords = []
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j]
    codewords.push(byte)
  }
  const pads = [0xec, 0x11]
  let pi = 0
  while (codewords.length < spec.totalData) {
    codewords.push(pads[pi % 2])
    pi += 1
  }

  // Split into blocks, compute ECC, interleave
  const dataBlocks = []
  const ecBlocks = []
  let offset = 0
  for (let b = 0; b < spec.blocks; b += 1) {
    const chunk = codewords.slice(offset, offset + spec.dataPerBlock)
    offset += spec.dataPerBlock
    dataBlocks.push(chunk)
    ecBlocks.push(rsComputeEcc(chunk, spec.ecPerBlock))
  }
  const finalBytes = []
  for (let i = 0; i < spec.dataPerBlock; i += 1) {
    for (let b = 0; b < spec.blocks; b += 1) finalBytes.push(dataBlocks[b][i])
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (let b = 0; b < spec.blocks; b += 1) finalBytes.push(ecBlocks[b][i])
  }
  return finalBytes
}

function makeMatrix(size) {
  return Array.from({ length: size }, () => new Int8Array(size).fill(-1))
}

function placeFinder(mat, isFunc, r0, c0) {
  const size = mat.length
  for (let r = -1; r <= 7; r += 1) {
    for (let c = -1; c <= 7; c += 1) {
      const rr = r0 + r
      const cc = c0 + c
      if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue
      const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6
      const border = r === 0 || r === 6 || c === 0 || c === 6
      const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4
      const val = inOuter && (border || inner) ? 1 : 0
      mat[rr][cc] = val
      isFunc[rr][cc] = 1
    }
  }
}

function placeAlignment(mat, isFunc, cr, cc) {
  for (let r = -2; r <= 2; r += 1) {
    for (let c = -2; c <= 2; c += 1) {
      const dist = Math.max(Math.abs(r), Math.abs(c))
      const val = dist === 2 || dist === 0 ? 1 : 0
      mat[cr + r][cc + c] = val
      isFunc[cr + r][cc + c] = 1
    }
  }
}

function computeFormatBits(mask) {
  // ECC Level L = 01
  const data = (0b01 << 3) | mask
  let rem = data << 10
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10)
  }
  return ((data << 10) | rem) ^ 0x5412
}

function placeFormatInfo(mat, isFunc, mask) {
  const size = mat.length
  const fmt = computeFormatBits(mask)
  for (let i = 0; i <= 5; i += 1) {
    mat[8][i] = (fmt >>> i) & 1
    isFunc[8][i] = 1
  }
  mat[8][7] = (fmt >>> 6) & 1
  isFunc[8][7] = 1
  mat[8][8] = (fmt >>> 7) & 1
  isFunc[8][8] = 1
  mat[7][8] = (fmt >>> 8) & 1
  isFunc[7][8] = 1
  for (let i = 9; i <= 14; i += 1) {
    mat[14 - i][8] = (fmt >>> i) & 1
    isFunc[14 - i][8] = 1
  }

  for (let i = 0; i <= 7; i += 1) {
    mat[size - 1 - i][8] = (fmt >>> i) & 1
    isFunc[size - 1 - i][8] = 1
  }
  for (let i = 8; i <= 14; i += 1) {
    mat[8][size - 15 + i] = (fmt >>> i) & 1
    isFunc[8][size - 15 + i] = 1
  }
  mat[size - 8][8] = 1
  isFunc[size - 8][8] = 1
}

export function encodeQrMatrix(text) {
  const str = String(text || '')
  const bytes = Array.from(Buffer.from(str, 'utf8'))
  const version = selectVersion(bytes.length)
  const spec = VERSION_SPECS[version]
  const size = spec.size
  const mat = makeMatrix(size)
  const isFunc = makeMatrix(size)
  for (let r = 0; r < size; r += 1) isFunc[r].fill(0)

  placeFinder(mat, isFunc, 0, 0)
  placeFinder(mat, isFunc, 0, size - 7)
  placeFinder(mat, isFunc, size - 7, 0)

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    const val = i % 2 === 0 ? 1 : 0
    mat[6][i] = val
    isFunc[6][i] = 1
    mat[i][6] = val
    isFunc[i][6] = 1
  }

  // Alignment patterns (skip corners where finders live)
  for (const r of spec.align) {
    for (const c of spec.align) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue
      placeAlignment(mat, isFunc, r, c)
    }
  }

  // Reserve format info bits before placing data
  const mask = 0
  placeFormatInfo(mat, isFunc, mask)

  const stream = encodeDataCodewords(bytes, spec)
  const bits = []
  for (const b of stream) {
    for (let i = 7; i >= 0; i -= 1) bits.push((b >>> i) & 1)
  }

  let bi = 0
  let up = true
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let step = 0; step < size; step += 1) {
      const r = up ? size - 1 - step : step
      for (let lr = 0; lr < 2; lr += 1) {
        const c = right - lr
        if (isFunc[r][c]) continue
        const rawBit = bi < bits.length ? bits[bi] : 0
        bi += 1
        // Mask pattern 0: (r + c) % 2 === 0
        mat[r][c] = (r + c) % 2 === 0 ? rawBit ^ 1 : rawBit
      }
    }
    up = !up
  }

  return mat
}

export function renderQrSvg(text, { size = 180, margin = 4, dark = '#111827', light = '#ffffff' } = {}) {
  const matrix = encodeQrMatrix(text)
  const n = matrix.length
  const total = n + margin * 2
  const parts = []
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (matrix[r][c] === 1) {
        parts.push(`M${c + margin},${r + margin}h1v1h-1z`)
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${light}"/><path d="${parts.join('')}" fill="${dark}"/></svg>`
}
