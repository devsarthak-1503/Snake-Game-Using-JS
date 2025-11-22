const board = document.querySelector('.board');
const startButtons = document.querySelectorAll(".btn-start");
const restartButtons = document.querySelectorAll(".btn-restart");
const modal = document.querySelector(".modal");
const startGamemodal = document.querySelector(".start-game");
const gameOvermodal = document.querySelector(".game-over");

const highScoreElement = document.querySelector("#high-score");
const scoreElement = document.querySelector("#score");
const timeElement = document.querySelector("#time");

const blockHeight = 50;
const blockWidth = 50;
const tickMs = 300; // game speed

let cols = 0;
let rows = 0;
let blocks = {};
let snake = [{ x: 1, y: 3 }];
let direction = "down";
let nextDirection = "down";
let food = null;

let intervalId = null;
let timerIntervalId = null;
let elapsedSec = 0;
let score = 0;
let highScore = Number(localStorage.getItem("highScore") || 0);
let gameRunning = false;

highScoreElement.innerText = String(highScore);
scoreElement.innerText = "0";
timeElement.innerText = "00:00";

const key = (r, c) => `${r}-${c}`;
const pad2 = (n) => (n < 10 ? "0" + n : String(n));
const fmtTime = (s) => `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;

function setupGrid() {
    const bw = board.clientWidth;
    const bh = board.clientHeight;
    cols = Math.max(4, Math.floor(bw / blockWidth));
    rows = Math.max(4, Math.floor(bh / blockHeight));

    board.style.display = "grid";
    board.style.gridTemplateColumns = `repeat(${cols}, ${blockWidth}px)`;
    board.style.gridTemplateRows = `repeat(${rows}, ${blockHeight}px)`;
    board.style.gap = "2px";

    board.innerHTML = "";
    blocks = {};
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const div = document.createElement("div");
            div.className = "block";
            div.style.width = blockWidth + "px";
            div.style.height = blockHeight + "px";
            board.appendChild(div);
            blocks[key(r, c)] = div;
        }
    }
}

function placeFood() {
    const snakeSet = new Set(snake.map(s => key(s.x, s.y)));
    let fx, fy;
    do {
        fx = Math.floor(Math.random() * rows);
        fy = Math.floor(Math.random() * cols);
    } while (snakeSet.has(key(fx, fy)));
    food = { x: fx, y: fy };
}

function draw() {
    for (const k in blocks) {
        blocks[k].classList.remove("fill");
        blocks[k].classList.remove("food");
    }
    if (food) {
        const fb = blocks[key(food.x, food.y)];
        if (fb) fb.classList.add("food");
    }
    for (const seg of snake) {
        const b = blocks[key(seg.x, seg.y)];
        if (b) b.classList.add("fill");
    }
}

function gameOver() {
    gameRunning = false;
    stopTimers();
    modal.style.display = "flex";
    startGamemodal.style.display = "none";
    gameOvermodal.style.display = "flex";
}

function step() {
    if (!gameRunning) return;

    direction = nextDirection;

    const head = snake[0];
    let nx = head.x;
    let ny = head.y;
    if (direction === "left") ny -= 1;
    else if (direction === "right") ny += 1;
    else if (direction === "up") nx -= 1;
    else if (direction === "down") nx += 1;

    if (nx < 0 || nx >= rows || ny < 0 || ny >= cols) {
        return gameOver();
    }

    const newHead = { x: nx, y: ny };

    for (let i = 0; i < snake.length; i++) {
        if (snake[i].x === newHead.x && snake[i].y === newHead.y) {
            return gameOver();
        }
    }

    // move
    snake.unshift(newHead);

    // eat
    if (food && newHead.x === food.x && newHead.y === food.y) {
        score += 10;
        scoreElement.innerText = String(score);
        if (score > highScore) {
            highScore = score;
            localStorage.setItem("highScore", String(highScore));
            highScoreElement.innerText = String(highScore);
        }
        placeFood();
    } else {
        snake.pop();
    }

    draw();
}

function startTimers() {
    stopTimers();
    intervalId = setInterval(step, tickMs);
    timerIntervalId = setInterval(() => {
        if (gameRunning) {
            elapsedSec += 1;
            timeElement.innerText = fmtTime(elapsedSec);
        }
    }, 1000);
}

function stopTimers() {
    if (intervalId) clearInterval(intervalId);
    if (timerIntervalId) clearInterval(timerIntervalId);
    intervalId = null;
    timerIntervalId = null;
}

function startGame() {
    gameRunning = true;
    score = 0;
    elapsedSec = 0;
    scoreElement.innerText = "0";
    timeElement.innerText = "00:00";
    highScoreElement.innerText = String(highScore);

    direction = "down";
    nextDirection = "down";
    snake = [{ x: 1, y: 3 }];

    placeFood();
    draw();

    startGamemodal.style.display = "none";
    gameOvermodal.style.display = "none";
    modal.style.display = "none";

    startTimers();
}

function restartGame() {
    stopTimers();
    startGame();
}

function setDirection(dir) {
    if (!gameRunning) return;
    const isOpposite =
        (direction === "left" && dir === "right") ||
        (direction === "right" && dir === "left") ||
        (direction === "up" && dir === "down") ||
        (direction === "down" && dir === "up");
    if (isOpposite) return;
    nextDirection = dir;
}

startButtons.forEach(btn => btn.addEventListener("click", startGame));
restartButtons.forEach(btn => btn.addEventListener("click", restartGame));

window.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        if (!gameRunning) restartGame();
    } else if (event.key === "ArrowUp") setDirection("up");
    else if (event.key === "ArrowRight") setDirection("right");
    else if (event.key === "ArrowLeft") setDirection("left");
    else if (event.key === "ArrowDown") setDirection("down");
});

setupGrid();
placeFood();
draw();

window.addEventListener("resize", () => {
    const wasRunning = gameRunning;
    stopTimers();
    setupGrid();
    const inBounds = (seg) => seg.x >= 0 && seg.x < rows && seg.y >= 0 && seg.y < cols;
    if (!snake.every(inBounds)) {
        snake = [{ x: 1, y: 3 }];
        direction = nextDirection = "down";
    }
    if (!food || !inBounds(food)) placeFood();
    draw();
    if (wasRunning) startTimers();
});
