const gameContainer = document.getElementById('knight-game');
const startBtn = document.getElementById('startBtn');
const hintBtn = document.getElementById('hintBtn');
const undoBtn = document.getElementById('undoBtn');
const boardSizeSelect = document.getElementById('boardSize');
const timerDisplay = document.getElementById('timer');
const giveUpBtn = document.getElementById('giveUpBtn');
const showSolutionBtn = document.getElementById('showSolutionBtn');
const knightMoves = [
    [2, 1], [1, 2], [-1, 2], [-2, 1],
    [-2, -1], [-1, -2], [1, -2], [2, -1]
  ];

let boardSize = 8;
let board = [];
let knightPos = null;
let moveHistory = [];
let hintCount = 3;
let timer = null;
let startTime = null;

undoBtn.addEventListener('click', undoMove);
hintBtn.addEventListener('click', useHint);
giveUpBtn.addEventListener('click', giveUp);
showSolutionBtn.addEventListener('click', showSolution);
boardSizeSelect.addEventListener('change', startGame);

function startGame() {
  boardSize = parseInt(boardSizeSelect.value);
  gameContainer.innerHTML = '';
  board = [];
  moveHistory = [];
  knightPos = null;
  hintCount = 3;
  hintBtn.textContent = 'Hint (3 left)';
  resetTimer();

  gameContainer.style.gridTemplateColumns = `repeat(${boardSize}, 60px)`;

  for (let r = 0; r < boardSize; r++) {
    board[r] = [];
    for (let c = 0; c < boardSize; c++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      if ((r + c) % 2 === 0) cell.classList.add('light');
      else cell.classList.add('dark');

      cell.dataset.row = r;
      cell.dataset.col = c;
      cell.addEventListener('click', () => handleCellClick(r, c));
      gameContainer.appendChild(cell);

      board[r][c] = { visited: false, moveNumber: 0 };
    }
  }
}

function handleCellClick(r, c) {
    const isLastMove = moveHistory.length && moveHistory[moveHistory.length - 1].row === r && moveHistory[moveHistory.length - 1].col === c;
  
    // If they click the current tile or the last move = undo
    if (knightPos && knightPos.row === r && knightPos.col === c || isLastMove) {
      undoMove();
      return;
    }
  
    if (!knightPos) {
      placeKnight(r, c);
      startTimer();
      return;
    }
  
    if (!isValidKnightMove(knightPos.row, knightPos.col, r, c)) {
      alert('❌ Invalid knight move!');
      return;
    }
  
    if (board[r][c].visited) {
      alert('⚠️ Already visited!');
      return;
    }
  
    moveKnight(r, c);
}

function placeKnight(r, c) {
  knightPos = { row: r, col: c };
  board[r][c].visited = true;
  board[r][c].moveNumber = 1;
  moveHistory.push(knightPos);
  renderBoard();
}

function moveKnight(r, c) {
    knightPos = { row: r, col: c };
    board[r][c].visited = true;
    board[r][c].moveNumber = moveHistory.length + 1;
    moveHistory.push(knightPos);
    renderBoard();
  
    if (moveHistory.length === boardSize * boardSize) {
      winGame();
    }
  }

function undoMove() {
  if (moveHistory.length <= 1) return;
  const lastMove = moveHistory.pop();
  board[lastMove.row][lastMove.col].visited = false;
  board[lastMove.row][lastMove.col].moveNumber = 0;
  knightPos = moveHistory[moveHistory.length - 1];
  renderBoard();
}

function useHint() {
  if (hintCount <= 0) {
    alert("No hints left!");
    return;
  }

  if (!knightPos) {
    alert("Place the knight first!");
    return;
  }

  // Try generating a valid solution from the first move
  const firstMove = moveHistory[0];
  if (!firstMove) {
    alert("Knight not placed yet!");
    return;
  }

  const solution = generateSolution(firstMove.row, firstMove.col);
  if (!solution) {
    alert("No solution exists for this board.");
    return;
  }

  // Compare move history to solution
  let correctPath = [];
  for (let moveNum = 0; moveNum < moveHistory.length; moveNum++) {
    const move = moveHistory[moveNum];
    if (solution[move.row][move.col] !== moveNum) {
      break; // mismatch found
    }
    correctPath.push(move);
  }

  if (correctPath.length < moveHistory.length) {
    // Backtrack all incorrect moves
    alert("⚠️ You’ve gone off the correct path. Rewinding to last correct step...");
    while (moveHistory.length > correctPath.length) {
      undoMove();
    }
  }

  // Recalculate knight position
  knightPos = correctPath[correctPath.length - 1];

  // Find the next correct move
  const nextMoveNum = correctPath.length;
  let nextMove = null;
  for (let r = 0; r < boardSize; r++) {
    for (let c = 0; c < boardSize; c++) {
      if (solution[r][c] === nextMoveNum) {
        nextMove = { row: r, col: c };
        break;
      }
    }
    if (nextMove) break;
  }

  if (!nextMove) {
    alert("🎉 You're already at the end!");
    return;
  }

  // Use the hint to move
  hintCount--;
  hintBtn.textContent = `Hint (${hintCount} left)`;
  moveKnight(nextMove.row, nextMove.col);
}

function isValidKnightMove(r1, c1, r2, c2) {
  const dr = Math.abs(r1 - r2);
  const dc = Math.abs(c1 - c2);
  return (dr === 2 && dc === 1) || (dr === 1 && dc === 2);
}

function renderBoard(showingSolution = false) {
    const cells = document.querySelectorAll('.cell');
    cells.forEach(cell => {
      const r = parseInt(cell.dataset.row);
      const c = parseInt(cell.dataset.col);
      const { visited, moveNumber } = board[r][c];
  
      cell.classList.remove('visited', 'knight', 'solution');
      cell.textContent = '';
  
      if (visited) {
        if (showingSolution) {
          cell.classList.add('solution');
        } else {
          cell.classList.add('visited');
        }
        cell.textContent = moveNumber;
      }
  
      if (knightPos && knightPos.row === r && knightPos.col === c) {
        cell.classList.add('knight');
        cell.textContent = '♞';
      }
    });
}

function winGame() {
    clearInterval(timer);
    showConfetti();
  
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(elapsed % 60).padStart(2, '0');
    setTimeout(() => {
      if (confirm(`🎉 You completed the Knight’s Tour in ${mins}:${secs}!\nWant to try the next level?`)) {
        // Go up 1 size, or reset
        const nextSize = Math.min(boardSize + 1, 8);
        boardSizeSelect.value = nextSize;
        startGame();
      }
    }, 300);
  }

function startTimer() {
  startTime = Date.now();
  timer = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(elapsed % 60).padStart(2, '0');
    timerDisplay.textContent = `Time: ${mins}:${secs}`;
  }, 1000);
}

function resetTimer() {
  clearInterval(timer);
  timerDisplay.textContent = 'Time: 00:00';
}

function showConfetti() {
    const duration = 3 * 1000;
    const end = Date.now() + duration;
  
    const interval = setInterval(() => {
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 }
      });
  
      if (Date.now() > end) {
        clearInterval(interval);
      }
    }, 250);
}

function giveUp() {
    if (confirm('Are you sure you want to give up?')) {
      clearInterval(timer);
      alert('You gave up. Better luck next time!');
      startGame(); // restart game
    }
}

function showSolution() {
    clearInterval(timer);
  
    let startR = knightPos ? knightPos.row : 0;
    let startC = knightPos ? knightPos.col : 0;
  
    let solution = generateSolution(startR, startC);
  
    // If solution doesn't exist from current position, try all
    if (!solution) {
      outer: for (let r = 0; r < boardSize; r++) {
        for (let c = 0; c < boardSize; c++) {
          let testSolution = generateSolution(r, c);
          if (testSolution) {
            solution = testSolution;
            startR = r;
            startC = c;
            break outer;
          }
        }
      }
    }
  
    if (!solution) {
      alert("❌ No solution found on this board.");
      return;
    }
  
    // Mark all as unvisited
    for (let r = 0; r < boardSize; r++) {
      for (let c = 0; c < boardSize; c++) {
        board[r][c].visited = false;
        board[r][c].moveNumber = 0;
      }
    }
  
    // Apply solution
    for (let r = 0; r < boardSize; r++) {
      for (let c = 0; c < boardSize; c++) {
        board[r][c].visited = true;
        board[r][c].moveNumber = solution[r][c] + 1;
      }
    }
  
    // Set knight position to final move
    for (let r = 0; r < boardSize; r++) {
      for (let c = 0; c < boardSize; c++) {
        if (solution[r][c] === boardSize * boardSize - 1) {
          knightPos = { row: r, col: c };
        }
      }
    }
  
    renderBoard(true); // pass true to indicate solution display
    alert("✅ Showing a valid knight’s tour solution.");
}

  

function generateSolution(startRow, startCol) {
    const sol = Array.from({ length: boardSize }, () =>
      Array(boardSize).fill(-1)
    );
  
    sol[startRow][startCol] = 0;
  
    function countOnwardMoves(r, c, visited) {
      let count = 0;
      for (const [dr, dc] of knightMoves) {
        const nr = r + dr, nc = c + dc;
        if (isInBounds(nr, nc) && !visited[nr][nc]) {
          count++;
        }
      }
      return count;
    }
  
    function solve(r, c, moveNum) {
      if (moveNum === boardSize * boardSize) return true;
  
      let nextMoves = [];
  
      for (const [dr, dc] of knightMoves) {
        const nr = r + dr;
        const nc = c + dc;
  
        if (
          isInBounds(nr, nc) &&
          sol[nr][nc] === -1
        ) {
          const visited = sol.map(row => row.map(v => v !== -1));
          const onward = countOnwardMoves(nr, nc, visited);
          nextMoves.push({ r: nr, c: nc, onward });
        }
      }
  
      // Sort moves by Warnsdorff's Rule (least onward moves first)
      nextMoves.sort((a, b) => a.onward - b.onward);
  
      for (const move of nextMoves) {
        sol[move.r][move.c] = moveNum;
        if (solve(move.r, move.c, moveNum + 1)) return true;
        sol[move.r][move.c] = -1; // backtrack
      }
  
      return false;
    }
  
    if (solve(startRow, startCol, 1)) {
      return sol;
    } else {
      return null; 
    }
  }
  
  function isInBounds(r, c) {
    return r >= 0 && c >= 0 && r < boardSize && c < boardSize;
}
  