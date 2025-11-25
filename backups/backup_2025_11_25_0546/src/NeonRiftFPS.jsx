import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, Crosshair, Zap, Shield, Target } from 'lucide-react';

const NeonRiftFPS = ({ onScoreUpdate }) => {
    const canvasRef = useRef(null);
    const [gameState, setGameState] = useState('START'); // START, PLAYING, GAME_OVER
    const [score, setScore] = useState(0);
    const [health, setHealth] = useState(100);
    const [ammo, setAmmo] = useState(20);
    const [debugInfo, setDebugInfo] = useState('');

    // --- Game Constants ---
    const SCREEN_WIDTH = 640;
    const SCREEN_HEIGHT = 360;
    const FOV = Math.PI / 3;
    const BLOCK_SIZE = 64;
    const MAP_SIZE = 24;
    const MOVEMENT_SPEED = 4.0;
    const ROTATION_SPEED = 0.08;
    const MAX_AMMO = 20;

    // --- State Refs ---
    const playerRef = useRef({
        x: BLOCK_SIZE * 2.5,
        y: BLOCK_SIZE * 2.5,
        dir: 0,
        rot: 0,
        speed: 0,
        strafe: 0,
        weaponBob: 0,
        weaponRecoil: 0
    });

    const mapRef = useRef([]);
    const enemiesRef = useRef([]);
    const particlesRef = useRef([]);
    const shakeRef = useRef(0);
    const lastTimeRef = useRef(0);
    const animationFrameRef = useRef(null);
    const keysRef = useRef({});

    // --- Initialization ---
    const generateMap = () => {
        const newMap = [];
        for (let y = 0; y < MAP_SIZE; y++) {
            const row = [];
            for (let x = 0; x < MAP_SIZE; x++) {
                if (x === 0 || x === MAP_SIZE - 1 || y === 0 || y === MAP_SIZE - 1) {
                    row.push(1);
                } else if (Math.random() < 0.1) {
                    row.push(1);
                } else {
                    row.push(0);
                }
            }
            newMap.push(row);
        }
        // Clear spawn
        newMap[1][1] = 0; newMap[1][2] = 0; newMap[2][1] = 0; newMap[2][2] = 0;
        return newMap;
    };

    useEffect(() => {
        const handleKeyDown = (e) => { keysRef.current[e.code] = true; };
        const handleKeyUp = (e) => { keysRef.current[e.code] = false; };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        // Initial draw
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
            // Grid background
            ctx.strokeStyle = '#06b6d4';
            ctx.globalAlpha = 0.2;
            for (let i = 0; i < SCREEN_WIDTH; i += 40) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, SCREEN_HEIGHT); ctx.stroke(); }
            for (let i = 0; i < SCREEN_HEIGHT; i += 40) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(SCREEN_WIDTH, i); ctx.stroke(); }
            ctx.globalAlpha = 1.0;
        }

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, []);

    useEffect(() => {
        if (gameState === 'PLAYING') {
            if (!animationFrameRef.current) {
                lastTimeRef.current = performance.now();
                gameLoop(lastTimeRef.current);
            }
        } else {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
                animationFrameRef.current = null;
            }
        }
    }, [gameState]);

    const startGame = () => {
        setGameState('PLAYING');
        setScore(0);
        setHealth(100);
        setAmmo(MAX_AMMO);
        if (onScoreUpdate) onScoreUpdate(0);

        playerRef.current = {
            x: BLOCK_SIZE * 2.5,
            y: BLOCK_SIZE * 2.5,
            dir: 0,
            rot: 0,
            speed: 0,
            strafe: 0,
            weaponBob: 0,
            weaponRecoil: 0
        };

        enemiesRef.current = [];
        particlesRef.current = [];
        shakeRef.current = 0;
        mapRef.current = generateMap();

        try {
            for (let i = 0; i < 5; i++) spawnEnemy();
        } catch (e) {
            console.error("Game Start Error:", e);
            setDebugInfo(e.message);
        }
    };

    const spawnEnemy = () => {
        let x, y, attempts = 0;
        do {
            x = Math.floor(Math.random() * MAP_SIZE);
            y = Math.floor(Math.random() * MAP_SIZE);
            attempts++;
        } while ((mapRef.current[y][x] !== 0 || Math.hypot(x * BLOCK_SIZE - playerRef.current.x, y * BLOCK_SIZE - playerRef.current.y) < BLOCK_SIZE * 5) && attempts < 100);

        if (attempts < 100) {
            enemiesRef.current.push({
                x: x * BLOCK_SIZE + BLOCK_SIZE / 2,
                y: y * BLOCK_SIZE + BLOCK_SIZE / 2,
                active: true,
                hp: 100
            });
        }
    };

    const spawnParticles = (x, y, color, count = 10) => {
        for (let i = 0; i < count; i++) {
            particlesRef.current.push({
                x, y,
                z: 0, // Fake 3D depth
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                vz: (Math.random()) * 5,
                life: 1.0,
                color
            });
        }
    };

    const castRay = (angle) => {
        let rayDirX = Math.cos(angle);
        let rayDirY = Math.sin(angle);

        let mapX = Math.floor(playerRef.current.x / BLOCK_SIZE);
        let mapY = Math.floor(playerRef.current.y / BLOCK_SIZE);

        let deltaDistX = Math.abs(1 / rayDirX);
        let deltaDistY = Math.abs(1 / rayDirY);

        let stepX, stepY;
        let sideDistX, sideDistY;
        let side;

        if (rayDirX < 0) {
            stepX = -1;
            sideDistX = (playerRef.current.x / BLOCK_SIZE - mapX) * deltaDistX;
        } else {
            stepX = 1;
            sideDistX = (mapX + 1.0 - playerRef.current.x / BLOCK_SIZE) * deltaDistX;
        }

        if (rayDirY < 0) {
            stepY = -1;
            sideDistY = (playerRef.current.y / BLOCK_SIZE - mapY) * deltaDistY;
        } else {
            stepY = 1;
            sideDistY = (mapY + 1.0 - playerRef.current.y / BLOCK_SIZE) * deltaDistY;
        }

        let hit = 0;
        let steps = 0;
        while (hit === 0 && steps < 50) {
            if (sideDistX < sideDistY) {
                sideDistX += deltaDistX;
                mapX += stepX;
                side = 0;
            } else {
                sideDistY += deltaDistY;
                mapY += stepY;
                side = 1;
            }

            if (mapX < 0 || mapX >= MAP_SIZE || mapY < 0 || mapY >= MAP_SIZE) {
                hit = 1;
            } else if (mapRef.current[mapY][mapX] > 0) {
                hit = 1;
            }
            steps++;
        }

        let perpWallDist;
        if (side === 0) perpWallDist = (mapX - playerRef.current.x / BLOCK_SIZE + (1 - stepX) / 2) / rayDirX;
        else perpWallDist = (mapY - playerRef.current.y / BLOCK_SIZE + (1 - stepY) / 2) / rayDirY;

        // Texture coordinate calculation (simple)
        let wallX;
        if (side === 0) wallX = playerRef.current.y + perpWallDist * rayDirY;
        else wallX = playerRef.current.x + perpWallDist * rayDirX;
        wallX -= Math.floor(wallX);

        return { dist: perpWallDist, side, wallX };
    };

    const update = () => {
        const player = playerRef.current;
        const keys = keysRef.current;

        // Rotation
        if (keys['ArrowLeft']) player.dir -= ROTATION_SPEED;
        if (keys['ArrowRight']) player.dir += ROTATION_SPEED;

        // Movement
        let moveStep = 0;
        if (keys['KeyW'] || keys['ArrowUp']) moveStep = MOVEMENT_SPEED;
        if (keys['KeyS'] || keys['ArrowDown']) moveStep = -MOVEMENT_SPEED;

        if (moveStep !== 0) {
            const newX = player.x + Math.cos(player.dir) * moveStep;
            const newY = player.y + Math.sin(player.dir) * moveStep;

            const mapX = Math.floor(newX / BLOCK_SIZE);
            const mapY = Math.floor(newY / BLOCK_SIZE);

            if (mapX >= 0 && mapX < MAP_SIZE && mapY >= 0 && mapY < MAP_SIZE && mapRef.current[mapY][mapX] === 0) {
                player.x = newX;
                player.y = newY;
            }
            // Weapon Bobbing
            player.weaponBob += 0.2;
        } else {
            player.weaponBob = 0;
        }

        // Weapon Recoil Decay
        if (player.weaponRecoil > 0) player.weaponRecoil *= 0.8;

        // Shake Decay
        if (shakeRef.current > 0) shakeRef.current *= 0.9;
        if (shakeRef.current < 0.5) shakeRef.current = 0;

        // Enemy Logic
        enemiesRef.current.forEach(enemy => {
            if (!enemy.active) return;
            const dx = player.x - enemy.x;
            const dy = player.y - enemy.y;
            const dist = Math.hypot(dx, dy);

            if (dist > BLOCK_SIZE / 2) {
                enemy.x += (dx / dist) * 1.5;
                enemy.y += (dy / dist) * 1.5;
            } else if (dist < 20) {
                // Hit player
                setHealth(h => Math.max(0, h - 1));
                shakeRef.current = 5;
                if (health <= 0) setGameState('GAME_OVER');
            }
        });

        // Particles
        particlesRef.current.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.05;
        });
        particlesRef.current = particlesRef.current.filter(p => p.life > 0);

        // Spawn enemies
        if (Math.random() < 0.005) spawnEnemy();

        // Reload
        if (keys['KeyR'] && ammo < MAX_AMMO) {
            setAmmo(MAX_AMMO); // Instant reload for arcade feel
        }
    };

    const draw = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        // Shake Offset
        const shakeX = (Math.random() - 0.5) * shakeRef.current;
        const shakeY = (Math.random() - 0.5) * shakeRef.current;

        ctx.save();
        ctx.translate(shakeX, shakeY);

        // Clear
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

        // --- RETRO SKY ---
        const skyGradient = ctx.createLinearGradient(0, 0, 0, SCREEN_HEIGHT / 2);
        skyGradient.addColorStop(0, '#0f001a'); // Deep Purple
        skyGradient.addColorStop(1, '#2d004d'); // Lighter Purple at horizon
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT / 2);

        // Sun (Retro Synthwave Style)
        ctx.fillStyle = '#ff00ff';
        ctx.beginPath();
        ctx.arc(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2, 80, Math.PI, 0);
        ctx.fill();

        // --- FLOOR (MOVING GRID) ---
        // Floor Gradient
        const floorGradient = ctx.createLinearGradient(0, SCREEN_HEIGHT / 2, 0, SCREEN_HEIGHT);
        floorGradient.addColorStop(0, '#1a0033');
        floorGradient.addColorStop(1, '#000000');
        ctx.fillStyle = floorGradient;
        ctx.fillRect(0, SCREEN_HEIGHT / 2, SCREEN_WIDTH, SCREEN_HEIGHT / 2);

        // Moving Grid Lines
        ctx.strokeStyle = '#d946ef'; // Fuchsia/Pink
        ctx.lineWidth = 1;
        ctx.beginPath();

        // Vertical lines (perspective)
        for (let x = -SCREEN_WIDTH; x < SCREEN_WIDTH * 2; x += 40) {
            // Simple perspective faking
            const x1 = x;
            const x2 = (x - SCREEN_WIDTH / 2) * 4 + SCREEN_WIDTH / 2;
            ctx.moveTo(x1, SCREEN_HEIGHT / 2);
            ctx.lineTo(x2, SCREEN_HEIGHT);
        }

        // Horizontal lines (moving)
        const moveOffset = (performance.now() / 5) % 40;
        for (let y = 0; y < SCREEN_HEIGHT / 2; y += 10 + y / 10) { // Exponential spacing
            // Animate
            const animatedY = SCREEN_HEIGHT / 2 + ((y + moveOffset) % (SCREEN_HEIGHT / 2));

            if (animatedY > SCREEN_HEIGHT / 2) {
                ctx.moveTo(0, animatedY);
                ctx.lineTo(SCREEN_WIDTH, animatedY);
            }
        }
        ctx.stroke();

        // Raycasting
        for (let x = 0; x < SCREEN_WIDTH; x += 4) {
            const rayAngle = (playerRef.current.dir - FOV / 2.0) + (x / SCREEN_WIDTH) * FOV;
            const ray = castRay(rayAngle);

            const lineHeight = Math.min(SCREEN_HEIGHT, (SCREEN_HEIGHT / ray.dist) * 1.5);
            const drawStart = -lineHeight / 2 + SCREEN_HEIGHT / 2;

            // Wall Colors & "Grid" Texture
            const baseColor = ray.side === 1 ? [6, 182, 212] : [8, 145, 178]; // Cyan RGB

            // Grid Effect based on wallX and height
            const gridLine = (ray.wallX < 0.05 || ray.wallX > 0.95) || (Math.abs(drawStart - SCREEN_HEIGHT / 2) % 40 < 2);

            if (gridLine) {
                ctx.fillStyle = '#22d3ee'; // Bright Cyan
                ctx.shadowBlur = 5;
                ctx.shadowColor = '#22d3ee';
                ctx.globalAlpha = Math.max(0.6, 1 - ray.dist / 10);
            } else {
                ctx.fillStyle = `rgb(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]})`;
                ctx.shadowBlur = 0;
                ctx.globalAlpha = Math.max(0.1, Math.min(1, 1.5 - ray.dist / 15));
            }

            ctx.fillRect(x, drawStart, 4, lineHeight);
            ctx.globalAlpha = 1.0;
            ctx.shadowBlur = 0;
        }

        // Enemies
        enemiesRef.current.sort((a, b) => {
            const distA = Math.hypot(playerRef.current.x - a.x, playerRef.current.y - a.y);
            const distB = Math.hypot(playerRef.current.x - b.x, playerRef.current.y - b.y);
            return distB - distA;
        }).forEach(enemy => {
            if (!enemy.active) return;

            const dx = enemy.x - playerRef.current.x;
            const dy = enemy.y - playerRef.current.y;

            let enemyAngle = Math.atan2(dy, dx) - playerRef.current.dir;
            while (enemyAngle < -Math.PI) enemyAngle += 2 * Math.PI;
            while (enemyAngle > Math.PI) enemyAngle -= 2 * Math.PI;

            if (Math.abs(enemyAngle) < FOV / 2) {
                const dist = Math.hypot(dx, dy);
                const screenX = (0.5 * (enemyAngle / (FOV / 2)) + 0.5) * SCREEN_WIDTH;
                // Make enemies 50% bigger
                const spriteHeight = (SCREEN_HEIGHT / dist) * 2.25;

                if (dist > 10) {
                    // Draw Gold XRPL "X" Logo
                    const size = Math.min(300, spriteHeight / 2);
                    const x = screenX;
                    const y = SCREEN_HEIGHT / 2 + size / 4; // Adjust vertical position

                    ctx.save();
                    ctx.translate(x, y);

                    // Gold Gradient
                    const goldGrad = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
                    goldGrad.addColorStop(0, '#FEE140');
                    goldGrad.addColorStop(0.5, '#FA709A'); // Rose Goldish
                    goldGrad.addColorStop(1, '#FEE140');

                    ctx.fillStyle = goldGrad;
                    ctx.shadowBlur = 15;
                    ctx.shadowColor = '#FEE140';

                    // Draw X Shape
                    ctx.beginPath();
                    const w = size / 2; // half width
                    const t = size / 6; // thickness

                    // X shape logic
                    ctx.moveTo(-w, -w + t);
                    ctx.lineTo(-t, 0);
                    ctx.lineTo(-w, w - t);
                    ctx.lineTo(-w + t, w);
                    ctx.lineTo(0, t);
                    ctx.lineTo(w - t, w);
                    ctx.lineTo(w, w - t);
                    ctx.lineTo(t, 0);
                    ctx.lineTo(w, -w + t);
                    ctx.lineTo(w - t, -w);
                    ctx.lineTo(0, -t);
                    ctx.lineTo(-w + t, -w);
                    ctx.closePath();

                    ctx.fill();

                    // Inner detail (optional)
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    ctx.restore();
                }
            }
        });

        // Weapon Model
        const bobX = Math.cos(playerRef.current.weaponBob) * 10;
        const bobY = Math.abs(Math.sin(playerRef.current.weaponBob)) * 10;
        const recoilY = playerRef.current.weaponRecoil;

        const weaponX = SCREEN_WIDTH / 2 + bobX + 20; // Offset to right
        const weaponY = SCREEN_HEIGHT - bobY + recoilY;

        // Gun Body
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(weaponX - 20, weaponY - 100, 40, 120);

        // Gun Barrel (Glowing)
        ctx.fillStyle = '#06b6d4';
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#06b6d4';
        ctx.fillRect(weaponX - 10, weaponY - 100, 20, 80);
        ctx.shadowBlur = 0;

        // Muzzle Flash
        if (playerRef.current.weaponRecoil > 10) {
            ctx.fillStyle = '#fff';
            ctx.shadowBlur = 30;
            ctx.shadowColor = '#ffff00';
            ctx.beginPath();
            ctx.arc(weaponX, weaponY - 110, 20 + Math.random() * 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        ctx.restore(); // End Shake

        // --- HUD ---

        // Crosshair
        ctx.strokeStyle = '#00fcce';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(SCREEN_WIDTH / 2 - 10, SCREEN_HEIGHT / 2);
        ctx.lineTo(SCREEN_WIDTH / 2 + 10, SCREEN_HEIGHT / 2);
        ctx.moveTo(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2 - 10);
        ctx.lineTo(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2 + 10);
        ctx.stroke();
    };

    const gameLoop = (timestamp) => {
        update();
        draw();
        animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    const handleShoot = () => {
        if (gameState !== 'PLAYING') return;
        if (ammo <= 0) {
            // Click sound?
            return;
        }

        setAmmo(a => a - 1);
        playerRef.current.weaponRecoil = 20;
        shakeRef.current = 5;

        enemiesRef.current.forEach(enemy => {
            if (!enemy.active) return;
            const dx = enemy.x - playerRef.current.x;
            const dy = enemy.y - playerRef.current.y;
            let enemyAngle = Math.atan2(dy, dx) - playerRef.current.dir;
            while (enemyAngle < -Math.PI) enemyAngle += 2 * Math.PI;
            while (enemyAngle > Math.PI) enemyAngle -= 2 * Math.PI;

            if (Math.abs(enemyAngle) < 0.15) {
                enemy.hp -= 50;
                if (enemy.hp <= 0) {
                    enemy.active = false;
                    const newScore = score + 100;
                    setScore(newScore);

                    // Replenish Health and Ammo on Kill (Vampirism)
                    setHealth(h => Math.min(100, h + 15));
                    setAmmo(a => Math.min(MAX_AMMO, a + 5));

                    if (onScoreUpdate) onScoreUpdate(newScore);
                    // Spawn particles?
                }
            }
        });
    };

    return (
        <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.2)]">
            <canvas
                ref={canvasRef}
                width={SCREEN_WIDTH}
                height={SCREEN_HEIGHT}
                className="w-full h-full object-cover cursor-crosshair"
                onClick={handleShoot}
            />

            {/* HUD Overlay */}
            {gameState === 'PLAYING' && (
                <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
                    {/* Top Bar */}
                    <div className="flex justify-between items-start">
                        <div className="bg-black/50 backdrop-blur-sm p-2 rounded border border-cyan-500/30 flex items-center gap-2">
                            <Target className="w-4 h-4 text-cyan-400" />
                            <span className="text-cyan-400 font-mono font-bold text-xl">{score}</span>
                        </div>

                        {/* Radar (Simple CSS implementation) */}
                        <div className="w-24 h-24 bg-black/50 rounded-full border border-cyan-500/30 relative overflow-hidden">
                            <div className="absolute top-1/2 left-1/2 w-1 h-1 bg-white rounded-full -translate-x-1/2 -translate-y-1/2" />
                            {/* We could map enemies here if we synced state, but for perf let's keep it simple or use canvas for radar later */}
                            <div className="absolute inset-0 border border-cyan-500/10 rounded-full animate-ping" />
                        </div>
                    </div>

                    {/* Bottom Bar */}
                    <div className="flex justify-between items-end mb-16 md:mb-0">
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2 text-red-400 font-mono text-sm font-bold"><Shield className="w-4 h-4" /> HEALTH</div>
                            <div className="w-48 h-4 bg-slate-800 rounded-full overflow-hidden border border-slate-600">
                                <div className="h-full bg-red-500 transition-all duration-300" style={{ width: `${health}%` }} />
                            </div>
                        </div>
                        <div className="flex flex-col gap-1 items-end">
                            <div className="flex items-center gap-2 text-yellow-400 font-mono text-sm font-bold">AMMO <Zap className="w-4 h-4" /></div>
                            <div className="flex gap-1">
                                {Array.from({ length: 10 }).map((_, i) => (
                                    <div key={i} className={`w-2 h-6 rounded-sm ${i < Math.ceil(ammo / 2) ? 'bg-yellow-400 shadow-[0_0_5px_rgba(250,204,21,0.8)]' : 'bg-slate-800'}`} />
                                ))}
                            </div>
                            <div className="text-xs text-slate-500 font-mono">{ammo} / {MAX_AMMO}</div>
                        </div>
                    </div>
                </div>
            )}

            {gameState === 'START' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-50">
                    <h2 className="text-4xl md:text-6xl font-bold text-cyan-400 mb-4 tracking-tighter drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]">NEON RIFT</h2>
                    <p className="text-cyan-200 mb-8 font-mono text-lg">ELIMINATE THE SENTINELS</p>
                    <div className="flex gap-8 mb-8 text-sm text-slate-400 font-mono">
                        <div className="flex flex-col items-center"><div className="w-10 h-10 border border-slate-600 rounded flex items-center justify-center mb-2">W</div>MOVE</div>
                        <div className="flex flex-col items-center"><div className="w-10 h-10 border border-slate-600 rounded flex items-center justify-center mb-2">Click</div>SHOOT</div>
                    </div>
                    <button onClick={() => { console.log('Start Clicked'); startGame(); }} className="px-10 py-4 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-none skew-x-[-10deg] transition-all hover:scale-105 hover:shadow-[0_0_20px_rgba(6,182,212,0.6)] cursor-pointer relative z-50">
                        <span className="block skew-x-[10deg] flex items-center gap-2"><Play className="w-5 h-5" /> ENTER RIFT</span>
                    </button>
                    {debugInfo && <p className="text-red-500 mt-4 text-xs">{debugInfo}</p>}
                </div>
            )}

            {gameState === 'GAME_OVER' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/40 backdrop-blur-md z-50">
                    <h2 className="text-5xl font-bold text-red-500 mb-2 glitch-text">CRITICAL FAILURE</h2>
                    <p className="text-white text-2xl mb-8 font-mono">SCORE: <span className="text-cyan-400">{score}</span></p>
                    <button onClick={startGame} className="px-8 py-3 bg-white hover:bg-slate-200 text-black font-bold rounded-full flex items-center gap-2 transition-all hover:scale-105 cursor-pointer relative z-50">
                        <RotateCcw className="w-5 h-5" /> REBOOT SYSTEM
                    </button>
                </div>
            )}

            {/* Mobile Controls Overlay */}
            {gameState === 'PLAYING' && (
                <div className="absolute inset-0 z-40 pointer-events-none flex flex-col justify-end pb-8 px-4 md:hidden">
                    <div className="flex justify-between items-end">
                        {/* D-Pad */}
                        <div className="pointer-events-auto grid grid-cols-3 gap-2">
                            <div />
                            <button
                                onTouchStart={(e) => { e.preventDefault(); keysRef.current['KeyW'] = true; }}
                                onTouchEnd={(e) => { e.preventDefault(); keysRef.current['KeyW'] = false; }}
                                className="w-14 h-14 bg-cyan-500/20 border border-cyan-500/50 rounded-lg flex items-center justify-center active:bg-cyan-500/50"
                            >
                                <div className="w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-b-[12px] border-b-cyan-400" />
                            </button>
                            <div />

                            <button
                                onTouchStart={(e) => { e.preventDefault(); keysRef.current['ArrowLeft'] = true; }}
                                onTouchEnd={(e) => { e.preventDefault(); keysRef.current['ArrowLeft'] = false; }}
                                className="w-14 h-14 bg-cyan-500/20 border border-cyan-500/50 rounded-lg flex items-center justify-center active:bg-cyan-500/50"
                            >
                                <div className="w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-r-[12px] border-r-cyan-400" />
                            </button>
                            <button
                                onTouchStart={(e) => { e.preventDefault(); keysRef.current['KeyS'] = true; }}
                                onTouchEnd={(e) => { e.preventDefault(); keysRef.current['KeyS'] = false; }}
                                className="w-14 h-14 bg-cyan-500/20 border border-cyan-500/50 rounded-lg flex items-center justify-center active:bg-cyan-500/50"
                            >
                                <div className="w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[12px] border-t-cyan-400" />
                            </button>
                            <button
                                onTouchStart={(e) => { e.preventDefault(); keysRef.current['ArrowRight'] = true; }}
                                onTouchEnd={(e) => { e.preventDefault(); keysRef.current['ArrowRight'] = false; }}
                                className="w-14 h-14 bg-cyan-500/20 border border-cyan-500/50 rounded-lg flex items-center justify-center active:bg-cyan-500/50"
                            >
                                <div className="w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-l-[12px] border-l-cyan-400" />
                            </button>
                        </div>

                        {/* Shoot Button */}
                        <button
                            onTouchStart={(e) => { e.preventDefault(); handleShoot(); }}
                            className="pointer-events-auto w-20 h-20 bg-red-500/20 border-2 border-red-500/50 rounded-full flex items-center justify-center active:bg-red-500/50 active:scale-95 transition-transform"
                        >
                            <Crosshair className="w-8 h-8 text-red-400" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NeonRiftFPS;
