// --- Global Game State ---
    let currentMode = '';
    let score = 0;
    let timeLeft = 60;
    let timerInterval;
    let currentAnswer = 0;
    let isGameActive = false;

    // DOM Elements (will be initialized after DOM is ready)
    let menu, gameArea, scoreDisplay, timerDisplay, gameOverScreen;
    let questionContainer, problemText, optionsArea, inputArea, answerInput;
    let angleContainer, angleCanvas, angleCtx, angleSlider, angleValueDisplay;
    let memoryContainer, memoryGrid;

    // Initialize DOM Elements
    function initDOMElements() {
        menu = document.getElementById('game-menu');
        gameArea = document.getElementById('active-game-area');
        scoreDisplay = document.getElementById('score-display');
        timerDisplay = document.getElementById('timer-display');
        gameOverScreen = document.getElementById('game-over-screen');
        
        // Standard Math Elements
        questionContainer = document.getElementById('question-container');
        problemText = document.getElementById('problem-text');
        optionsArea = document.getElementById('options-area');
        inputArea = document.getElementById('input-area');
        answerInput = document.getElementById('answer-input');

        // Angle Game Elements
        angleContainer = document.getElementById('angle-container');
        angleCanvas = document.getElementById('angle-canvas');
        if (angleCanvas) {
            angleCtx = angleCanvas.getContext('2d');
        }
        angleSlider = document.getElementById('angle-slider');
        angleValueDisplay = document.getElementById('angle-value');

        // Memory Game Elements
        // Memory Game Elements
        memoryContainer = document.getElementById('memory-container');
        memoryGrid = document.getElementById('memory-grid');

        // Racing Game Elements
        racingContainer = document.getElementById('racing-container');
        racingCanvas = document.getElementById('racing-canvas');
        if (racingCanvas) {
            racingCtx = racingCanvas.getContext('2d');
        }
        racingProblem = document.getElementById('racing-problem');
        racingOptions = document.getElementById('racing-options');
        
        // Hide game area on initial load
        if (gameArea) {
            gameArea.style.display = 'none';
        }

        // Update racing scoreboard with saved high scores
        updateRacingScoreboard();

        // Attach event listeners
        if (answerInput) {
            answerInput.addEventListener("keypress", (e) => { if (e.key === "Enter") checkInputAnswer(); });
        }
    }

    // Angle Game Variables
    let targetAngle = 0;
    let targetX = 0, targetY = 0; // Store target coordinates
    let currentAimAngle = 45.0;
    let initialSpeed = 200; // For hard mode
    const gravity = 150; // pixels/s^2

    // Memory Game Elements
    let flippedCards = [];
    let matchedPairs = 0;
    let canFlip = true;

    // Racing Game Variables
    let racingContainer, racingCanvas, racingCtx, racingProblem, racingOptions;
    let carX = 50;
    let carY = 200;
    let carSpeed = 0;
    let maxSpeed = 400;
    let fuel = 100;
    let maxFuel = 100;
    let racingAnimationId = null;
    let obstacles = [];
    let obstacleSpeed = 5;
    let racingScore = 0;
    let racingTrack = 1;
    let problemStartTime = 0;
    let timeLimit = 5000; // 5 seconds to solve problem
    let highScores = JSON.parse(localStorage.getItem('racingHighScores')) || [0, 0, 0];
    let currentProblemAnswered = false;
    let roadOffset = 0; // For animated road movement

    // --- Navigation & Core Functions ---

    function showMenu() {
        clearInterval(timerInterval);
        if (gameArea) gameArea.style.display = 'none';
        if (menu) menu.style.display = 'grid';
        const gameHero = document.querySelector('.game-hero');
        if (gameHero) gameHero.style.display = 'block';
    }

    function startGame(mode) {
        currentMode = mode;
        if (menu) menu.style.display = 'none';
        const gameHero = document.querySelector('.game-hero');
        if (gameHero) gameHero.style.display = 'none';
        if (gameArea) gameArea.style.display = 'block';
        
        resetGameVars();
        hideAllContainers();

        // Setup based on mode
        if (mode === 'speed' || mode === 'gcse') {
            if (questionContainer) questionContainer.classList.remove('hidden');
            if (timerDisplay) timerDisplay.classList.remove('hidden');
            if (inputArea) inputArea.classList.add('hidden');
            if (optionsArea) optionsArea.classList.remove('hidden');
            startTimer(60);
            nextProblem();
        } 
        else if (mode === 'summit') {
            if (questionContainer) questionContainer.classList.remove('hidden');
            if (timerDisplay) timerDisplay.classList.add('hidden');
            if (optionsArea) optionsArea.classList.add('hidden');
            if (inputArea) inputArea.classList.remove('hidden');
            nextProblem();
        }
        else if (mode === 'angle' || mode === 'angle-hard') {
            if (angleContainer) angleContainer.classList.remove('hidden');
            if (timerDisplay) timerDisplay.classList.remove('hidden');
            if (mode === 'angle-hard') {
                startTimer(300);
            } else {
                startTimer(60);
            }
            initAngleGame();

            const newSpeedButton = document.getElementById('new-speed-button');
            const speedDisplayContainer = document.getElementById('speed-display-container');
            if (mode === 'angle-hard') {
                if (newSpeedButton) newSpeedButton.classList.remove('hidden');
                if (speedDisplayContainer) speedDisplayContainer.classList.remove('hidden');
            } else {
                if (newSpeedButton) newSpeedButton.classList.add('hidden');
                if (speedDisplayContainer) speedDisplayContainer.classList.add('hidden');
            }
        }
        else if (mode === 'memory') {
            if (memoryContainer) memoryContainer.classList.remove('hidden');
            if (timerDisplay) timerDisplay.classList.remove('hidden');
            startTimer(90); // More time for memory
            initMemoryGame();
        }
        else if (mode === 'racing') {
            if (racingContainer) racingContainer.classList.remove('hidden');
            if (timerDisplay) timerDisplay.classList.remove('hidden');
            startTimer(120); // 2 minutes for racing
            initRacingGame();
        }
    }

    function resetGameVars() {
        score = 0;
        if (scoreDisplay) scoreDisplay.innerText = `Score: ${score}`;
        if (gameOverScreen) gameOverScreen.classList.add('hidden');
        isGameActive = true;
    }

    function hideAllContainers() {
        if (questionContainer) questionContainer.classList.add('hidden');
        if (angleContainer) angleContainer.classList.add('hidden');
        if (memoryContainer) memoryContainer.classList.add('hidden');
        if (racingContainer) racingContainer.classList.add('hidden');
    }

    function resetGame() {
        startGame(currentMode);
    }

    function startTimer(seconds) {
        timeLeft = seconds;
        if (timerDisplay) timerDisplay.innerText = `Time: ${timeLeft}s`;
        clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            if(!isGameActive) return;
            timeLeft--;
            if (timerDisplay) timerDisplay.innerText = `Time: ${timeLeft}s`;
            if (timeLeft <= 0) {
                endGame();
            }
        }, 1000);
    }

    function endGame() {
        isGameActive = false;
        clearInterval(timerInterval);
        hideAllContainers();
        if (gameOverScreen) gameOverScreen.classList.remove('hidden');
        const finalScoreEl = document.getElementById('final-score');
        if (finalScoreEl) finalScoreEl.innerText = score;
    }

    // --- STANDARD MATH LOGIC (Speed, Summit, GCSE) ---

    function nextProblem() {
        if (answerInput) {
            answerInput.value = '';
            answerInput.focus();
        }

        if (currentMode === 'gcse') {
            generateGCSEProblem();
        } else {
            generateArithmeticProblem();
        }
    }

    function generateArithmeticProblem() {
        let maxNum = 10 + (score * 2);
        if (currentMode === 'summit') maxNum = 10 + (score * 5);

        const operators = ['+', '-', '*'];
        let operator = operators[Math.floor(Math.random() * operators.length)];

        if (score < 5) operator = Math.random() > 0.5 ? '+' : '-';
        if (score < 2) operator = '+';

        let num1 = Math.floor(Math.random() * maxNum) + 1;
        let num2 = Math.floor(Math.random() * maxNum) + 1;

        if (operator === '-' && num1 < num2) [num1, num2] = [num2, num1];
        if (operator === '*') {
            let limit = 5 + Math.floor(score / 2);
            num1 = Math.floor(Math.random() * limit) + 2;
            num2 = Math.floor(Math.random() * limit) + 2;
        }

        currentAnswer = eval(`${num1} ${operator} ${num2}`);
        let displayOp = operator === '*' ? '×' : operator;
        if (problemText) problemText.innerText = `${num1} ${displayOp} ${num2} = ?`;

        if (currentMode !== 'summit') generateMultipleChoice(currentAnswer);
    }

    function generateGCSEProblem() {
        const topics = ['solve_x', 'substitute', 'indices', 'geometry'];
        const topic = topics[Math.floor(Math.random() * topics.length)];
        let question = "", answer = 0;

        if (topic === 'solve_x') {
            let x = Math.floor(Math.random() * 10) + 1;
            let a = Math.floor(Math.random() * 8) + 2;
            let b = Math.floor(Math.random() * 20) + 1;
            let c = (a * x) + b;
            question = Math.random() > 0.5 ? `Solve: ${a}x + ${b} = ${c}` : `If ${c} = ${a}x + ${b}, x = ?`;
            answer = x;
        } else if (topic === 'substitute') {
            let a = Math.floor(Math.random() * 5) + 2;
            let b = Math.floor(Math.random() * 5) + 1;
            if (Math.random() < 0.5) {
                question = `If a=${a}, b=${b}, find a² + b`;
                answer = (a * a) + b;
            } else {
                let m = Math.floor(Math.random() * 3) + 2;
                question = `If a=${a}, b=${b}, find ${m}(a + b)`;
                answer = m * (a + b);
            }
        } else if (topic === 'indices') {
            let base = Math.floor(Math.random() * 9) + 2;
            let exp = base < 4 ? 3 : 2;
            question = `${base}${exp === 2 ? '²' : '³'} = ?`;
            answer = Math.pow(base, exp);
        } else {
            let w = Math.floor(Math.random() * 10) + 3;
            let h = Math.floor(Math.random() * 10) + 3;
            question = `Area of rect: ${w}cm by ${h}cm?`;
            answer = w * h;
        }

        if (problemText) problemText.innerText = question;
        currentAnswer = answer;
        generateMultipleChoice(currentAnswer);
    }

    function generateMultipleChoice(correct) {
        if (!optionsArea) return;
        optionsArea.innerHTML = '';
        let answers = new Set([correct]);
        while(answers.size < 4) {
            let offset = Math.floor(Math.random() * 10) - 5;
            if (offset === 0) offset = 1;
            let wrong = correct + offset;
            if (correct > 0 && wrong <= 0) wrong = correct + Math.abs(offset) + 1;
            answers.add(wrong);
        }
        Array.from(answers).sort(() => Math.random() - 0.5).forEach(ans => {
            let btn = document.createElement('button');
            btn.className = 'option-btn';
            btn.innerText = ans;
            btn.onclick = () => checkAnswer(ans, btn);
            optionsArea.appendChild(btn);
        });
    }

    function checkAnswer(selected, btnElement) {
        if (selected === currentAnswer) {
            score++;
            if (scoreDisplay) scoreDisplay.innerText = `Score: ${score}`;
            if (btnElement) btnElement.classList.add('correct');
            setTimeout(nextProblem, 300);
        } else {
            if (btnElement) btnElement.classList.add('wrong');
            if (currentMode === 'summit') setTimeout(endGame, 500);
            else setTimeout(nextProblem, 500);
        }
    }

    function checkInputAnswer() {
        if (!answerInput) return;
        let val = parseInt(answerInput.value);
        if (!isNaN(val)) checkAnswer(val, null);
    }

    // --- ANGLE ARCHER LOGIC ---

    function initAngleGame() {
        if (!angleCanvas) return;
        if (currentMode === 'angle-hard') {
            randomizeSpeed();
        } else {
            resetTarget();
        }
        drawAngleScene();
    }

    function randomizeSpeed() {
        if (!angleCanvas) return;
        const w = angleCanvas.width;
        const h = angleCanvas.height;
        const startX = 50;
        const startY = h - 20;
        const minDistance = 250; // Minimum distance from cannon, increased for larger canvas

        let speed;
        let isPossible = false;
        let dx, dy;
        
        do {
            // Generate random coordinates for the target, respecting canvas boundaries
            targetX = startX + 200 + Math.random() * (w - startX - 250);
            targetY = startY - 100 - Math.random() * (h - 150);

            dx = targetX - startX;
            dy = startY - targetY;

            // Generate a random speed
            speed = Math.floor(Math.random() * 201) + 180; // Speed between 180 and 380, adjusted for larger canvas

            isPossible = isSolvable(speed, dx, dy, gravity);

        } while (!isPossible || Math.sqrt(dx*dx + dy*dy) < minDistance);

        initialSpeed = speed;
        const speedValueEl = document.getElementById('speed-value');
        if (speedValueEl) speedValueEl.innerText = speed;
    }

    function isSolvable(speed, dx, dy, g) {
        // Check if the target is physically reachable with the given speed.
        const v2 = speed * speed;
        const v4 = v2 * v2;
        const term = g * (g * dx * dx + 2 * dy * v2);
        return v4 >= term;
    }

    function resetTarget() {
        if (!angleCanvas) return;
        const w = angleCanvas.width;
        const h = angleCanvas.height;
        const startX = 50;
        const startY = h - 20;
        const minDistance = 250; // Minimum distance from cannon

        if (currentMode === 'angle-hard') {
            randomizeSpeed();
        } else {
            let dx, dy;
            do {
                // Ensure target is within visible bounds for normal mode
                targetX = startX + 150 + Math.random() * (w - startX - 200);
                targetY = 50 + Math.random() * (h - 100);
                dx = targetX - startX;
                dy = startY - targetY;
            } while (Math.sqrt(dx*dx + dy*dy) < minDistance)
        }

        const deltaX = targetX - startX;
        const deltaY = startY - targetY;
        targetAngle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);

        const targetCoordsEl = document.getElementById('target-coords');
        if (targetCoordsEl) targetCoordsEl.innerText = `(${Math.round(deltaX)}, ${Math.round(deltaY)})`;
        
        if (currentMode === 'angle-hard') {
            const speedValueEl = document.getElementById('speed-value');
            if (speedValueEl) speedValueEl.innerText = initialSpeed;
        }

        drawAngleScene();
    }

    function updateAnglePreview(val) {
        currentAimAngle = parseFloat(val);
        if (angleValueDisplay) angleValueDisplay.innerText = currentAimAngle.toFixed(1);
        drawAngleScene();
    }

    function drawAngleScene(laserLength = 0, scoreAnimation = null) {
        if (!angleCtx || !angleCanvas) return;
        // Clear
        angleCtx.clearRect(0, 0, angleCanvas.width, angleCanvas.height);
        
        const w = angleCanvas.width;
        const h = angleCanvas.height;
        const startX = 50;
        const startY = h - 20;
        const lineLen = 100;
        angleCtx.shadowBlur = 0; // Reset shadow

        // Draw Grid
        const gridSize = 50;
        angleCtx.strokeStyle = "rgba(255, 255, 255, 0.1)";
        angleCtx.lineWidth = 0.5;
        for (let x = 0; x < w; x += gridSize) {
            angleCtx.beginPath();
            angleCtx.moveTo(x, 0);
            angleCtx.lineTo(x, h);
            angleCtx.stroke();
        }
        for (let y = 0; y < h; y += gridSize) {
            angleCtx.beginPath();
            angleCtx.moveTo(0, y);
            angleCtx.lineTo(w, y);
            angleCtx.stroke();
        }

        // Draw Ground
        angleCtx.beginPath();
        angleCtx.moveTo(0, h-20);
        angleCtx.lineTo(w, h-20);
        angleCtx.strokeStyle = 'white';
        angleCtx.lineWidth = 2;
        angleCtx.stroke();

        // Draw Cannon Base
        angleCtx.beginPath();
        angleCtx.arc(startX, startY, 15, 0, Math.PI * 2);
        angleCtx.fillStyle = '#8B5CF6';
        angleCtx.fill();

        // Draw Aim Line (Preview)
        if (laserLength === 0 && (currentMode === 'angle' || currentMode === 'angle-hard')) {
            const rad = currentAimAngle * (Math.PI / 180);
            const endX = startX + Math.cos(rad) * lineLen;
            const endY = startY - Math.sin(rad) * lineLen;
            
            angleCtx.save();
            angleCtx.beginPath();
            angleCtx.moveTo(startX, startY);
            angleCtx.lineTo(endX, endY);
            angleCtx.strokeStyle = 'rgba(255,255,255,0.3)';
            angleCtx.setLineDash([5, 5]);
            angleCtx.stroke();
            angleCtx.setLineDash([]);

            // Draw arrow head
            angleCtx.translate(endX, endY);
            angleCtx.rotate(-rad); // un-rotate to draw arrow
            angleCtx.beginPath();
            angleCtx.moveTo(0, 0);
            angleCtx.lineTo(-10, -5);
            angleCtx.lineTo(-10, 5);
            angleCtx.closePath();
            angleCtx.fillStyle = 'rgba(255,255,255,0.3)';
            angleCtx.fill();
            angleCtx.restore();
        }

        // Draw Target
        angleCtx.beginPath();
        angleCtx.arc(targetX, targetY, 20, 0, Math.PI * 2);
        angleCtx.fillStyle = '#4FB3F6';
        angleCtx.shadowBlur = 15;
        angleCtx.shadowColor = '#4FB3F6';
        angleCtx.fill();
        angleCtx.beginPath();
        angleCtx.arc(targetX, targetY, 10, 0, Math.PI * 2);
        angleCtx.fillStyle = '#0a0e27';
        angleCtx.fill();

        // Draw score animation
        if (scoreAnimation) {
            angleCtx.fillStyle = `rgba(255, 215, 0, ${scoreAnimation.alpha})`;
            angleCtx.font = 'bold 24px Segoe UI';
            angleCtx.textAlign = 'center';
            angleCtx.fillText(`+${scoreAnimation.points}`, targetX, targetY - 30 + scoreAnimation.yOffset);
        }

        // Draw Straight Laser Beam if firing in easy mode
        if (laserLength > 0) {
            const aimRad = currentAimAngle * (Math.PI / 180);
            const lX = startX + Math.cos(aimRad) * laserLength;
            const lY = startY - Math.sin(aimRad) * laserLength;

            angleCtx.beginPath();
            angleCtx.moveTo(startX, startY);
            angleCtx.lineTo(lX, lY);
            angleCtx.strokeStyle = '#FF6B35';
            angleCtx.lineWidth = 4;
            angleCtx.stroke();
            
            // Glow
            angleCtx.shadowBlur = 10;
            angleCtx.shadowColor = '#FF6B35';
            angleCtx.stroke();
            angleCtx.shadowBlur = 0;
        }
    }

    function fireProjectile() {
        if (!isGameActive) return;
        document.getElementById('fire-button').disabled = true;

        if (currentMode === 'angle-hard') {
            animateParabolicShot();
        } else {
            animateStraightShot();
        }
    }

    function handleHit(distance) {
        let points = 0;
        if (distance <= 2) {
            points = 60;
        } else if (distance <= 8) {
            points = 40;
        } else {
            points = 25;
        }
        score += points;
        if (scoreDisplay) scoreDisplay.innerText = `Score: ${score}`;
        showScoreAnimation(points);
        if (angleCanvas) angleCanvas.style.backgroundColor = 'rgba(37, 211, 102, 0.2)';
        setTimeout(() => {
            angleCanvas.style.backgroundColor = 'rgba(0,0,0,0.2)';
            document.getElementById('fire-button').disabled = false;
            if (currentMode === 'angle-hard') {
                initAngleGame();
            } else {
                resetTarget();
            }
        }, 1200);
    }

    function handleMiss() {
        angleCanvas.style.backgroundColor = 'rgba(255, 107, 53, 0.2)';
        setTimeout(() => {
            angleCanvas.style.backgroundColor = 'rgba(0,0,0,0.2)';
            document.getElementById('fire-button').disabled = false;
            drawAngleScene(); // Reset preview
        }, 800);
    }

    function animateStraightShot() {
        let len = 0;
        const anim = setInterval(() => {
            len += 20;
            drawAngleScene(len);
            
            // Check for hit
            const aimRad = currentAimAngle * (Math.PI / 180);
            const lX = 50 + Math.cos(aimRad) * len;
            const lY = (angleCanvas.height - 20) - Math.sin(aimRad) * len;
            const distToTarget = Math.sqrt(Math.pow(lX - targetX, 2) + Math.pow(lY - targetY, 2));

            if (distToTarget < 15) { // Hit within the target radius // Hit within the target radius
                clearInterval(anim);
                handleHit(distToTarget);
                return;
            }

            if (len > 800) { // Increased max length
                clearInterval(anim);
                handleMiss();
            }
        }, 16);
    }

    function animateParabolicShot() {
        const startX = 50;
        const startY = angleCanvas.height - 20;
        const rad = currentAimAngle * (Math.PI / 180);
        const uX = initialSpeed * Math.cos(rad);
        const uY = -initialSpeed * Math.sin(rad); // Negative because canvas Y is inverted

        let t = 0;
        let projectilePath = [];

        const anim = setInterval(() => {
            t += 0.05; // time step
            const pX = startX + uX * t;
            const pY = startY + uY * t + 0.5 * gravity * t * t;

            projectilePath.push({x: pX, y: pY});
            drawAngleScene(); // Redraw scene

            // Draw the path
            angleCtx.beginPath();
            angleCtx.moveTo(projectilePath[0].x, projectilePath[0].y);
            for(let i = 1; i < projectilePath.length; i++) {
                angleCtx.lineTo(projectilePath[i].x, projectilePath[i].y);
            }
            angleCtx.strokeStyle = '#FF6B35';
            angleCtx.lineWidth = 3;
            angleCtx.stroke();

            // Check for hit or out of bounds
            const distToTarget = Math.sqrt(Math.pow(pX - targetX, 2) + Math.pow(pY - targetY, 2));
            if (distToTarget < 15) { // Hit within the target radius // Hit
                clearInterval(anim);
                handleHit(distToTarget);
            } else if (pX > angleCanvas.width || pY > angleCanvas.height || pX < 0) { // Miss
                clearInterval(anim);
                handleMiss();
            }
        }, 16);
    }

    function showScoreAnimation(points) {
        let alpha = 1.0;
        let yOffset = 0;
        const anim = setInterval(() => {
            alpha -= 0.03;
            yOffset -= 1;
            if (alpha <= 0) {
                clearInterval(anim);
            } else {
                drawAngleScene(0, { points, alpha, yOffset });
            }
        }, 20);
    }

    // --- MEMORY MATCH LOGIC ---

    function initMemoryGame() {
        if (!memoryGrid) return;
        memoryGrid.innerHTML = '';
        flippedCards = [];
        matchedPairs = 0;
        canFlip = true;
        
        // Generate pairs
        // 8 pairs for 16 cards (4x4)
        const pairs = [];
        for(let i=0; i<8; i++) {
            let n1 = Math.floor(Math.random() * 9) + 2;
            let n2 = Math.floor(Math.random() * 9) + 2;
            let ans = n1 * n2;
            
            pairs.push({ type: 'q', content: `${n1} × ${n2}`, id: i });
            pairs.push({ type: 'a', content: `${ans}`, id: i });
        }
        
        // Shuffle
        pairs.sort(() => Math.random() - 0.5);

        // Render
        pairs.forEach((item, index) => {
            const card = document.createElement('div');
            card.className = 'memory-card';
            card.dataset.id = item.id;
            card.dataset.index = index;
            
            // HTML for flip effect
            card.innerHTML = `
                <div class="card-front">${item.content}</div>
                <div class="card-back">⛰️</div>
            `;
            
            card.onclick = () => flipCard(card);
            memoryGrid.appendChild(card);
        });
    }

    function flipCard(card) {
        if (!canFlip || !isGameActive) return;
        if (card.classList.contains('flipped') || card.classList.contains('matched')) return;

        card.classList.add('flipped');
        flippedCards.push(card);

        if (flippedCards.length === 2) {
            checkMatch();
        }
    }

    function checkMatch() {
        canFlip = false;
        const [card1, card2] = flippedCards;
        const match = card1.dataset.id === card2.dataset.id;

        if (match) {
            score += 20;
            if (scoreDisplay) scoreDisplay.innerText = `Score: ${score}`;
            card1.classList.add('matched');
            card2.classList.add('matched');
            flippedCards = [];
            canFlip = true;
            matchedPairs++;
            
            if (matchedPairs === 8) {
                // Board Clear Bonus
                score += 100;
                setTimeout(initMemoryGame, 1000); // New Board
            }
        } else {
            // Mismatch
            setTimeout(() => {
                card1.classList.remove('flipped');
                card2.classList.remove('flipped');
                flippedCards = [];
                canFlip = true;
            }, 1000);
        }
    }

    // --- RACING GAME LOGIC ---

    function initRacingGame() {
        if (!racingCanvas || !racingCtx) return;
        carX = 50;
        carY = 200;
        carSpeed = 150;
        fuel = 100;
        racingScore = 0;
        obstacles = [];
        currentProblemAnswered = false;
        
        // Randomly select track (1-3)
        racingTrack = Math.floor(Math.random() * 3) + 1;
        
        if (scoreDisplay) scoreDisplay.innerText = `Score: 0 | Fuel: 100%`;
        
        // No timer for continuous gameplay
        if (timerDisplay) timerDisplay.classList.add('hidden');
        
        createNewObstacle();
        nextRacingProblem();
        drawRacingScene();
    }

    function nextRacingProblem() {
        if (currentMode !== 'racing' || !isGameActive) return;
        
        const operators = ['+', '-', '*'];
        const operator = operators[Math.floor(Math.random() * operators.length)];
        let maxNum = 12 + (Math.floor(racingScore / 100) * 3);
        const num1 = Math.floor(Math.random() * maxNum) + 1;
        const num2 = Math.floor(Math.random() * maxNum) + 1;
        
        currentAnswer = eval(`${num1} ${operator} ${num2}`);
        let displayOp = operator === '*' ? '×' : operator;
        
        if (racingProblem) racingProblem.innerText = `${num1} ${displayOp} ${num2} = ?`;
        
        currentProblemAnswered = false;
        
        generateRacingOptions(currentAnswer);
    }

    function createNewObstacle() {
        if (!racingCanvas) return;
        const h = racingCanvas.height;
        
        // Create obstacle that approaches from the right
        obstacles.push({
            x: racingCanvas.width,
            y: Math.random() * 180 + 120, // Keep within road bounds
            width: 40,
            height: 50,
            type: Math.random() > 0.5 ? 'car' : 'rock',
            distance: racingCanvas.width // Distance from left (approaching)
        });
    }

    function generateRacingOptions(correct) {
        if (!racingOptions) return;
        racingOptions.innerHTML = '';
        
        let answers = new Set([correct]);
        while(answers.size < 4) {
            let offset = Math.floor(Math.random() * 10) - 5;
            if (offset === 0) offset = 1;
            let wrong = correct + offset;
            if (correct > 0 && wrong <= 0) wrong = correct + Math.abs(offset) + 1;
            answers.add(wrong);
        }
        
        Array.from(answers).sort(() => Math.random() - 0.5).forEach(ans => {
            let btn = document.createElement('button');
            btn.className = 'option-btn';
            btn.innerText = ans;
            btn.onclick = () => checkRacingAnswer(ans, btn);
            racingOptions.appendChild(btn);
        });
    }

    function checkRacingAnswer(selected, btnElement) {
        if (currentProblemAnswered) return;
        currentProblemAnswered = true;
        
        if (selected === currentAnswer) {
            racingScore += 10;
            fuel = Math.min(fuel + 10, maxFuel); // Small fuel reward
            carSpeed = 250;
            
            if (btnElement) btnElement.classList.add('correct');
            
            // Remove the closest obstacle when answer is correct
            if (obstacles.length > 0) {
                obstacles.shift(); // Remove first (closest) obstacle
            }
            
            setTimeout(() => {
                nextRacingProblem();
                if (obstacles.length === 0) {
                    createNewObstacle();
                }
            }, 800);
        } else {
            carSpeed = 100;
            if (btnElement) btnElement.classList.add('wrong');
            
            setTimeout(nextRacingProblem, 800);
        }
    }

    function checkObstacleCollision(carX, carY, obstacleX, obstacleY) {
        const carWidth = 40;
        const carHeight = 30;
        const obstacleWidth = 40;
        const obstacleHeight = 50;
        
        return carX < obstacleX + obstacleWidth &&
               carX + carWidth > obstacleX &&
               carY < obstacleY + obstacleHeight &&
               carY + carHeight > obstacleY;
    }

    function drawRacingScene() {
        if (!racingCtx || !racingCanvas) return;
        
        const w = racingCanvas.width;
        const h = racingCanvas.height;
        
        // Update fuel - decreases based on car speed
        if (!currentProblemAnswered) {
            // Fuel drain rate scales with speed (0 to 0.3 fuel per frame)
            const fuelDrainRate = (carSpeed / maxSpeed) * 0.3;
            fuel -= fuelDrainRate;
            if (fuel <= 0) {
                fuel = 0;
                isGameActive = false;
            }
        }
        
        // Draw background based on track
        drawTrackBackground(w, h);
        
        // Update road offset for animation
        roadOffset = (roadOffset + carSpeed / 100) % 50;
        
        // Draw road
        racingCtx.fillStyle = '#333';
        racingCtx.fillRect(0, 120, w, 160);
        
        // Draw animated road lines (dashed center line)
        racingCtx.strokeStyle = 'white';
        racingCtx.lineWidth = 3;
        racingCtx.setLineDash([30, 20]);
        
        // Draw road markings with offset for animation effect
        racingCtx.beginPath();
        racingCtx.moveTo(-roadOffset, h / 2);
        racingCtx.lineTo(w - roadOffset, h / 2);
        racingCtx.stroke();
        
        // Draw additional road line to fill gap
        racingCtx.beginPath();
        racingCtx.moveTo(50 - roadOffset, h / 2);
        racingCtx.lineTo(w + 50 - roadOffset, h / 2);
        racingCtx.stroke();
        
        racingCtx.setLineDash([]);
        
        // Draw side lane markings (solid lines on edges)
        racingCtx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        racingCtx.lineWidth = 2;
        racingCtx.beginPath();
        racingCtx.moveTo(0, 120);
        racingCtx.lineTo(w, 120);
        racingCtx.stroke();
        racingCtx.beginPath();
        racingCtx.moveTo(0, 280);
        racingCtx.lineTo(w, 280);
        racingCtx.stroke();
        
        // Draw obstacles
        obstacles.forEach((obs, idx) => {
            // Obstacles approach from right to left (towards car)
            obs.x -= 3; // Speed of approach
            
            // Draw obstacle
            if (obs.type === 'car') {
                racingCtx.fillStyle = '#FF4444';
                racingCtx.fillRect(obs.x, obs.y, obs.width, obs.height);
                racingCtx.fillStyle = '#4A90E2';
                racingCtx.fillRect(obs.x + 5, obs.y + 5, 10, 10);
                racingCtx.fillRect(obs.x + 25, obs.y + 5, 10, 10);
            } else {
                racingCtx.fillStyle = '#8B6914';
                racingCtx.beginPath();
                racingCtx.moveTo(obs.x + 20, obs.y);
                racingCtx.lineTo(obs.x + 40, obs.y + 20);
                racingCtx.lineTo(obs.x + 20, obs.y + 40);
                racingCtx.lineTo(obs.x, obs.y + 20);
                racingCtx.fill();
            }
            
            // Check collision with car
            if (checkObstacleCollision(carX, carY, obs.x, obs.y)) {
                // Crash! End game
                isGameActive = false;
            }
            
            // Remove off-screen obstacles (passed the car)
            if (obs.x < 0) {
                obstacles.splice(idx, 1);
                racingScore += 5; // Bonus for surviving past obstacle
            }
        });
        
        // Draw car
        drawCar(carX, carY);
        
        // Draw HUD
        drawRacingHUD(w, h);
        
        // Update score display
        if (scoreDisplay) scoreDisplay.innerText = `Score: ${racingScore} | Fuel: ${Math.round(fuel)}%`;
        
        // Continue animation
        if (isGameActive && fuel > 0) {
            racingAnimationId = requestAnimationFrame(drawRacingScene);
        } else if (isGameActive === false) {
            // Game over - save high score
            saveRacingHighScore(racingScore);
            endGame();
        }
    }

    function drawTrackBackground(w, h) {
        // Different backgrounds for different tracks
        if (racingTrack === 1) {
            // City track
            racingCtx.fillStyle = '#87CEEB';
            racingCtx.fillRect(0, 0, w, h);
            racingCtx.fillStyle = '#D3D3D3';
            for (let i = 0; i < 5; i++) {
                racingCtx.fillRect(50 + i * 150, 20, 80, 60);
            }
        } else if (racingTrack === 2) {
            // Forest track
            racingCtx.fillStyle = '#90EE90';
            racingCtx.fillRect(0, 0, w, h);
            racingCtx.fillStyle = '#228B22';
            for (let i = 0; i < 3; i++) {
                racingCtx.beginPath();
                racingCtx.arc(100 + i * 250, 60, 40, 0, Math.PI * 2);
                racingCtx.fill();
            }
        } else {
            // Mountain track
            racingCtx.fillStyle = '#E6E6FA';
            racingCtx.fillRect(0, 0, w, h);
            racingCtx.fillStyle = '#696969';
            racingCtx.beginPath();
            racingCtx.moveTo(0, 100);
            racingCtx.lineTo(w / 2, 30);
            racingCtx.lineTo(w, 100);
            racingCtx.fill();
        }
    }

    function drawCar(x, y) {
        // Car body
        racingCtx.fillStyle = '#FF6B6B';
        racingCtx.fillRect(x, y, 40, 30);
        
        // Car windows
        racingCtx.fillStyle = '#4A90E2';
        racingCtx.fillRect(x + 5, y + 5, 12, 10);
        racingCtx.fillRect(x + 22, y + 5, 12, 10);
        
        // Wheels
        racingCtx.fillStyle = '#222';
        racingCtx.beginPath();
        racingCtx.arc(x + 8, y + 30, 4, 0, Math.PI * 2);
        racingCtx.fill();
        racingCtx.beginPath();
        racingCtx.arc(x + 32, y + 30, 4, 0, Math.PI * 2);
        racingCtx.fill();
    }

    function drawRacingHUD(w, h) {
        // Track name
        const trackNames = ['City Track', 'Forest Track', 'Mountain Track'];
        racingCtx.fillStyle = 'white';
        racingCtx.font = 'bold 14px Arial';
        racingCtx.fillText(trackNames[racingTrack - 1], 10, 30);
        
        // Speed bar
        racingCtx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        racingCtx.fillRect(10, 50, 100, 20);
        racingCtx.fillStyle = '#4AE240';
        racingCtx.fillRect(10, 50, carSpeed / 4, 20);
        racingCtx.strokeStyle = 'white';
        racingCtx.lineWidth = 1;
        racingCtx.strokeRect(10, 50, 100, 20);
        racingCtx.fillText('Speed', 10, 75);
        
        // Fuel bar
        racingCtx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        racingCtx.fillRect(w - 110, 50, 100, 20);
        let fuelColor = fuel > 30 ? '#FFD700' : '#FF4444';
        racingCtx.fillStyle = fuelColor;
        racingCtx.fillRect(w - 110, 50, fuel, 20);
        racingCtx.strokeStyle = 'white';
        racingCtx.lineWidth = 1;
        racingCtx.strokeRect(w - 110, 50, 100, 20);
        racingCtx.fillText('Fuel', w - 110, 75);
        
        // Distance traveled
        racingCtx.fillStyle = 'white';
        racingCtx.font = '12px Arial';
        racingCtx.fillText(`Distance: ${Math.round(carX)}m`, 10, h - 20);
    }

    function saveRacingHighScore(score) {
        highScores.push(score);
        highScores.sort((a, b) => b - a);
        highScores = highScores.slice(0, 3);
        localStorage.setItem('racingHighScores', JSON.stringify(highScores));
        updateRacingScoreboard();
    }

    function getRacingHighScores() {
        return highScores;
    }

    function updateRacingScoreboard() {
        // Update the scoreboard display in racing container
        for (let i = 0; i < 3; i++) {
            const scoreEl = document.getElementById(`score-${i + 1}`);
            if (scoreEl) {
                scoreEl.innerText = highScores[i] || '0';
            }
        }
    }

    // Initialize when DOM is ready
    document.addEventListener('DOMContentLoaded', initDOMElements);

