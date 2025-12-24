// Game Configuration
const CONFIG = {
    gridSize: 20,
    tileSize: 20,
    speeds: {
        easy: 150,
        medium: 100,
        hard: 70,
        extreme: 40
    }
};

// Game State
let gameState = {
    snake: [],
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    food: { x: 0, y: 0 },
    score: 0,
    highScore: 0,
    isRunning: false,
    isPaused: false,
    gameLoop: null,
    difficulty: 'medium'
};

// DOM Elements
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const gameOverlay = document.getElementById('game-overlay');
const gameOverOverlay = document.getElementById('game-over-overlay');
const currentScoreEl = document.getElementById('current-score');
const highScoreEl = document.getElementById('high-score');
const finalScoreEl = document.getElementById('final-score');
const difficultySelect = document.getElementById('difficulty');

// Initialize Canvas
canvas.width = CONFIG.gridSize * CONFIG.tileSize;
canvas.height = CONFIG.gridSize * CONFIG.tileSize;

// Load High Score from localStorage
function loadHighScore() {
    const saved = localStorage.getItem('snakeHighScore');
    gameState.highScore = saved ? parseInt(saved) : 0;
    highScoreEl.textContent = gameState.highScore;
}

// Save High Score to localStorage
function saveHighScore() {
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        localStorage.setItem('snakeHighScore', gameState.highScore);
        highScoreEl.textContent = gameState.highScore;
    }
}

// Initialize Game
function initGame() {
    gameState.snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    gameState.direction = { x: 1, y: 0 };
    gameState.nextDirection = { x: 1, y: 0 };
    gameState.score = 0;
    gameState.isPaused = false;
    currentScoreEl.textContent = '0';
    spawnFood();
}

// Spawn Food
function spawnFood() {
    let newFood;
    do {
        newFood = {
            x: Math.floor(Math.random() * CONFIG.gridSize),
            y: Math.floor(Math.random() * CONFIG.gridSize)
        };
    } while (gameState.snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));

    gameState.food = newFood;
}

// Start Game
function startGame() {
    gameState.difficulty = difficultySelect.value;
    initGame();
    gameState.isRunning = true;
    gameOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');

    if (gameState.gameLoop) {
        clearInterval(gameState.gameLoop);
    }

    gameState.gameLoop = setInterval(gameUpdate, CONFIG.speeds[gameState.difficulty]);
}

// Game Update Loop
function gameUpdate() {
    if (!gameState.isRunning || gameState.isPaused) return;

    // Update direction
    gameState.direction = { ...gameState.nextDirection };

    // Calculate new head position
    const head = { ...gameState.snake[0] };
    head.x += gameState.direction.x;
    head.y += gameState.direction.y;

    // Wrap around walls instead of game over
    if (head.x < 0) head.x = CONFIG.gridSize - 1;
    if (head.x >= CONFIG.gridSize) head.x = 0;
    if (head.y < 0) head.y = CONFIG.gridSize - 1;
    if (head.y >= CONFIG.gridSize) head.y = 0;

    // Check self collision
    if (gameState.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        gameOver();
        return;
    }

    // Add new head
    gameState.snake.unshift(head);

    // Check food collision
    if (head.x === gameState.food.x && head.y === gameState.food.y) {
        gameState.score += 10;
        currentScoreEl.textContent = gameState.score;
        spawnFood();

        // Add visual feedback
        currentScoreEl.style.transform = 'scale(1.2)';
        setTimeout(() => {
            currentScoreEl.style.transform = 'scale(1)';
        }, 200);
    } else {
        // Remove tail if no food eaten
        gameState.snake.pop();
    }

    draw();
}

// Draw Game
function draw() {
    // Clear canvas
    ctx.fillStyle = '#050816';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid (subtle)
    ctx.strokeStyle = 'rgba(0, 255, 136, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= CONFIG.gridSize; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CONFIG.tileSize, 0);
        ctx.lineTo(i * CONFIG.tileSize, canvas.height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i * CONFIG.tileSize);
        ctx.lineTo(canvas.width, i * CONFIG.tileSize);
        ctx.stroke();
    }

    // Draw food with glow effect
    const foodX = gameState.food.x * CONFIG.tileSize;
    const foodY = gameState.food.y * CONFIG.tileSize;

    // Glow
    const gradient = ctx.createRadialGradient(
        foodX + CONFIG.tileSize / 2,
        foodY + CONFIG.tileSize / 2,
        0,
        foodX + CONFIG.tileSize / 2,
        foodY + CONFIG.tileSize / 2,
        CONFIG.tileSize
    );
    gradient.addColorStop(0, 'rgba(255, 0, 102, 0.8)');
    gradient.addColorStop(1, 'rgba(255, 0, 102, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(foodX - 5, foodY - 5, CONFIG.tileSize + 10, CONFIG.tileSize + 10);

    // Food
    ctx.fillStyle = '#ff0066';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ff0066';
    ctx.beginPath();
    ctx.arc(
        foodX + CONFIG.tileSize / 2,
        foodY + CONFIG.tileSize / 2,
        CONFIG.tileSize / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw snake
    gameState.snake.forEach((segment, index) => {
        const x = segment.x * CONFIG.tileSize;
        const y = segment.y * CONFIG.tileSize;

        // Snake gradient
        const snakeGradient = ctx.createLinearGradient(x, y, x + CONFIG.tileSize, y + CONFIG.tileSize);
        if (index === 0) {
            // Head - brighter
            snakeGradient.addColorStop(0, '#00ff88');
            snakeGradient.addColorStop(1, '#00ccff');
        } else {
            // Body - gradient fade
            const opacity = 1 - (index / gameState.snake.length) * 0.3;
            snakeGradient.addColorStop(0, `rgba(0, 255, 136, ${opacity})`);
            snakeGradient.addColorStop(1, `rgba(0, 204, 255, ${opacity})`);
        }

        ctx.fillStyle = snakeGradient;
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00ff88';

        // Rounded rectangle for snake segments
        const radius = 4;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, CONFIG.tileSize - 2, CONFIG.tileSize - 2, radius);
        ctx.fill();

        // Head eyes
        if (index === 0) {
            ctx.fillStyle = '#0a0e27';
            ctx.shadowBlur = 0;
            const eyeSize = 3;
            const eyeOffset = 6;

            if (gameState.direction.x === 1) { // Right
                ctx.fillRect(x + CONFIG.tileSize - eyeOffset, y + 5, eyeSize, eyeSize);
                ctx.fillRect(x + CONFIG.tileSize - eyeOffset, y + CONFIG.tileSize - 8, eyeSize, eyeSize);
            } else if (gameState.direction.x === -1) { // Left
                ctx.fillRect(x + eyeOffset - eyeSize, y + 5, eyeSize, eyeSize);
                ctx.fillRect(x + eyeOffset - eyeSize, y + CONFIG.tileSize - 8, eyeSize, eyeSize);
            } else if (gameState.direction.y === -1) { // Up
                ctx.fillRect(x + 5, y + eyeOffset - eyeSize, eyeSize, eyeSize);
                ctx.fillRect(x + CONFIG.tileSize - 8, y + eyeOffset - eyeSize, eyeSize, eyeSize);
            } else { // Down
                ctx.fillRect(x + 5, y + CONFIG.tileSize - eyeOffset, eyeSize, eyeSize);
                ctx.fillRect(x + CONFIG.tileSize - 8, y + CONFIG.tileSize - eyeOffset, eyeSize, eyeSize);
            }
        }
    });

    ctx.shadowBlur = 0;
}

// Game Over
function gameOver() {
    gameState.isRunning = false;
    clearInterval(gameState.gameLoop);
    saveHighScore();
    finalScoreEl.textContent = gameState.score;
    gameOverOverlay.classList.remove('hidden');
}

// Toggle Pause
function togglePause() {
    if (!gameState.isRunning) return;
    gameState.isPaused = !gameState.isPaused;
}

// Keyboard Controls
document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();

    // Spacebar to start game or pause
    if (key === ' ') {
        e.preventDefault();
        if (!gameState.isRunning) {
            startGame();
        } else {
            togglePause();
        }
        return;
    }

    if (!gameState.isRunning) return;
    if (gameState.isPaused) return;

    // Direction controls
    const directionMap = {
        'arrowup': { x: 0, y: -1 },
        'w': { x: 0, y: -1 },
        'arrowdown': { x: 0, y: 1 },
        's': { x: 0, y: 1 },
        'arrowleft': { x: -1, y: 0 },
        'a': { x: -1, y: 0 },
        'arrowright': { x: 1, y: 0 },
        'd': { x: 1, y: 0 }
    };

    const newDirection = directionMap[key];

    if (newDirection) {
        e.preventDefault();
        // Prevent 180-degree turns
        if (newDirection.x !== -gameState.direction.x || newDirection.y !== -gameState.direction.y) {
            gameState.nextDirection = newDirection;
        }
    }
});

// Event Listeners
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

difficultySelect.addEventListener('change', () => {
    if (gameState.isRunning) {
        gameState.difficulty = difficultySelect.value;
        clearInterval(gameState.gameLoop);
        gameState.gameLoop = setInterval(gameUpdate, CONFIG.speeds[gameState.difficulty]);
    }
});

// Initialize
loadHighScore();
draw();
