import { Chess } from './vendor/chess.esm.js';

// ---------------------------------------------------------------------------
// État du jeu
// ---------------------------------------------------------------------------

const game = new Chess();
let selected = null;
let legalTargets = [];

// ---------------------------------------------------------------------------
// Références DOM
// ---------------------------------------------------------------------------

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const moveListEl = document.getElementById('moveList');
const newGameBtn = document.getElementById('newGameBtn');
const recordBtn = document.getElementById('recordBtn');
const endBtn = document.getElementById('endBtn');
const recIndicator = document.getElementById('recIndicator');
const recTimer = document.getElementById('recTimer');
const downloadSection = document.getElementById('downloadSection');
const videoLink = document.getElementById('videoLink');
const pgnLink = document.getElementById('pgnLink');
const warningEl = document.getElementById('warning');

// ---------------------------------------------------------------------------
// Rendu du plateau (canvas)
// ---------------------------------------------------------------------------

const SIZE = canvas.width;
const SQ = SIZE / 8;
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const COLORS = {
  light: '#ede0c8',
  dark: '#6b4f35',
  selected: '#3f5d4ea0',
  target: '#3f5d4e55',
  whitePiece: '#faf6ee',
  whiteOutline: '#2b2620',
  blackPiece: '#2b2620',
};

const GLYPH = {
  wk: '\u2654', wq: '\u2655', wr: '\u2656', wb: '\u2657', wn: '\u2658', wp: '\u2659',
  bk: '\u265A', bq: '\u265B', br: '\u265C', bb: '\u265D', bn: '\u265E', bp: '\u265F',
};

function squareFromCoords(row, col) {
  return FILES[col] + (8 - row);
}

function drawBoard() {
  ctx.clearRect(0, 0, SIZE, SIZE);

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const isLight = (row + col) % 2 === 0;
      ctx.fillStyle = isLight ? COLORS.light : COLORS.dark;
      ctx.fillRect(col * SQ, row * SQ, SQ, SQ);
    }
  }

  // Case sélectionnée et coups légaux
  if (selected) {
    const [selRow, selCol] = coordsFromSquare(selected);
    ctx.fillStyle = COLORS.selected;
    ctx.fillRect(selCol * SQ, selRow * SQ, SQ, SQ);

    ctx.fillStyle = COLORS.target;
    for (const target of legalTargets) {
      const [r, c] = coordsFromSquare(target);
      ctx.beginPath();
      ctx.arc(c * SQ + SQ / 2, r * SQ + SQ / 2, SQ * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Coordonnées (a-h en bas, 1-8 à gauche), dans la couleur opposée à la case
  ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (let col = 0; col < 8; col++) {
    const isLight = (7 + col) % 2 === 0;
    ctx.fillStyle = isLight ? COLORS.dark : COLORS.light;
    ctx.fillText(FILES[col], col * SQ + 3, SIZE - 3);
  }
  for (let row = 0; row < 8; row++) {
    const isLight = (row + 0) % 2 === 0;
    ctx.fillStyle = isLight ? COLORS.dark : COLORS.light;
    ctx.fillText(String(8 - row), row * SQ + 3, row * SQ + 12);
  }

  // Pièces
  const boardState = game.board();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = boardState[row][col];
      if (!piece) continue;
      ctx.font = `${Math.floor(SQ * 0.72)}px serif`;
      ctx.fillStyle = piece.color === 'w' ? COLORS.whitePiece : COLORS.blackPiece;
      ctx.fillText(GLYPH[piece.color + piece.type], col * SQ + SQ / 2, row * SQ + SQ / 2 + 2);
      if (piece.color === 'w') {
        ctx.strokeStyle = COLORS.whiteOutline;
        ctx.lineWidth = 1;
        ctx.strokeText(GLYPH[piece.color + piece.type], col * SQ + SQ / 2, row * SQ + SQ / 2 + 2);
      }
    }
  }
}

function coordsFromSquare(square) {
  const col = FILES.indexOf(square[0]);
  const row = 8 - parseInt(square[1], 10);
  return [row, col];
}

// ---------------------------------------------------------------------------
// Interaction (clic pour jouer)
// ---------------------------------------------------------------------------

canvas.addEventListener('click', (event) => {
  if (game.isGameOver()) return;

  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);
  const col = Math.floor(x / SQ);
  const row = Math.floor(y / SQ);
  const square = squareFromCoords(row, col);

  handleSquareClick(square);
});

function handleSquareClick(square) {
  if (selected) {
    if (legalTargets.includes(square)) {
      try {
        const move = game.move({ from: selected, to: square, promotion: 'q' });
        if (move) {
          selected = null;
          legalTargets = [];
          afterMove();
          return;
        }
      } catch (err) {
        // Coup refusé par chess.js : on retombe sur la logique de (re)sélection ci-dessous.
      }
    }
    const reselected = selectIfOwnPiece(square);
    if (!reselected) {
      selected = null;
      legalTargets = [];
    }
    drawBoard();
    return;
  }

  selectIfOwnPiece(square);
  drawBoard();
}

function selectIfOwnPiece(square) {
  const piece = game.get(square);
  if (piece && piece.color === game.turn()) {
    selected = square;
    legalTargets = game.moves({ square, verbose: true }).map((m) => m.to);
    return true;
  }
  return false;
}

function afterMove() {
  drawBoard();
  updateMoveList();
  updateStatus();
}

// ---------------------------------------------------------------------------
// Statut et liste des coups
// ---------------------------------------------------------------------------

function updateStatus() {
  if (game.isCheckmate()) {
    const winner = game.turn() === 'w' ? 'les noirs' : 'les blancs';
    statusEl.textContent = `Échec et mat — ${winner} gagnent`;
  } else if (game.isStalemate()) {
    statusEl.textContent = 'Pat — partie nulle';
  } else if (game.isDraw()) {
    statusEl.textContent = 'Partie nulle';
  } else {
    const side = game.turn() === 'w' ? 'blancs' : 'noirs';
    statusEl.textContent = game.isCheck() ? `Trait aux ${side} · échec` : `Trait aux ${side}`;
  }
}

function updateMoveList() {
  const history = game.history();
  let rows = '';
  for (let i = 0; i < history.length; i += 2) {
    const num = i / 2 + 1;
    rows += `<tr><td class="num">${num}</td><td>${history[i] || ''}</td><td>${history[i + 1] || ''}</td></tr>`;
  }
  moveListEl.innerHTML = rows;
  moveListEl.parentElement.scrollTop = moveListEl.parentElement.scrollHeight;
}

// ---------------------------------------------------------------------------
// Nouvelle partie
// ---------------------------------------------------------------------------

newGameBtn.addEventListener('click', () => {
  if (recording) stopRecording();
  game.reset();
  selected = null;
  legalTargets = [];
  downloadSection.hidden = true;
  drawBoard();
  updateMoveList();
  updateStatus();
});

// ---------------------------------------------------------------------------
// Enregistrement : flux vidéo du canvas + flux audio du micro, assemblés
// via MediaRecorder. Aucune webcam n'est jamais demandée ni capturée.
// ---------------------------------------------------------------------------

let mediaRecorder = null;
let recordedChunks = [];
let recording = false;
let combinedStream = null;
let recordingStartedAt = null;
let timerInterval = null;

if (!window.MediaRecorder || !canvas.captureStream) {
  warningEl.hidden = false;
  recordBtn.disabled = true;
}

recordBtn.addEventListener('click', async () => {
  try {
    const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const canvasStream = canvas.captureStream(30);
    combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...audioStream.getAudioTracks(),
    ]);

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm';

    mediaRecorder = new MediaRecorder(combinedStream, { mimeType });
    recordedChunks = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.start();
    recording = true;
    recordingStartedAt = Date.now();

    recordBtn.disabled = true;
    endBtn.disabled = false;
    recIndicator.hidden = false;
    downloadSection.hidden = true;

    timerInterval = setInterval(updateTimer, 1000);
  } catch (err) {
    alert("Impossible d'accéder au micro : " + err.message);
  }
});

endBtn.addEventListener('click', () => {
  stopRecording();
});

function updateTimer() {
  const elapsed = Math.floor((Date.now() - recordingStartedAt) / 1000);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');
  recTimer.textContent = `${mm}:${ss}`;
}

function stopRecording() {
  if (!recording || !mediaRecorder) return;

  mediaRecorder.onstop = () => {
    const videoBlob = new Blob(recordedChunks, { type: 'video/webm' });
    const videoUrl = URL.createObjectURL(videoBlob);
    videoLink.href = videoUrl;
    videoLink.download = 'partie.webm';

    const pgnBlob = new Blob([game.pgn()], { type: 'application/x-chess-pgn' });
    const pgnUrl = URL.createObjectURL(pgnBlob);
    pgnLink.href = pgnUrl;
    pgnLink.download = 'partie.pgn';

    downloadSection.hidden = false;

    combinedStream.getTracks().forEach((track) => track.stop());
  };

  mediaRecorder.stop();
  recording = false;
  clearInterval(timerInterval);
  recIndicator.hidden = true;
  recordBtn.disabled = false;
  endBtn.disabled = true;
}

// ---------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------

drawBoard();
updateStatus();
