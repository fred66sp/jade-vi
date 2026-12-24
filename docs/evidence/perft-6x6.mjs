// Evidencia independiente de perft 6×6 de Jade VI.
// No importa src/ ni dependencias externas. Implementa desde el reglamento de
// docs/rules-and-variants.md su propio generador legal y la definición de
// ataque FIDE 3.1.3 (una pieza clavada ataca).
// Uso: node docs/evidence/perft-6x6.mjs

const N = 6;
const SQ = N * N;
const PROFUNDIDAD = 4;

const KING_DIRS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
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

const inside = (f, c) => f >= 0 && f < N && c >= 0 && c < N;
const sq = (f, c) => f * N + c;
const rowOf = (s) => Math.floor(s / N);
const colOf = (s) => s % N;

function isWhite(piece) {
  return piece === piece.toUpperCase();
}

function typeOf(piece) {
  return piece.toUpperCase();
}

function pathClear(board, from, to) {
  const f0 = rowOf(from);
  const c0 = colOf(from);
  const f1 = rowOf(to);
  const c1 = colOf(to);
  const df = Math.sign(f1 - f0);
  const dc = Math.sign(c1 - c0);
  let f = f0 + df;
  let c = c0 + dc;
  while (f !== f1 || c !== c1) {
    if (board[sq(f, c)] !== null) return false;
    f += df;
    c += dc;
  }
  return true;
}

function attacksSquare(board, from, to) {
  const piece = board[from];
  if (piece === null) return false;
  const type = typeOf(piece);
  const f0 = rowOf(from);
  const c0 = colOf(from);
  const f1 = rowOf(to);
  const c1 = colOf(to);
  const df = f1 - f0;
  const dc = c1 - c0;
  const af = Math.abs(df);
  const ac = Math.abs(dc);

  if (type === "P") {
    const advance = isWhite(piece) ? 1 : -1;
    return df === advance && ac === 1;
  }
  if (type === "N") return (af === 2 && ac === 1) || (af === 1 && ac === 2);
  if (type === "K") return af <= 1 && ac <= 1 && (af !== 0 || ac !== 0);
  if (type === "B") return af > 0 && af === ac && pathClear(board, from, to);
  if (type === "R") return ((af === 0 && ac > 0) || (ac === 0 && af > 0)) && pathClear(board, from, to);
  if (type === "Q") {
    const diagonal = af > 0 && af === ac;
    const straight = (af === 0 && ac > 0) || (ac === 0 && af > 0);
    return (diagonal || straight) && pathClear(board, from, to);
  }
  return false;
}

function isAttacked(board, square, byWhite) {
  for (let from = 0; from < SQ; from += 1) {
    const piece = board[from];
    if (piece === null || from === square) continue;
    if (isWhite(piece) !== byWhite) continue;
    if (attacksSquare(board, from, square)) return true;
  }
  return false;
}

function findKing(board, white) {
  const king = white ? "K" : "k";
  for (let square = 0; square < SQ; square += 1) {
    if (board[square] === king) return square;
  }
  return -1;
}

function pseudoMoves(board, white, promociones) {
  const moves = [];
  for (let from = 0; from < SQ; from += 1) {
    const piece = board[from];
    if (piece === null || isWhite(piece) !== white) continue;
    const type = typeOf(piece);
    const f = rowOf(from);
    const c = colOf(from);

    const addTarget = (nf, nc) => {
      if (!inside(nf, nc)) return;
      const to = sq(nf, nc);
      const target = board[to];
      if (target !== null) {
        if (isWhite(target) === white || typeOf(target) === "K") return;
      }
      moves.push({ from, to, promocion: null });
    };

    const addPromotions = (to) => {
      for (const promocion of promociones) {
        moves.push({ from, to, promocion });
      }
    };

    if (type === "P") {
      const advance = white ? 1 : -1;
      const nf = f + advance;
      if (!inside(nf, c)) continue;
      const last = white ? nf === 5 : nf === 0;
      const forward = sq(nf, c);
      if (board[forward] === null) {
        if (last) addPromotions(forward);
        else moves.push({ from, to: forward, promocion: null });
      }
      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (!inside(nf, nc)) continue;
        const to = sq(nf, nc);
        const target = board[to];
        if (target !== null && isWhite(target) !== white && typeOf(target) !== "K") {
          if (last) addPromotions(to);
          else moves.push({ from, to, promocion: null });
        }
      }
      continue;
    }

    if (type === "N") {
      for (const [df, dc] of KNIGHT_DIRS) addTarget(f + df, c + dc);
      continue;
    }
    if (type === "K") {
      for (const [df, dc] of KING_DIRS) addTarget(f + df, c + dc);
      continue;
    }

    const dirs = [];
    if (type === "B" || type === "Q") dirs.push(...BISHOP_DIRS);
    if (type === "R" || type === "Q") dirs.push(...ROOK_DIRS);
    for (const [df, dc] of dirs) {
      let nf = f + df;
      let nc = c + dc;
      while (inside(nf, nc)) {
        const to = sq(nf, nc);
        const target = board[to];
        if (target === null) {
          moves.push({ from, to, promocion: null });
        } else {
          if (isWhite(target) !== white && typeOf(target) !== "K") {
            moves.push({ from, to, promocion: null });
          }
          break;
        }
        nf += df;
        nc += dc;
      }
    }
  }
  return moves;
}

function makeMove(board, move) {
  const next = board.slice();
  const piece = next[move.from];
  next[move.from] = null;
  if (move.promocion !== null) {
    next[move.to] = isWhite(piece) ? move.promocion : move.promocion.toLowerCase();
  } else {
    next[move.to] = piece;
  }
  return next;
}

function legalMoves(board, white, promociones) {
  const legal = [];
  for (const move of pseudoMoves(board, white, promociones)) {
    const next = makeMove(board, move);
    const king = findKing(next, white);
    if (king >= 0 && !isAttacked(next, king, !white)) legal.push(move);
  }
  return legal;
}

function perft(board, white, promociones, depth) {
  if (depth === 0) return 1;
  const moves = legalMoves(board, white, promociones);
  if (depth === 1) return moves.length;
  let total = 0;
  for (const move of moves) {
    total += perft(makeMove(board, move), !white, promociones, depth - 1);
  }
  return total;
}

function initialBoard(filaPrincipal) {
  const board = new Array(SQ).fill(null);
  for (let c = 0; c < N; c += 1) {
    const type = filaPrincipal[c];
    board[sq(0, c)] = type;
    board[sq(1, c)] = "P";
    board[sq(4, c)] = "p";
    board[sq(5, c)] = type.toLowerCase();
  }
  return board;
}

const variantes = [
  { id: "imperial", filaPrincipal: "RNBQKR", promociones: ["Q", "R", "B", "N"] },
  { id: "caballeria", filaPrincipal: "RNBQKN", promociones: ["Q", "R", "B", "N"] },
  { id: "los-alamos", filaPrincipal: "RNQKNR", promociones: ["Q", "R", "N"] },
];

console.log(`Perft 6x6 independiente (profundidad ${PROFUNDIDAD}; ataque FIDE 3.1.3)`);
for (const variante of variantes) {
  const board = initialBoard(variante.filaPrincipal);
  const counts = [];
  for (let depth = 1; depth <= PROFUNDIDAD; depth += 1) {
    counts.push(perft(board, true, variante.promociones, depth));
  }
  console.log(`${variante.id}: ${counts.map((count, i) => `d${i + 1}=${count}`).join(" ")}`);
}
