// Estudio reproducible de posiciones de jaque mate por combinación material en 6×6.
// Evidencia del RJ-17 de docs/rules-and-variants.md; no forma parte del motor.
// Uso: node docs/evidence/dead-position-6x6.mjs
//
// Alcance: piezas sin peones. Enumera colocaciones con simetría D4 y comprueba
// si existe alguna posición legal de jaque mate para cada combinación material.
// No prueba alcanzabilidad desde una posición concreta ni modelos con peones.
// La definición de ataque usada es la confirmada por el PO (FIDE 3.1.3): una
// pieza ataca aunque esté clavada.

const N = 6;
const SQ = N * N;

const idx = (x, y) => y * N + x;
const coords = (s) => [s % N, Math.floor(s / N)];

const KING_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const KNIGHT_DIRS = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];
const BISHOP_DIRS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const ROOK_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const kingMoves = [];
const knightMoves = [];
for (let s = 0; s < SQ; s++) {
  const [x, y] = coords(s);
  const km = [];
  const nm = [];
  for (const [dx, dy] of KING_DIRS) {
    const nx = x + dx,
      ny = y + dy;
    if (nx >= 0 && nx < N && ny >= 0 && ny < N) km.push(idx(nx, ny));
  }
  for (const [dx, dy] of KNIGHT_DIRS) {
    const nx = x + dx,
      ny = y + dy;
    if (nx >= 0 && nx < N && ny >= 0 && ny < N) nm.push(idx(nx, ny));
  }
  kingMoves[s] = km;
  knightMoves[s] = nm;
}

// Códigos de pieza: blancas positivas y negras negativas.
// 1 = K, 2 = N, 3 = B, 4 = R, 5 = Q.
const isWhite = (p) => p > 0;
const typeOf = (p) => Math.abs(p);

function slideTargets(from, dirs, board, includeOccupied) {
  const out = [];
  const [x0, y0] = coords(from);
  for (const [dx, dy] of dirs) {
    let x = x0 + dx,
      y = y0 + dy;
    while (x >= 0 && x < N && y >= 0 && y < N) {
      const t = idx(x, y);
      const p = board[t];
      if (p === 0) {
        out.push(t);
      } else {
        if (includeOccupied || isWhite(p) !== isWhite(board[from])) out.push(t);
        break;
      }
      x += dx;
      y += dy;
    }
  }
  return out;
}

function targets(piece, from, board, includeOccupied) {
  const type = typeOf(piece);
  const own = isWhite(piece);
  const filterOwn = (list) =>
    includeOccupied ? list : list.filter((s) => board[s] === 0 || isWhite(board[s]) !== own);

  if (type === 1) return filterOwn(kingMoves[from]);
  if (type === 2) return filterOwn(knightMoves[from]);
  if (type === 3) return slideTargets(from, BISHOP_DIRS, board, includeOccupied);
  if (type === 4) return slideTargets(from, ROOK_DIRS, board, includeOccupied);
  if (type === 5) return slideTargets(from, BISHOP_DIRS.concat(ROOK_DIRS), board, includeOccupied);
  throw new Error(`tipo de pieza desconocido: ${piece}`);
}

function attacksSquare(piece, from, square, board) {
  const type = typeOf(piece);
  if (type === 1) return kingMoves[from].includes(square);
  if (type === 2) return knightMoves[from].includes(square);
  return targets(piece, from, board, true).includes(square);
}

function findKing(board, white) {
  const code = white ? 1 : -1;
  for (let s = 0; s < SQ; s++) if (board[s] === code) return s;
  return -1;
}

function isAttacked(board, square, byWhite) {
  for (let s = 0; s < SQ; s++) {
    const p = board[s];
    if (p === 0 || s === square) continue;
    if (isWhite(p) !== byWhite) continue;
    if (attacksSquare(p, s, square, board)) return true;
  }
  return false;
}

// El defensor es siempre el bando negro en esta evidencia.
function hasLegalMove(board) {
  for (let from = 0; from < SQ; from++) {
    const p = board[from];
    if (p === 0 || isWhite(p)) continue;
    for (const to of targets(p, from, board, false)) {
      const dest = board[to];
      if (dest !== 0 && typeOf(dest) === 1) continue; // el rey nunca se captura
      board[to] = p;
      board[from] = 0;
      const legal =
        typeOf(p) === 1 ? !isAttacked(board, to, true) : !isAttacked(board, findKing(board, false), true);
      board[from] = p;
      board[to] = dest;
      if (legal) return true;
    }
  }
  return false;
}

function isLegalCheckmate(board) {
  const blackKing = findKing(board, false);
  const whiteKing = findKing(board, true);
  if (blackKing < 0 || whiteKing < 0) return false;
  if (isAttacked(board, whiteKing, false)) return false; // posición legal: el atacante no está en jaque
  if (!isAttacked(board, blackKing, true)) return false;
  return !hasLegalMove(board);
}

// Clases de casillas bajo el grupo de simetría D4 del tablero 6×6.
const orbitReps = [];
for (let x = 0; x < N; x++) {
  for (let y = 0; y < N; y++) {
    const a = Math.min(x, N - 1 - x);
    const b = Math.min(y, N - 1 - y);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (lo > 2) continue;
    const key = `${lo},${hi}`;
    if (!orbitReps.some((r) => r.key === key)) orbitReps.push({ key, square: idx(x, y) });
  }
}

const colorOf = (s) => {
  const [x, y] = coords(s);
  return (x + y) % 2;
};

// constraint: null | "same" | "opposite" | "wb_same" | "wb_opposite"
function findCheckmate(attackerTypes, defenderTypes, constraint = null) {
  const board = new Int8Array(SQ);
  const attackerSquares = new Array(attackerTypes.length);
  const defenderSquares = new Array(defenderTypes.length);
  let found = null;

  const constraintOk = () => {
    if (!constraint) return true;
    if (constraint === "same" || constraint === "opposite") {
      const wb = attackerSquares.slice(0, attackerTypes.length).find((_, i) => attackerTypes[i] === 3);
      const bb = defenderSquares.slice(0, defenderTypes.length).find((_, i) => defenderTypes[i] === 3);
      const same = colorOf(wb) === colorOf(bb);
      return constraint === "same" ? same : !same;
    }
    if (constraint === "wb_same" || constraint === "wb_opposite") {
      const bishops = attackerSquares.slice(0, attackerTypes.length).filter((_, i) => attackerTypes[i] === 3);
      const same = colorOf(bishops[0]) === colorOf(bishops[1]);
      return constraint === "wb_same" ? same : !same;
    }
    throw new Error(`restricción desconocida: ${constraint}`);
  };

  for (const rep of orbitReps) {
    const blackKing = rep.square;
    board[blackKing] = -1;

    const enumerateAttackers = (ai) => {
      if (found) return;
      if (ai === attackerTypes.length) {
        if (!constraintOk()) return;
        if (!isAttacked(board, blackKing, true)) return;
        if (isLegalCheckmate(board)) {
          found = {
            position: toPositionString(board),
            attackers: attackerSquares.slice(0, attackerTypes.length).map((s, i) => [attackerTypes[i], s]),
            defenders: defenderSquares.slice(0, defenderTypes.length).map((s, i) => [defenderTypes[i], s]),
          };
        }
        return;
      }
      for (let s = 0; s < SQ; s++) {
        if (board[s] !== 0) continue;
        if (ai > 1 && attackerTypes[ai] === attackerTypes[ai - 1] && s < attackerSquares[ai - 1]) continue;
        board[s] = attackerTypes[ai];
        attackerSquares[ai] = s;
        enumerateAttackers(ai + 1);
        board[s] = 0;
        if (found) return;
      }
    };

    const enumerateDefenders = (di) => {
      if (found) return;
      if (di === defenderTypes.length) {
        enumerateAttackers(0);
        return;
      }
      for (let s = 0; s < SQ; s++) {
        if (board[s] !== 0) continue;
        if (di > 0 && defenderTypes[di] === defenderTypes[di - 1] && s < defenderSquares[di - 1]) continue;
        board[s] = -defenderTypes[di];
        defenderSquares[di] = s;
        enumerateDefenders(di + 1);
        board[s] = 0;
        if (found) return;
      }
    };

    enumerateDefenders(0);
    board[blackKing] = 0;
    if (found) break;
  }
  return found;
}

const SYMBOLS = { 1: "K", 2: "N", 3: "B", 4: "R", 5: "Q" };

function toPositionString(board) {
  const rows = [];
  for (let y = N - 1; y >= 0; y--) {
    let row = "";
    let empty = 0;
    for (let x = 0; x < N; x++) {
      const p = board[idx(x, y)];
      if (p === 0) {
        empty++;
      } else {
        if (empty) row += empty;
        empty = 0;
        const symbol = SYMBOLS[typeOf(p)];
        row += isWhite(p) ? symbol : symbol.toLowerCase();
      }
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return rows.join("/");
}

function name(attackerTypes, defenderTypes) {
  const attacker = attackerTypes
    .slice(1)
    .map((t) => SYMBOLS[t])
    .join("+");
  const defender = defenderTypes.map((t) => SYMBOLS[t]).join("+");
  const attackerSuffix = attacker ? `+${attacker}` : "";
  const defenderSuffix = defender ? `+${defender}` : "";
  return `K${attackerSuffix} vs K${defenderSuffix}`;
}

const impossible = [
  { label: "K vs K", att: [1], def: [] },
  { label: "K+B vs K", att: [1, 3], def: [] },
  { label: "K+N vs K", att: [1, 2], def: [] },
  { label: "K+B vs K+B (alfiles del mismo color)", att: [1, 3], def: [3], constraint: "same" },
  { label: "K+B+B vs K (alfiles del mismo color)", att: [1, 3, 3], def: [], constraint: "wb_same" },
];

const possible = [
  { label: "K+R vs K", att: [1, 4], def: [] },
  { label: "K+Q vs K", att: [1, 5], def: [] },
  { label: "K+B+N vs K", att: [1, 2, 3], def: [] },
  { label: "K+N+N vs K", att: [1, 2, 2], def: [] },
  { label: "K+B+B vs K (alfiles de distinto color)", att: [1, 3, 3], def: [], constraint: "wb_opposite" },
  { label: "K+B vs K+B (alfiles de distinto color)", att: [1, 3], def: [3], constraint: "opposite" },
  { label: "K+N vs K+N", att: [1, 2], def: [2] },
  { label: "K+N vs K+B", att: [1, 2], def: [3] },
  { label: "K+B vs K+N", att: [1, 3], def: [2] },
];

let failures = 0;
console.log(
  "Estudio 6x6: existencia de posiciones legales de jaque mate por combinación material (sin peones)",
);
console.log("Definición de ataque: FIDE 3.1.3 (pieza clavada ataca). Defensor: negras.\n");

for (const c of impossible) {
  const result = findCheckmate(c.att, c.def, c.constraint ?? null);
  const ok = result === null;
  if (!ok) failures++;
  console.log(
    `${ok ? "OK" : "FALLO"}  ${name(c.att, c.def)} [${c.label}]: ${result ? `MATE INESPERADO ${result.position}` : "sin posición de jaque mate"}`,
  );
}

for (const c of possible) {
  const result = findCheckmate(c.att, c.def, c.constraint ?? null);
  const ok = result !== null;
  if (!ok) failures++;
  console.log(
    `${ok ? "OK" : "FALLO"}  ${name(c.att, c.def)} [${c.label}]: ${result ? `${result.position} b` : "sin posición de jaque mate"}`,
  );
}

if (failures > 0) {
  console.error(`\n${failures} comprobación(es) no coinciden con el resultado esperado.`);
  process.exit(1);
}
console.log("\nTodas las comprobaciones coinciden con docs/dead-position-study.md.");
