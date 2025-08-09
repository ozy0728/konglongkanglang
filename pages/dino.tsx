import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Obstacle = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type Cloud = {
  x: number;
  y: number;
  speed: number;
};

const CANVAS_WIDTH_CSS = 900;
const CANVAS_HEIGHT_CSS = 300;

function getDevicePixelRatioSafe(): number {
  if (typeof window === "undefined") return 1;
  return Math.max(1, Math.min(2, Math.floor(window.devicePixelRatio || 1)));
}

function formatScore(score: number): string {
  const padded = Math.floor(score).toString().padStart(8, "0");
  return padded;
}

export default function DinoRunPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scoreUi, setScoreUi] = useState<string>("00000000");
  const [highScoreUi, setHighScoreUi] = useState<string>("00000000");
  const [showShop, setShowShop] = useState<boolean>(false);

  useEffect(() => {
    // 只在showShop为false时初始化游戏
    if (showShop) return;
    
    let animationFrameId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = getDevicePixelRatioSafe();
    canvas.width = CANVAS_WIDTH_CSS * dpr;
    canvas.height = CANVAS_HEIGHT_CSS * dpr;
    canvas.style.width = `${CANVAS_WIDTH_CSS}px`;
    canvas.style.height = `${CANVAS_HEIGHT_CSS}px`;
    const maybeCtx = canvas.getContext("2d");
    if (!maybeCtx) return;
    const ctx = maybeCtx as CanvasRenderingContext2D;
    ctx.scale(dpr, dpr);

    const groundY = CANVAS_HEIGHT_CSS - 40;

    const dino = {
      x: 60,
      y: groundY - 46,
      width: 44,
      height: 46,
      vy: 0,
      isOnGround: true,
      legTick: 0,
    };

    let isStarted = false;
    let isDead = false;
    let gameSpeed = 6;
    let score = 0;
    let obstacles: Obstacle[] = [];
    let clouds: Cloud[] = [];
    let framesSinceLastObstacle = 0;

    const gravity = 0.9;
    const jumpVelocity = -16;
    const minGap = 420;
    const obstacleSpawnChance = 0.015; // per frame at 60fps

    function resetGame(): void {
      isStarted = true;
      isDead = false;
      gameSpeed = 6;
      score = 0;
      obstacles = [];
      clouds = [];
      framesSinceLastObstacle = 0;
      dino.y = groundY - dino.height;
      dino.vy = 0;
      dino.isOnGround = true;
      dino.legTick = 0;
      
      // 重新加载high score到UI状态
      loadHighScoreIntoUi();
    }

    function addObstacle(): void {
      const height = 30 + Math.floor(Math.random() * 40);
      const width = 20 + Math.floor(Math.random() * 28);
      obstacles.push({
        x: CANVAS_WIDTH_CSS + 40,
        y: groundY - height,
        width,
        height,
      });
    }

    function addCloud(): void {
      const y = 40 + Math.random() * 80;
      const speed = 1 + Math.random() * 0.8;
      clouds.push({ x: CANVAS_WIDTH_CSS + 60, y, speed });
    }

    function maybeSpawnEntities(): void {
      framesSinceLastObstacle += 1;
      if (
        framesSinceLastObstacle * gameSpeed > minGap &&
        Math.random() < obstacleSpawnChance
      ) {
        addObstacle();
        framesSinceLastObstacle = 0;
      }
      if (clouds.length < 3 && Math.random() < 0.02) addCloud();
    }

    function updateDino(): void {
      dino.vy += gravity;
      dino.y += dino.vy;
      if (dino.y >= groundY - dino.height) {
        dino.y = groundY - dino.height;
        dino.vy = 0;
        dino.isOnGround = true;
      } else {
        dino.isOnGround = false;
      }
      dino.legTick += 1;
    }

    function updateObstacles(): void {
      obstacles.forEach((o) => (o.x -= gameSpeed));
      obstacles = obstacles.filter((o) => o.x + o.width > -20);
    }

    function updateClouds(): void {
      clouds.forEach((c) => (c.x -= c.speed));
      clouds = clouds.filter((c) => c.x > -120);
    }

    function checkCollision(): boolean {
      for (const o of obstacles) {
        const padding = 4;
        const ax1 = dino.x + padding;
        const ay1 = dino.y + padding;
        const ax2 = dino.x + dino.width - padding;
        const ay2 = dino.y + dino.height - padding;

        const bx1 = o.x + padding;
        const by1 = o.y + padding;
        const bx2 = o.x + o.width - padding;
        const by2 = o.y + o.height - padding;

        if (ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1) return true;
      }
      return false;
    }

    function drawGround(): void {
      ctx.strokeStyle = "#555";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(CANVAS_WIDTH_CSS, groundY);
      ctx.stroke();

      ctx.strokeStyle = "#888";
      ctx.lineWidth = 1;
      for (let x = 0; x < CANVAS_WIDTH_CSS; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, groundY + 6);
        ctx.lineTo(x + 12, groundY + 6);
        ctx.stroke();
      }
    }

    function drawDino(): void {
      ctx.fillStyle = "#222";
      ctx.fillRect(dino.x, dino.y, dino.width, dino.height);
      ctx.fillStyle = "#fff";
      ctx.fillRect(dino.x + dino.width - 12, dino.y + 8, 6, 6);
      const legOffset = (Math.floor(dino.legTick / 6) % 2) * 6;
      ctx.fillStyle = "#222";
      ctx.fillRect(dino.x + 6, dino.y + dino.height, 10, 6);
      ctx.fillRect(dino.x + 22, dino.y + dino.height - legOffset, 10, 6);
    }

    function drawObstacles(): void {
      ctx.fillStyle = "#2b8a3e";
      obstacles.forEach((o) => {
        ctx.fillRect(o.x, o.y, o.width, o.height);
        ctx.fillStyle = "#1f6f30";
        ctx.fillRect(o.x + o.width * 0.2, o.y - 10, 4, 10);
        ctx.fillStyle = "#2b8a3e";
      });
    }

    function drawClouds(): void {
      ctx.fillStyle = "#bbb";
      clouds.forEach((c) => {
        ctx.beginPath();
        
        // 绘制更真实的云朵形状，使用多个重叠的圆形
        const centerX = c.x;
        const centerY = c.y;
        
        // 主云朵主体
        ctx.beginPath();
        ctx.arc(centerX, centerY, 16, 0, Math.PI * 2);
        ctx.fill();
        
        // 左侧云朵部分
        ctx.beginPath();
        ctx.arc(centerX - 12, centerY, 12, 0, Math.PI * 2);
        ctx.fill();
        
        // 右侧云朵部分
        ctx.beginPath();
        ctx.arc(centerX + 12, centerY, 12, 0, Math.PI * 2);
        ctx.fill();
        
        // 上方云朵部分
        ctx.beginPath();
        ctx.arc(centerX, centerY - 8, 10, 0, Math.PI * 2);
        ctx.fill();
        
        // 下方云朵部分
        ctx.beginPath();
        ctx.arc(centerX, centerY + 8, 10, 0, Math.PI * 2);
        ctx.fill();
        
        // 左上角小云朵
        ctx.beginPath();
        ctx.arc(centerX - 8, centerY - 6, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // 右上角小云朵
        ctx.beginPath();
        ctx.arc(centerX + 8, centerY - 6, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // 左下角小云朵
        ctx.beginPath();
        ctx.arc(centerX - 8, centerY + 6, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // 右下角小云朵
        ctx.beginPath();
        ctx.arc(centerX + 8, centerY + 6, 8, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function drawScore(): void {
      ctx.fillStyle = "#333";
      ctx.font = "16px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "right";
      ctx.fillText(formatScore(score), CANVAS_WIDTH_CSS - 16, 24);
      ctx.textAlign = "left";
      
      // 直接从localStorage读取最新的high score，确保canvas显示和下方显示同步
      let currentHighScore = "00000000";
      try {
        const stored = localStorage.getItem("dinoHighScore");
        if (stored) {
          currentHighScore = formatScore(parseInt(stored, 10));
        }
      } catch {}
      
      ctx.fillText(`HI ${currentHighScore}`, 16, 24);
    }

    function drawOverlay(text: string, sub?: string): void {
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fillRect(0, 0, CANVAS_WIDTH_CSS, CANVAS_HEIGHT_CSS);
      ctx.fillStyle = "#111";
      ctx.textAlign = "center";
      ctx.font = "bold 28px system-ui, -apple-system, Segoe UI, Roboto";
      ctx.fillText(text, CANVAS_WIDTH_CSS / 2, CANVAS_HEIGHT_CSS / 2 - 10);
      if (sub) {
        ctx.font = "16px system-ui, -apple-system, Segoe UI, Roboto";
        ctx.fillText(sub, CANVAS_WIDTH_CSS / 2, CANVAS_HEIGHT_CSS / 2 + 18);
      }
    }

    function updateHighScore(): void {
      try {
        const stored = localStorage.getItem("dinoHighScore");
        const hi = stored ? parseInt(stored, 10) : 0;
        const newHi = Math.max(hi, Math.floor(score));
        localStorage.setItem("dinoHighScore", `${newHi}`);
        setHighScoreUi(formatScore(newHi));
      } catch {}
    }

    function loadHighScoreIntoUi(): void {
      try {
        const stored = localStorage.getItem("dinoHighScore");
        const hi = stored ? parseInt(stored, 10) : 0;
        setHighScoreUi(formatScore(hi));
      } catch {}
    }

    function gameLoop() {
      ctx.clearRect(0, 0, CANVAS_WIDTH_CSS, CANVAS_HEIGHT_CSS);

      drawClouds();
      drawGround();

      if (!isStarted) {
        drawDino();
        drawOverlay("Press Space / Click to start", "Jump: Space / Up / Tap");
        drawScore();
        animationFrameId = requestAnimationFrame(gameLoop);
        return;
      }

      if (isDead) {
        drawDino();
        drawObstacles();
        drawOverlay("Game Over", "Press Space / Click to restart");
        drawScore();
        animationFrameId = requestAnimationFrame(gameLoop);
        return;
      }

      maybeSpawnEntities();
      updateDino();
      updateObstacles();
      updateClouds();

      drawObstacles();
      drawDino();

      if (checkCollision()) {
        isDead = true;
        updateHighScore();
      } else {
        score += gameSpeed * 0.1; // 从0.25改为0.1，让分数增长更慢
        setScoreUi(formatScore(score));
        gameSpeed = Math.min(16, gameSpeed + 0.001); // 从0.0025改为0.001，让游戏速度增长更慢
      }

      drawScore();

      animationFrameId = requestAnimationFrame(gameLoop);
    }

    function attemptJump(): void {
      if (!isStarted) {
        resetGame();
        return;
      }
      if (isDead) {
        resetGame();
        return;
      }
      if (dino.isOnGround) {
        dino.vy = jumpVelocity;
        dino.isOnGround = false;
      }
    }

    function handleKeyDown(e: KeyboardEvent): void {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        attemptJump();
      }
    }

    function handlePointer(): void {
      attemptJump();
    }

    window.addEventListener("keydown", handleKeyDown);
    canvas.addEventListener("pointerdown", handlePointer);

    loadHighScoreIntoUi();
    animationFrameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("keydown", handleKeyDown);
      canvas.removeEventListener("pointerdown", handlePointer);
    };
  }, [showShop]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-6">
      <div className="flex items-center justify-between w-full max-w-[900px]">
        <h1 className="text-xl font-semibold">T‑Rex Runner</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowShop(!showShop)}
            className="rounded-md border px-3 py-1 text-sm hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a]"
          >
            {showShop ? "Game" : "Shop"}
          </button>
          <Link
            href="/"
            className="rounded-md border px-3 py-1 text-sm hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a]"
          >
            Back Home
          </Link>
        </div>
      </div>
      {showShop ? (
        <div className="w-full max-w-[900px] bg-white dark:bg-black rounded-md border border-black/10 dark:border-white/15 p-8">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold mb-2">Shop</h2>
            <p className="text-[#666]">Coming soon...</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full mx-auto mb-3"></div>
              <h3 className="font-semibold mb-2">Dino Skin</h3>
              <p className="text-sm text-[#666] mb-3">Customize your dino</p>
              <button className="bg-blue-500 text-white px-4 py-2 rounded text-sm hover:bg-blue-600">
                Buy (100 coins)
              </button>
            </div>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full mx-auto mb-3"></div>
              <h3 className="font-semibold mb-2">Power Up</h3>
              <p className="text-sm text-[#666] mb-3">Double jump ability</p>
              <button className="bg-blue-500 text-white px-4 py-2 rounded text-sm hover:bg-blue-600">
                Buy (200 coins)
              </button>
            </div>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full mx-auto mb-3"></div>
              <h3 className="font-semibold mb-2">Shield</h3>
              <p className="text-sm text-[#666] mb-3">Protection from obstacles</p>
              <button className="bg-blue-500 text-white px-4 py-2 rounded text-sm hover:bg-blue-600">
                Buy (300 coins)
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            className="rounded-md border border-black/10 dark:border-white/15 bg-white dark:bg-black select-none touch-none"
          />
          <div className="text-sm text-center text-[#666]">
            <div>Jump: Space / Up Arrow / Tap</div>
            <div>Score: {scoreUi} &nbsp; HI: {highScoreUi}</div>
          </div>
        </>
      )}
    </div>
  );
} 