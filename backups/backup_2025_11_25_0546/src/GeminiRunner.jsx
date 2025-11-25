import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, Trophy } from 'lucide-react';

const GeminiRunner = () => {
    const canvasRef = useRef(null);
    const [gameState, setGameState] = useState('START'); // START, PLAYING, GAME_OVER
    const [score, setScore] = useState(0);
    const [highScore, setHighScore] = useState(0);

    // Game constants
    const GRAVITY = 0.6;
    const JUMP_FORCE = -12;
    const SPEED = 6;
    const OBSTACLE_SPAWN_RATE = 1500; // ms

    // Refs for game loop to avoid closure staleness
    const gameStateRef = useRef('START');
    const scoreRef = useRef(0);
    const playerRef = useRef({ x: 50, y: 200, width: 30, height: 30, dy: 0, grounded: false });
    const obstaclesRef = useRef([]);
    const lastSpawnTimeRef = useRef(0);
    const animationFrameRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;

        const handleInput = (e) => {
            if (e.type === 'keydown' && e.code !== 'Space' && e.code !== 'ArrowUp') return;
            if (e.type === 'keydown') e.preventDefault();

            if (gameStateRef.current === 'START' || gameStateRef.current === 'GAME_OVER') {
                startGame();
            } else if (gameStateRef.current === 'PLAYING' && playerRef.current.grounded) {
                playerRef.current.dy = JUMP_FORCE;
                playerRef.current.grounded = false;
            }
        };

        window.addEventListener('keydown', handleInput);
        canvas.addEventListener('touchstart', handleInput);
        canvas.addEventListener('mousedown', handleInput);

        return () => {
            window.removeEventListener('keydown', handleInput);
            canvas.removeEventListener('touchstart', handleInput);
            canvas.removeEventListener('mousedown', handleInput);
            cancelAnimationFrame(animationFrameRef.current);
        };
    }, []);

    const startGame = () => {
        setGameState('PLAYING');
        gameStateRef.current = 'PLAYING';
        setScore(0);
        scoreRef.current = 0;
        playerRef.current = { x: 50, y: 200, width: 30, height: 30, dy: 0, grounded: false };
        obstaclesRef.current = [];
        lastSpawnTimeRef.current = performance.now();
        gameLoop();
    };

    const gameLoop = (timestamp) => {
        if (gameStateRef.current !== 'PLAYING') return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;

        // Clear canvas
        ctx.clearRect(0, 0, width, height);

        // Background (simple grid effect)
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.1)';
        ctx.lineWidth = 1;
        const time = Date.now() / 50;
        for (let i = 0; i < width; i += 40) {
            ctx.beginPath();
            ctx.moveTo((i - time % 40), 0);
            ctx.lineTo((i - time % 40), height);
            ctx.stroke();
        }
        // Horizontal lines
        for (let i = 0; i < height; i += 40) {
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(width, i);
            ctx.stroke();
        }

        // Update Player
        const player = playerRef.current;
        player.dy += GRAVITY;
        player.y += player.dy;

        // Ground collision
        if (player.y + player.height > height - 20) {
            player.y = height - 20 - player.height;
            player.dy = 0;
            player.grounded = true;
        }

        // Draw Player (Neon Box)
        ctx.fillStyle = '#06b6d4'; // Cyan
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#06b6d4';
        ctx.fillRect(player.x, player.y, player.width, player.height);
        ctx.shadowBlur = 0;

        // Update Obstacles
        if (timestamp - lastSpawnTimeRef.current > OBSTACLE_SPAWN_RATE) {
            const heightVar = Math.random() * 60;
            obstaclesRef.current.push({
                x: width,
                y: height - 50 - heightVar,
                width: 30,
                height: 30 + heightVar,
                passed: false
            });
            lastSpawnTimeRef.current = timestamp;
        }

        obstaclesRef.current.forEach((obs, index) => {
            obs.x -= SPEED;

            // Draw Obstacle
            ctx.fillStyle = '#a855f7'; // Purple
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#a855f7';
            ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
            ctx.shadowBlur = 0;

            // Collision Detection
            if (
                player.x < obs.x + obs.width &&
                player.x + player.width > obs.x &&
                player.y < obs.y + obs.height &&
                player.y + player.height > obs.y
            ) {
                gameOver();
            }

            // Score update
            if (!obs.passed && player.x > obs.x + obs.width) {
                obs.passed = true;
                scoreRef.current += 1;
                setScore(scoreRef.current);
            }
        });

        // Remove off-screen obstacles
        obstaclesRef.current = obstaclesRef.current.filter(obs => obs.x + obs.width > 0);

        // Ground Line
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, height - 20, width, 2);

        animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    const gameOver = () => {
        setGameState('GAME_OVER');
        gameStateRef.current = 'GAME_OVER';
        if (scoreRef.current > highScore) {
            setHighScore(scoreRef.current);
        }
        cancelAnimationFrame(animationFrameRef.current);
    };

    return (
        <div className="relative w-full h-full bg-black/80 rounded-2xl overflow-hidden border border-cyan-500/30">
            <canvas
                ref={canvasRef}
                width={800}
                height={400}
                className="w-full h-full object-cover"
            />

            {gameState === 'START' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-10">
                    <h2 className="text-4xl font-bold text-white mb-4 text-center">GEMINI <span className="text-cyan-400">RUNNER</span></h2>
                    <p className="text-slate-300 mb-8">Press Space or Tap to Jump</p>
                    <button onClick={startGame} className="px-8 py-3 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-full flex items-center gap-2 transition-all hover:scale-105">
                        <Play className="w-5 h-5" /> START MISSION
                    </button>
                </div>
            )}

            {gameState === 'GAME_OVER' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-10">
                    <h2 className="text-4xl font-bold text-red-500 mb-2">MISSION FAILED</h2>
                    <p className="text-white text-xl mb-6">Score: {score}</p>
                    <button onClick={startGame} className="px-8 py-3 bg-white hover:bg-slate-200 text-black font-bold rounded-full flex items-center gap-2 transition-all hover:scale-105">
                        <RotateCcw className="w-5 h-5" /> RETRY
                    </button>
                </div>
            )}

            <div className="absolute top-4 left-4 flex gap-4 pointer-events-none">
                <div className="bg-black/50 px-4 py-2 rounded-lg border border-white/10 text-white font-mono">
                    SCORE: <span className="text-cyan-400">{score}</span>
                </div>
                <div className="bg-black/50 px-4 py-2 rounded-lg border border-white/10 text-white font-mono flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-yellow-500" /> <span className="text-yellow-500">{highScore}</span>
                </div>
            </div>
        </div>
    );
};

export default GeminiRunner;
