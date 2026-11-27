// Fast exact drop-in for makefun-diff 1.0.0: same LF line split, prefix/suffix strip,
// Myers greedy search (prefer deletion on equal reach), and patch layout.

const FORMAT = 'makefun-diff/1';
const CONTEXT = 3;
const KEEP = 0;
const DELETE = 1;
const INSERT = 2;

/** Cut text after every LF; CR stays in the line; a final bare fragment is a line. */
function tokenize(text) {
  const parts = text.split('\n');
  const last = parts.length - 1;
  const lines = new Array(parts[last] === '' ? last : parts.length);
  for (let i = 0; i < last; i++) lines[i] = parts[i] + '\n';
  if (parts[last] !== '') lines[last] = parts[last];
  return lines;
}

/** Intern line slices to dense ids so equality is an integer compare. */
function internRange(a, a0, a1, b, b0, b1) {
  const map = new Map();
  const na = a1 - a0;
  const nb = b1 - b0;
  const ia = new Int32Array(na);
  const ib = new Int32Array(nb);
  let next = 0;
  for (let i = 0; i < na; i++) {
    const s = a[a0 + i];
    let id = map.get(s);
    if (id === undefined) {
      id = next++;
      map.set(s, id);
    }
    ia[i] = id;
  }
  for (let i = 0; i < nb; i++) {
    const s = b[b0 + i];
    let id = map.get(s);
    if (id === undefined) {
      id = next++;
      map.set(s, id);
    }
    ib[i] = id;
  }
  return [ia, ib];
}

/**
 * Myers greedy edit script on id arrays. Packed runs: kind,count,kind,count,...
 * kind is KEEP / DELETE / INSERT. Prefer deletion when delete/insert reach equally far.
 */
function editRuns(oldIds, newIds, oldLen, newLen) {
  if (oldLen === 0) return newLen === 0 ? [] : [INSERT, newLen];
  if (newLen === 0) return [DELETE, oldLen];

  const maxEdit = oldLen + newLen;
  const hist = new Array(maxEdit + 1);

  let oldPos = -1;
  let newPos = -1;
  while (oldPos + 1 < oldLen && newPos + 1 < newLen && oldIds[oldPos + 1] === newIds[newPos + 1]) {
    oldPos++;
    newPos++;
  }
  const v0 = new Int32Array(1);
  v0[0] = oldPos;
  hist[0] = v0;
  if (oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
    return oldPos >= 0 ? [KEEP, oldPos + 1] : [];
  }

  let doneD = -1;
  outer: for (let d = 1; d <= maxEdit; d++) {
    const prev = hist[d - 1];
    const cur = new Int32Array(d + 1);
    hist[d] = cur;
    for (let k = -d; k <= d; k += 2) {
      const ki = (k + d) >> 1;
      let removeOld = -2;
      let addOld = -2;
      if (k !== -d) {
        const po = prev[ki - 1];
        if (po >= -1 && po + 1 < oldLen) removeOld = po + 1;
      }
      if (k !== d) {
        const po = prev[ki];
        if (po >= -1 && po - k < newLen) addOld = po;
      }
      if (removeOld < -1 && addOld < -1) {
        cur[ki] = -2;
        continue;
      }
      // Prefer the candidate further into old; on a tie, prefer deletion.
      oldPos = removeOld >= addOld ? removeOld : addOld;
      newPos = oldPos - k;
      while (oldPos + 1 < oldLen && newPos + 1 < newLen && oldIds[oldPos + 1] === newIds[newPos + 1]) {
        oldPos++;
        newPos++;
      }
      cur[ki] = oldPos;
      if (oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
        doneD = d;
        break outer;
      }
    }
  }
  if (doneD < 0) throw new Error('makefun-diff: search failed');

  const rev = [];
  let x = oldLen - 1;
  let y = newLen - 1;
  for (let d = doneD; d > 0; d--) {
    const k = x - y;
    const prev = hist[d - 1];
    const ki = (k + d) >> 1;
    let removeOld = -2;
    let addOld = -2;
    if (k !== -d) {
      const po = prev[ki - 1];
      if (po >= -1 && po + 1 < oldLen) removeOld = po + 1;
    }
    if (k !== d) {
      const po = prev[ki];
      if (po >= -1 && po - k < newLen) addOld = po;
    }
    const byDelete = removeOld >= addOld;
    const oldPos0 = byDelete ? removeOld : addOld;
    const newPos0 = oldPos0 - k;
    const keep = x - oldPos0;
    if (keep > 0) {
      const last = rev.length - 2;
      if (last >= 0 && rev[last] === KEEP) rev[last + 1] += keep;
      else rev.push(KEEP, keep);
    }
    if (byDelete) {
      const last = rev.length - 2;
      if (last >= 0 && rev[last] === DELETE) rev[last + 1] += 1;
      else rev.push(DELETE, 1);
      x = oldPos0 - 1;
      y = newPos0;
    } else {
      const last = rev.length - 2;
      if (last >= 0 && rev[last] === INSERT) rev[last + 1] += 1;
      else rev.push(INSERT, 1);
      x = oldPos0;
      y = newPos0 - 1;
    }
  }
  if (x >= 0) {
    const keep = x + 1;
    const last = rev.length - 2;
    if (last >= 0 && rev[last] === KEEP) rev[last + 1] += keep;
    else rev.push(KEEP, keep);
  }

  const runs = new Array(rev.length);
  for (let i = 0, j = rev.length - 2; j >= 0; i += 2, j -= 2) {
    runs[i] = rev[j];
    runs[i + 1] = rev[j + 1];
  }
  return runs;
}

function writeLine(op, line, out) {
  if (line.charCodeAt(line.length - 1) === 10) out.push(op, line);
  else out.push(op, line, '\n%\n');
}

/** Exact makefun-diff/1 patch for { old, new }. */
export function diffPatch(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('makefun-diff: the input is { old, new }, two strings');
  }
  const a = tokenize(input.old);
  const b = tokenize(input.new);
  const n = a.length;
  const m = b.length;

  let prefix = 0;
  while (prefix < n && prefix < m && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix && a[n - 1 - suffix] === b[m - 1 - suffix]) suffix++;

  const midN = n - prefix - suffix;
  const midM = m - prefix - suffix;
  const midRuns =
    midN === 0 && midM === 0 ? [] : ((ids) => editRuns(ids[0], ids[1], midN, midM))(internRange(a, prefix, n - suffix, b, prefix, m - suffix));

  const changes = [];
  let o = prefix;
  let p = prefix;
  let deleted = 0;
  let inserted = 0;
  for (let ri = 0; ri < midRuns.length; ri += 2) {
    const kind = midRuns[ri];
    const count = midRuns[ri + 1];
    if (kind === KEEP) {
      o += count;
      p += count;
      continue;
    }
    let c = changes.length > 0 ? changes[changes.length - 1] : null;
    if (c === null || c.o + c.dels !== o || c.p + c.ins !== p) {
      c = { o, p, dels: 0, ins: 0 };
      changes.push(c);
    }
    if (kind === DELETE) {
      c.dels += count;
      o += count;
      deleted += count;
    } else {
      c.ins += count;
      p += count;
      inserted += count;
    }
  }

  if (changes.length === 0) {
    return `${FORMAT} old=${n} new=${m} hunks=0 deleted=0 inserted=0\n`;
  }

  const hunks = [];
  for (let i = 0; i < changes.length; i++) {
    const c = changes[i];
    const h = hunks.length > 0 ? hunks[hunks.length - 1] : null;
    const prev = h !== null ? h[h.length - 1] : null;
    if (prev !== null && c.o - (prev.o + prev.dels) <= 2 * CONTEXT) h.push(c);
    else hunks.push([c]);
  }

  const out = [`${FORMAT} old=${n} new=${m} hunks=${hunks.length} deleted=${deleted} inserted=${inserted}\n`];
  for (let hi = 0; hi < hunks.length; hi++) {
    const h = hunks[hi];
    const first = h[0];
    const last = h[h.length - 1];
    const oldStart = first.o > CONTEXT ? first.o - CONTEXT : 0;
    const newStart = first.p - (first.o - oldStart);
    const room = n - (last.o + last.dels);
    const after = CONTEXT < room ? CONTEXT : room;
    const oldEnd = last.o + last.dels + after;
    const newEnd = last.p + last.ins + after;
    out.push(`@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`);
    let at = oldStart;
    for (let ci = 0; ci < h.length; ci++) {
      const c = h[ci];
      for (; at < c.o; at++) writeLine('=', a[at], out);
      for (let i = 0; i < c.dels; i++) writeLine('-', a[c.o + i], out);
      for (let i = 0; i < c.ins; i++) writeLine('+', b[c.p + i], out);
      at = c.o + c.dels;
    }
    for (; at < oldEnd; at++) writeLine('=', a[at], out);
  }
  return out.join('');
}

/** Competition entrypoint. */
export function run(input) {
  return diffPatch(input);
}
