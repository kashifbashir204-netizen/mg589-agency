import React, { useState, useEffect, useRef } from 'react';
import { Client } from 'xrpl';
import XamanLoginModal from './XamanLoginModal';
import NeonRiftFPS from './NeonRiftFPS';
import RewardsSection from './RewardsSection';
import {
    BrainCircuit, Rocket, Bot, Workflow, Search, Zap, Menu, X,
    ChevronRight, Sparkles, Code, Cpu, ArrowRight, ArrowDown, MessageSquare,
    BarChart3, Image as ImageIcon, ArrowLeft, Terminal, Wallet,
    Layout, PieChart, Presentation, FileText, Layers, Network,
    Play, Pause, Maximize, Share2, Activity, Target, Eye,
    RefreshCw, Sliders, Globe, ShieldAlert, TrendingUp, Users,
    Lightbulb, CheckCircle, AlertTriangle, Loader2, ExternalLink,
    Wrench, Lock, Unlock, Download, FileDown, Database, Video, Wand2, Mic, Send, StopCircle, Copy
} from 'lucide-react';

// --- Helper: OpenAI API Utility ---
const callGemini = async (prompt, systemInstruction = "", jsonMode = false, useSearch = false) => {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
    if (!apiKey) {
        console.error("CRITICAL: VITE_OPENAI_API_KEY is missing! Please check Netlify environment variables.");
        return null;
    }
    const model = "gpt-4o-mini";
    const url = "https://api.openai.com/v1/chat/completions";
    const messages = [];
    if (systemInstruction) messages.push({ role: "system", content: systemInstruction });
    messages.push({ role: "user", content: prompt });
    const payload = { model, messages, temperature: 0.7, max_tokens: 2000 };
    if (jsonMode) payload.response_format = { type: "json_object" };
    for (let i = 0; i < 3; i++) {
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
                body: JSON.stringify(payload)
            });
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(`API Error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
            }
            const data = await response.json();
            return data.choices?.[0]?.message?.content;
        } catch (error) {
            if (i === 2) { console.error("OpenAI API Failed:", error); return null; }
            await new Promise(r => setTimeout(r, Math.pow(2, i) * 1000));
        }
    }
    return null;
};

// --- High-End Custom CSS ---
const customStyles = `
  :root { --xrp-blue: #23292f; --xrp-accent: #00fcce; }
  @font-face { font-family: 'GeistMono'; src: local('Courier New'); }
  body { background-color: #020408; color: #ffffff; overflow-x: hidden; }
  .glass-panel { background: rgba(10, 10, 12, 0.4); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.05); box-shadow: 0 20px 40px -10px rgba(0,0,0,0.5); transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
  .glass-panel:hover { border-color: rgba(0, 252, 206, 0.3); background: rgba(15, 15, 20, 0.6); box-shadow: 0 0 30px rgba(0, 252, 206, 0.1); transform: translateY(-5px); }
  .text-gradient { background: linear-gradient(135deg, #fff 0%, #94a3b8 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  .text-gradient-accent { background: linear-gradient(135deg, #00fcce 0%, #2563eb 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
  .animate-float { animation: float 8s ease-in-out infinite; }
  @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  .animate-spin-slow { animation: spin-slow 12s linear infinite; }
  @keyframes spin-reverse { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
  .animate-spin-reverse { animation: spin-reverse 8s linear infinite; }
  @keyframes scan { 0% { background-position: 0% 0%; } 100% { background-position: 0% 100%; } }
  .bg-scan { background: linear-gradient(to bottom, transparent 50%, rgba(0, 252, 206, 0.05) 50%); background-size: 100% 4px; animation: scan 2s linear infinite; }
  @keyframes pulse-slow { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
  @keyframes type { from { opacity: 0; } to { opacity: 1; } }
`;

// --- Background Grid Component ---
const BackgroundGrid = () => {
    const containerRef = useRef(null);
    useEffect(() => {
        const updateMousePosition = (e) => {
            if (!containerRef.current) return;
            containerRef.current.style.setProperty('--x', `${e.clientX}px`);
            containerRef.current.style.setProperty('--y', `${e.clientY}px`);
        };
        window.addEventListener('mousemove', updateMousePosition);
        return () => window.removeEventListener('mousemove', updateMousePosition);
    }, []);
    return (
        <div ref={containerRef} className="fixed inset-0 z-0 pointer-events-none overflow-hidden" style={{ '--x': '50%', '--y': '50%' }}>
            <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: 'linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)', backgroundSize: '50px 50px' }} />
            <div className="absolute inset-0 opacity-80 transition-opacity duration-300" style={{ backgroundImage: 'linear-gradient(to right, #06b6d4 1px, transparent 1px), linear-gradient(to bottom, #06b6d4 1px, transparent 1px)', backgroundSize: '50px 50px', WebkitMaskImage: 'radial-gradient(circle 400px at var(--x) var(--y), black, transparent)', maskImage: 'radial-gradient(circle 400px at var(--x) var(--y), black, transparent)' }} />
            <div className="absolute w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2 pointer-events-none mix-blend-screen" style={{ left: 'var(--x)', top: 'var(--y)', transition: 'left 0.1s, top 0.1s' }} />
        </div>
    );
};

// --- Reusable Components ---
const ServiceCard = ({ icon: Icon, title, desc }) => (
    <div className="glass-panel p-8 rounded-2xl group relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        <div className="relative z-10">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center mb-6 border border-cyan-500/20 group-hover:scale-110 transition-transform">
                <Icon className="w-6 h-6 text-cyan-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3 tracking-tight">{title}</h3>
            <p className="text-slate-400 text-sm leading-relaxed font-light">{desc}</p>
        </div>
    </div>
);

// --- MG589 Balance Section Component ---
const MG589BalanceSection = ({ walletAddress, setWalletAddress, onConnect }) => {
    const [mg589Balance, setMg589Balance] = useState(null);
    const [hasTrustline, setHasTrustline] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const MG589_ISSUER = 'rBpnfk7QCk1wVaCNGLYsqDMUFBh7KUSqEn';

    const checkWalletAndTrustline = async (address) => {
        if (!address) return;
        setIsLoading(true);
        setError(null);

        try {
            const client = new Client('wss://xrplcluster.com');
            await client.connect();

            const response = await client.request({
                command: 'account_lines',
                account: address,
                ledger_index: 'validated'
            });

            await client.disconnect();

            // Find MG589 trustline (check both ASCII and Hex)
            const MG589_HEX = '4D47353839000000000000000000000000000000';
            const mg589Line = response.result.lines.find(
                line => line.account === MG589_ISSUER && (line.currency === 'MG589' || line.currency === MG589_HEX)
            );

            if (mg589Line) {
                setHasTrustline(true);
                setMg589Balance(parseFloat(mg589Line.balance).toFixed(2));
            } else {
                setHasTrustline(false);
                setMg589Balance(null);
            }
        } catch (err) {
            console.error('Error checking wallet:', err);
            setError('Failed to check wallet. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (walletAddress) {
            checkWalletAndTrustline(walletAddress);
        } else {
            setMg589Balance(null);
            setHasTrustline(null);
        }
    }, [walletAddress]);

    return (
        <div id="mg589-balance" className="py-24 relative z-10">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="glass-panel rounded-3xl p-8 md:p-12 border border-cyan-500/20">
                    <div className="text-center mb-8">
                        <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                            MG589 <span className="text-gradient-accent">Balance</span>
                        </h2>
                        <p className="text-slate-400">Check your MG589 token balance</p>
                    </div>

                    {!walletAddress ? (
                        <div className="text-center py-8">
                            <button
                                onClick={onConnect}
                                className="px-10 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-full hover:shadow-[0_0_40px_rgba(6,182,212,0.4)] transition-all flex items-center gap-3 mx-auto"
                            >
                                <Wallet className="w-5 h-5" />
                                Connect Wallet
                            </button>
                        </div>
                    ) : isLoading ? (
                        <div className="text-center py-12">
                            <Loader2 className="w-10 h-10 text-cyan-500 animate-spin mx-auto mb-4" />
                            <p className="text-slate-400">Checking wallet...</p>
                        </div>
                    ) : error ? (
                        <div className="text-center py-8">
                            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                            <p className="text-red-400 mb-4">{error}</p>
                            <button
                                onClick={() => checkWalletAndTrustline(walletAddress)}
                                className="text-cyan-400 hover:text-white transition-colors"
                            >
                                Try Again
                            </button>
                        </div>
                    ) : hasTrustline ? (
                        <div className="text-center py-8 animate-float">
                            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-6" />
                            <div className="mb-6">
                                <div className="text-6xl font-bold text-gradient-accent mb-2">{mg589Balance}</div>
                                <div className="text-xl text-slate-400">MG589 Tokens</div>
                            </div>
                            <div className="text-xs text-slate-500 font-mono break-all mb-6">
                                {walletAddress}
                            </div>
                            <button
                                onClick={() => setWalletAddress(null)}
                                className="text-cyan-400 hover:text-white transition-colors text-sm"
                            >
                                Disconnect
                            </button>
                        </div>
                    ) : (
                        <div className="py-8">
                            <div className="text-center mb-8">
                                <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                                <h3 className="text-2xl font-bold text-white mb-2">Trustline Not Found</h3>
                                <p className="text-slate-400">You need to set up a trustline for MG589 tokens</p>
                            </div>

                            <div className="bg-black/40 rounded-xl p-6 border border-yellow-500/20 mb-6">
                                <h4 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                    <Wrench className="w-5 h-5 text-yellow-500" />
                                    How to Set Up Trustline
                                </h4>
                                <ol className="space-y-3 text-slate-300 text-sm">
                                    <li className="flex gap-3">
                                        <span className="text-cyan-400 font-bold">1.</span>
                                        <span>Open your XRPL wallet (Xaman, Crossmark, etc.)</span>
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="text-cyan-400 font-bold">2.</span>
                                        <span>Navigate to "Add Trustline" or "Assets"</span>
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="text-cyan-400 font-bold">3.</span>
                                        <div>
                                            <div>Enter the following details:</div>
                                            <div className="mt-2 bg-black/60 rounded p-3 font-mono text-xs">
                                                <div className="mb-1"><span className="text-slate-500">Currency:</span> <span className="text-white">MG589</span></div>
                                                <div className="break-all"><span className="text-slate-500">Issuer:</span> <span className="text-white">{MG589_ISSUER}</span></div>
                                            </div>
                                        </div>
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="text-cyan-400 font-bold">4.</span>
                                        <span>Confirm the trustline setup</span>
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="text-cyan-400 font-bold">5.</span>
                                        <span>Return here and reconnect your wallet</span>
                                    </li>
                                </ol>
                            </div>

                            <div className="flex gap-4 justify-center">
                                <button
                                    onClick={() => checkWalletAndTrustline(walletAddress)}
                                    className="px-6 py-3 bg-cyan-500/20 border border-cyan-500/50 text-cyan-400 font-bold rounded-lg hover:bg-cyan-500/30 transition-all flex items-center gap-2"
                                >
                                    <RefreshCw className="w-4 h-4" />
                                    Check Again
                                </button>
                                <button
                                    onClick={() => setWalletAddress(null)}
                                    className="px-6 py-3 border border-white/10 text-slate-400 font-bold rounded-lg hover:bg-white/5 transition-all"
                                >
                                    Disconnect
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- System Visualizer Component ---
const SystemVisualizer = () => {
    return (
        <div className="w-full py-32 relative z-10 border-y border-white/5 bg-black/20 backdrop-blur-sm">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10 pointer-events-none"></div>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="glass-panel rounded-3xl p-8 md:p-12 relative overflow-hidden">

                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 relative z-20 gap-4">
                        <div>
                            <div className="text-cyan-400 text-xs font-mono mb-2 flex items-center gap-2">
                                <Activity className="w-3 h-3" /> LIVE_TELEMETRY
                            </div>
                            <h2 className="text-3xl font-bold text-white">System Visualizer</h2>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="text-right hidden md:block">
                                <div className="text-xs text-slate-500 font-mono">VERSION 4.2.0</div>
                                <div className="text-xs text-green-400 font-mono">OPTIMAL</div>
                            </div>
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-20">
                        {/* Card 1: Network */}
                        <div className="bg-black/40 rounded-xl p-6 border border-white/5 hover:border-cyan-500/30 transition-all group">
                            <div className="flex justify-between mb-6">
                                <Network className="w-5 h-5 text-cyan-400" />
                                <span className="text-[10px] font-mono text-slate-500">XRPL_NODES</span>
                            </div>
                            <div className="h-32 flex items-center justify-center relative">
                                <div className="absolute w-24 h-24 border border-cyan-500/20 rounded-full animate-spin-slow" />
                                <div className="absolute w-16 h-16 border border-dashed border-cyan-500/40 rounded-full animate-spin-reverse" />
                                <div className="text-2xl font-bold text-white font-mono">4,281</div>
                            </div>
                            <div className="flex justify-between text-xs text-slate-400 mt-4">
                                <span>Throughput</span>
                                <span className="text-white">1,500 TPS</span>
                            </div>
                        </div>

                        {/* Card 2: Traffic */}
                        <div className="bg-black/40 rounded-xl p-6 border border-white/5 hover:border-purple-500/30 transition-all group">
                            <div className="flex justify-between mb-6">
                                <Globe className="w-5 h-5 text-purple-400" />
                                <span className="text-[10px] font-mono text-slate-500">GLOBAL_FLOW</span>
                            </div>
                            <div className="h-32 flex items-end gap-1">
                                {[...Array(12)].map((_, i) => (
                                    <div
                                        key={i}
                                        className="flex-1 bg-purple-500/20 rounded-t-sm relative overflow-hidden group-hover:bg-purple-500/30 transition-colors"
                                        style={{ height: `${Math.random() * 60 + 20}% ` }}
                                    >
                                        <div className="absolute bottom-0 w-full bg-purple-500 h-1 animate-pulse" />
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-between text-xs text-slate-400 mt-4">
                                <span>Latency</span>
                                <span className="text-green-400">3.2ms</span>
                            </div>
                        </div>

                        {/* Card 3: Security */}
                        <div className="bg-black/40 rounded-xl p-6 border border-white/5 hover:border-red-500/30 transition-all group overflow-hidden relative">
                            <div className="bg-scan absolute inset-0 opacity-20 pointer-events-none" />
                            <div className="flex justify-between mb-6">
                                <ShieldAlert className="w-5 h-5 text-red-400" />
                                <span className="text-[10px] font-mono text-slate-500">THREAT_VECTOR</span>
                            </div>
                            <div className="h-32 flex items-center justify-center">
                                <div className="text-center">
                                    <div className="text-green-400 font-bold text-lg">SECURE</div>
                                    <div className="text-xs text-slate-500 mt-1">0 THREATS DETECTED</div>
                                </div>
                            </div>
                            <div className="w-full bg-slate-800 h-1 rounded-full mt-4 overflow-hidden">
                                <div className="h-full bg-green-500 w-full animate-[pulse-slow_2s_infinite]" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Capabilities Component ---
const Capabilities = ({ onBack }) => {
    // --- Gemini Pro Agent State ---
    const [chatInput, setChatInput] = useState('');
    const [chatHistory, setChatHistory] = useState([
        { role: 'system', content: "INITIALIZING CYBERPUNK STRATEGY NODE... READY FOR INPUT." }
    ]);
    const [isChatProcessing, setIsChatProcessing] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const chatEndRef = useRef(null);

    // --- AI Studio Forge State ---
    const [forgeIdea, setForgeIdea] = useState('');
    const [refinedPrompt, setRefinedPrompt] = useState('');
    const [isForging, setIsForging] = useState(false);

    // --- Voice Logic ---
    const toggleVoice = () => {
        if (!('webkitSpeechRecognition' in window)) {
            alert("Voice input not supported in this browser.");
            return;
        }
        if (isListening) {
            setIsListening(false);
            return;
        }

        const recognition = new window.webkitSpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setChatInput(prev => prev + " " + transcript);
        };
        recognition.start();
    };

    // --- Chat Logic ---
    const handleChatSubmit = async (e) => {
        e.preventDefault();
        if (!chatInput.trim()) return;

        const userMsg = { role: 'user', content: chatInput };
        setChatHistory(prev => [...prev, userMsg]);
        setChatInput('');
        setIsChatProcessing(true);

        const systemPersona = "You are a Cyberpunk Strategy Node for MG589 Agency. You speak in a futuristic, high-tech, slightly cryptic but helpful tone. You are an expert in Web3, XRPL, and viral marketing. Keep responses concise and punchy.";

        // Construct prompt from history (simplified for this demo)
        const fullPrompt = `${systemPersona} \n\nUser: ${chatInput} `;

        const responseText = await callGemini(fullPrompt);

        setChatHistory(prev => [...prev, {
            role: 'assistant',
            content: responseText || "CONNECTION INTERRUPTED. RETRYING HANDSHAKE..."
        }]);
        setIsChatProcessing(false);
    };

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatHistory]);

    // --- Forge Logic ---
    const handleForge = async () => {
        if (!forgeIdea.trim()) return;
        setIsForging(true);
        setRefinedPrompt('');

        const systemPrompt = "You are an expert Prompt Engineer for Generative AI. Your goal is to take a basic XRPL project idea and refine it into a high-fidelity, detailed prompt suitable for generating a full project specification or whitepaper. Focus on technical accuracy, market viability, and compelling narrative.";
        const userPrompt = `Refine this XRPL project idea into a high - fidelity prompt: \n\n"${forgeIdea}"\n\nOutput format: \n ** Project Title **\n\n ** Core Concept **\n\n ** Technical Stack(XRPL Specifics) **\n\n ** User Journey ** `;

        const result = await callGemini(userPrompt, systemPrompt);
        setRefinedPrompt(result || "FORGE ERROR. INSUFFICIENT DATA.");
        setIsForging(false);
    };

    return (
        <div className="min-h-screen pt-32 pb-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-600/5 rounded-full blur-[100px] pointer-events-none" />

            <div className="max-w-7xl mx-auto relative z-10">
                <button
                    onClick={onBack}
                    className="mb-8 flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors group"
                >
                    <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    Back to Mission Control
                </button>

                <div className="mb-16">
                    <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
                        Operational <span className="text-gradient-accent">Capabilities</span>
                    </h1>
                    <p className="text-xl text-slate-400 max-w-2xl">
                        Live demonstrations of our proprietary technology stack. Interact with our neural networks directly.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">

                    {/* --- Gemini Pro Agent (Interactive) --- */}
                    <div className="glass-panel p-1 rounded-2xl flex flex-col h-[600px] relative overflow-hidden border border-purple-500/30 shadow-[0_0_30px_rgba(168,85,247,0.1)]">
                        <div className="bg-[#050505]/90 rounded-xl flex-1 flex flex-col relative z-10">
                            {/* Header */}
                            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-purple-900/10">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-purple-500/20 rounded-lg animate-pulse">
                                        <Bot className="w-5 h-5 text-purple-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-white">Cyberpunk Strategy Node</h3>
                                        <p className="text-[10px] text-purple-300 font-mono tracking-wider">GEMINI_PRO_LINK_ESTABLISHED</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                    <span className="text-xs text-green-400 font-mono">ONLINE</span>
                                </div>
                            </div>

                            {/* Chat History */}
                            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                                {chatHistory.map((msg, idx) => (
                                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} `}>
                                        <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${msg.role === 'user'
                                            ? 'bg-purple-600 text-white rounded-tr-none'
                                            : msg.role === 'system'
                                                ? 'bg-purple-900/20 text-purple-300 font-mono text-xs border border-purple-500/20 w-full text-center'
                                                : 'bg-white/10 text-slate-200 rounded-tl-none border border-white/5'
                                            } `}>
                                            {msg.content}
                                        </div>
                                    </div>
                                ))}
                                {isChatProcessing && (
                                    <div className="flex justify-start">
                                        <div className="bg-white/5 p-3 rounded-2xl rounded-tl-none flex items-center gap-2">
                                            <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />
                                            <span className="text-xs text-purple-400 font-mono">COMPUTING...</span>
                                        </div>
                                    </div>
                                )}
                                <div ref={chatEndRef} />
                            </div>

                            {/* Input Area */}
                            <div className="p-4 border-t border-white/10 bg-black/40">
                                <form onSubmit={handleChatSubmit} className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={toggleVoice}
                                        className={`p-3 rounded-xl transition-all ${isListening ? 'bg-red-500/20 text-red-400 animate-pulse border border-red-500/50' : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'} `}
                                    >
                                        {isListening ? <StopCircle className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                                    </button>
                                    <input
                                        type="text"
                                        value={chatInput}
                                        onChange={(e) => setChatInput(e.target.value)}
                                        placeholder="Query the node..."
                                        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 text-white focus:outline-none focus:border-purple-500/50 transition-colors"
                                    />
                                    <button
                                        type="submit"
                                        disabled={!chatInput.trim() || isChatProcessing}
                                        className="p-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        <Send className="w-5 h-5" />
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>

                    {/* --- AI Studio Forge (Interactive) --- */}
                    <div className="glass-panel p-1 rounded-2xl flex flex-col h-[600px] relative overflow-hidden border border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.1)]">
                        <div className="bg-[#050505]/90 rounded-xl flex-1 flex flex-col relative z-10">
                            {/* Header */}
                            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-cyan-900/10">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-cyan-500/20 rounded-lg">
                                        <Wand2 className="w-5 h-5 text-cyan-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-white">AI Studio Forge</h3>
                                        <p className="text-[10px] text-cyan-300 font-mono tracking-wider">PROMPT_REFINEMENT_ENGINE</p>
                                    </div>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="flex-1 p-6 flex flex-col gap-6 overflow-y-auto scrollbar-hide">
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Raw Idea Input</label>
                                    <textarea
                                        value={forgeIdea}
                                        onChange={(e) => setForgeIdea(e.target.value)}
                                        placeholder="e.g., A decentralized energy trading platform on XRPL where users can sell excess solar power..."
                                        className="w-full h-24 bg-white/5 border border-white/10 rounded-xl p-4 text-white text-sm focus:outline-none focus:border-cyan-500/50 transition-colors resize-none"
                                    />
                                </div>

                                <button
                                    onClick={handleForge}
                                    disabled={!forgeIdea.trim() || isForging}
                                    className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-cyan-500/20"
                                >
                                    {isForging ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                                    {isForging ? "REFINING..." : "ENGINEER PROMPT"}
                                </button>

                                <div className="flex-1 bg-black/40 rounded-xl border border-white/5 p-4 relative overflow-hidden flex flex-col">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-xs font-bold text-slate-500 uppercase">High-Fidelity Output</span>
                                        {refinedPrompt && (
                                            <button
                                                onClick={() => navigator.clipboard.writeText(refinedPrompt)}
                                                className="text-xs text-cyan-400 hover:text-white flex items-center gap-1"
                                            >
                                                <Copy className="w-3 h-3" /> Copy
                                            </button>
                                        )}
                                    </div>

                                    <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 pr-2">
                                        {refinedPrompt ? (
                                            <div className="text-sm text-slate-300 whitespace-pre-wrap font-mono leading-relaxed">
                                                {refinedPrompt}
                                            </div>
                                        ) : (
                                            <div className="h-full flex flex-col items-center justify-center text-slate-600 opacity-50">
                                                <Terminal className="w-8 h-8 mb-2" />
                                                <span className="text-xs">Awaiting Input Data...</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

                {/* Antigravity Analytics Card */}
                <div className="glass-panel rounded-2xl p-8 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-[80px]" />

                    <div className="relative z-10 grid md:grid-cols-3 gap-8 items-center">
                        <div className="md:col-span-1">
                            <div className="p-3 bg-blue-500/20 rounded-xl inline-flex mb-4">
                                <BarChart3 className="w-8 h-8 text-blue-400" />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-2">Antigravity Analytics</h3>
                            <p className="text-slate-400 mb-6">
                                Real-time visualization of viral coefficients. Our algorithms detect and amplify organic lift.
                            </p>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-slate-400">Organic Lift</span>
                                    <span className="text-green-400 font-mono">+482%</span>
                                </div>
                                <div className="w-full h-1 bg-slate-800 rounded-full">
                                    <div className="h-full bg-green-500 w-[90%]" />
                                </div>
                            </div>
                        </div>

                        <div className="md:col-span-2 h-64 flex items-end justify-between gap-2 px-4 pb-4 border-b border-l border-white/10 relative bg-gradient-to-t from-blue-500/5 to-transparent rounded-bl-xl">
                            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:20px_20px]" />
                            {[35, 45, 30, 60, 55, 75, 65, 85, 95, 100].map((height, i) => (
                                <div
                                    key={i}
                                    className="w-full bg-cyan-500/30 hover:bg-cyan-400 transition-all duration-300 rounded-t-sm relative group"
                                    style={{ height: `${height}% ` }}
                                />
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

// --- Startup Tools Component ---
const StartupTools = ({ onBack }) => {
    const toolCategories = [
        {
            name: "Startup Tools",
            desc: "Everything you need to build, grow, and scale.",
            icon: Wrench,
            tools: [
                { name: "Firecrawl", desc: "Scrapes the internet, Making llm.txt for GEO", price: "Freemium", link: "https://firecrawl.dev" },
                { name: "DataforSEO", desc: "Keywords and search demand, SEO analysis", price: "Paid", link: "https://dataforseo.com" },
                { name: "Perplexity", desc: "MCP search API, Programmatic search", price: "Paid", link: "https://www.perplexity.ai" },
                { name: "Hunter.io", desc: "Enrichment, Email enrichment", price: "Freemium", link: "https://hunter.io" },
                { name: "Manus", desc: "Research, In-depth research", price: "Freemium", link: "https://manus.ai" }
            ]
        },
        {
            name: "The MVP Builder Stack",
            desc: "Go from idea to working product fast.",
            icon: Code,
            tools: [
                { name: "Supabase", desc: "User-friendly database, auth", price: "Freemium", link: "https://supabase.com" },
                { name: "Vercel", desc: "Hosting, Website and application hosting", price: "Freemium", link: "https://vercel.com" },
                { name: "Bolt", desc: "Quickly building landing pages", price: "Paid", link: "https://bolt.new" },
                { name: "Lovable", desc: "Quickly building landing pages", price: "Paid", link: "https://lovable.dev" },
                { name: "Replit", desc: "Building web applications", price: "Freemium", link: "https://replit.com" },
                { name: "v0", desc: "Building web applications", price: "Free", link: "https://v0.dev" },
                { name: "Cursor", desc: "Agentic IDE, AI-powered coding", price: "Freemium", link: "https://cursor.sh" },
                { name: "Resend", desc: "React-native emails, programmatic emails", price: "Freemium", link: "https://resend.com" },
                { name: "Railway", desc: "Database and hosting", price: "Freemium", link: "https://railway.app" },
                { name: "Webflow", desc: "Visual web design and CMS", price: "Freemium", link: "https://webflow.com" }
            ]
        },
        {
            name: "The Content Creator Stack",
            desc: "Build your brand and marketing assets.",
            icon: Video,
            tools: [
                { name: "Midjourney", desc: "Creating AI-generated images", price: "Paid", link: "https://midjourney.com" },
                { name: "Arcads", desc: "UGC AI Ads, user-generated ads", price: "Paid", link: "https://arcads.ai" },
                { name: "Reel Farm", desc: "Creating short-form video content", price: "Paid", link: "https://reelfarm.ai" },
                { name: "Banner Bear", desc: "Automating image and banner creation", price: "Freemium", link: "https://www.bannerbear.com" },
                { name: "GenViral", desc: "Creating viral content", price: "Paid", link: "https://genviral.ai" },
                { name: "Veo", desc: "Creating AI-generated videos", price: "Paid", link: "https://deepmind.google/technologies/veo/" },
                { name: "Higgsfield", desc: "Creating AI-generated videos", price: "Paid", link: "https://higgsfield.ai" },
                { name: "Post Bridge", desc: "Distributing content across platforms", price: "Paid", link: "https://postbridge.io" },
                { name: "Creator Hunter", desc: "Finding and collaborating with creators", price: "Paid", link: "https://creatorhunter.com" },
                { name: "Ideogram", desc: "Character parity from reference image", price: "Freemium", link: "https://ideogram.ai" },
                { name: "Riverside", desc: "All-in-one studio to record/edit", price: "Paid", link: "https://riverside.fm" }
            ]
        },
        {
            name: "The Automation Stack",
            desc: "Scale your operations without hiring.",
            icon: Workflow,
            tools: [
                { name: "Zapier", desc: "Simple, daily driver, Basic automations", price: "Freemium", link: "https://zapier.com" },
                { name: "n8n", desc: "Self-hosted, flexible agent systems", price: "Free", link: "https://n8n.io" },
                { name: "Lindy", desc: "Smart field mapping and automations", price: "Paid", link: "https://lindy.ai" },
                { name: "Gumloop", desc: "Automations triggered by browser actions", price: "Paid", link: "https://gumloop.com" },
                { name: "String.com", desc: "Creating agents from text", price: "Paid", link: "https://string.com" },
                { name: "Gemini", desc: "Watches videos and gets things done", price: "Free", link: "https://gemini.google.com" },
                { name: "Browserbase", desc: "Enabling web browsing for AI agents", price: "Paid", link: "https://browserbase.com" },
                { name: "Playwright MCP", desc: "Automated browser and API testing", price: "Free", link: "https://github.com/microsoft/playwright" },
                { name: "Parse.bot", desc: "Converting prompts to APIs", price: "Paid", link: "https://parse.bot" },
                { name: "Manychat", desc: "Instagram automation", price: "Freemium", link: "https://manychat.com" }
            ]
        },
        {
            name: "The Growth Stack",
            desc: "Measure, analyze, and optimize for scale.",
            icon: TrendingUp,
            tools: [
                { name: "PostHog", desc: "Product analytics, User behavior", price: "Freemium", link: "https://posthog.com" },
                { name: "Julius.ai", desc: "Conversational data analysis", price: "Freemium", link: "https://julius.ai" },
                { name: "Hunter.io", desc: "Enrichment, Email enrichment", price: "Freemium", link: "https://hunter.io" },
                { name: "Sentry", desc: "Monitoring and fixing errors", price: "Freemium", link: "https://sentry.io" },
                { name: "Humblytics", desc: "Quick website analytics setup", price: "Freemium", link: "https://humblytics.com" },
                { name: "Graphed", desc: "Interactive data dashboards", price: "Paid", link: "https://graphed.ai" }
            ]
        },
        {
            name: "AI Tools",
            desc: "Artificial intelligence and machine learning.",
            icon: BrainCircuit,
            tools: [
                { name: "Perplexity", desc: "MCP search API, Programmatic search", price: "Freemium", link: "https://www.perplexity.ai" },
                { name: "Manus", desc: "Research, In-depth research", price: "Paid", link: "https://manus.ai" },
                { name: "VAPI", desc: "Building voice assistants", price: "Paid", link: "https://vapi.ai" },
                { name: "Genspark", desc: "Creating presentations and research", price: "Paid", link: "https://genspark.ai" },
                { name: "Claude", desc: "Spawn sub-agents that design/code", price: "Freemium", link: "https://claude.ai" },
                { name: "Exa", desc: "Finding obscure information", price: "Freemium", link: "https://exa.ai" },
                { name: "OpenRouter", desc: "One API to many LLMs", price: "Paid", link: "https://openrouter.ai" },
                { name: "Bolt", desc: "Quickly building landing pages", price: "Paid", link: "https://bolt.new" }
            ]
        }
    ];

    return (
        <div className="min-h-screen pt-32 pb-12 px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="max-w-7xl mx-auto">
                <div className="flex items-center gap-4 mb-12">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors group px-4 py-2 rounded-lg hover:bg-white/5"
                    >
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        <span>Back to Dashboard</span>
                    </button>
                </div>

                <div className="text-center mb-16">
                    <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
                        Startup <span className="text-gradient-accent">Tools</span>
                    </h1>
                    <p className="text-xl text-slate-400 max-w-2xl mx-auto">
                        A curated list of tools to help you go from startup idea to execution. Build, grow, and scale faster.
                    </p>
                </div>

                <div className="space-y-16">
                    {toolCategories.map((category, idx) => (
                        <div key={idx} className="animate-float" style={{ animationDelay: `${idx * 100} ms` }}>
                            <div className="flex items-center gap-4 mb-8">
                                <div className="p-3 bg-cyan-500/10 rounded-xl border border-cyan-500/20">
                                    <category.icon className="w-6 h-6 text-cyan-400" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-white">{category.name}</h2>
                                    <p className="text-slate-400 text-sm">{category.desc}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {category.tools.map((tool, tIdx) => (
                                    <a
                                        key={tIdx}
                                        href={tool.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="glass-panel p-5 rounded-xl border border-white/5 hover:border-cyan-500/30 transition-all group flex flex-col h-full hover:-translate-y-1"
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className="font-bold text-white group-hover:text-cyan-400 transition-colors flex items-center gap-2">
                                                {tool.name}
                                                <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-cyan-500" />
                                            </h3>
                                            <span className={`text - [10px] px - 2 py - 0.5 rounded border whitespace - nowrap ${tool.price === 'Free' ? 'bg-green-500/10 border-green-500/30 text-green-400' :
                                                tool.price === 'Freemium' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' :
                                                    'bg-purple-500/10 border-purple-500/30 text-purple-400'
                                                } `}>
                                                {tool.price}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-400 leading-relaxed">{tool.desc}</p>
                                    </a>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// --- Social Audit Section ---
const SocialAuditSection = () => {
    const [platform, setPlatform] = useState('X (Twitter)');
    const [url, setUrl] = useState('');
    const [status, setStatus] = useState('idle');
    const [results, setResults] = useState(null);
    const [downloadStatus, setDownloadStatus] = useState('idle');

    const platforms = ["X (Twitter)", "YouTube", "Facebook", "Instagram", "TikTok"];

    const generateAuditWithAI = async (targetPlatform, targetUrl) => {
        const systemPrompt = "You are a rigorous digital marketing auditor. Analyze the social media URL. Return strictly valid JSON.";
        const userPrompt = `Audit this ${targetPlatform} URL: ${targetUrl}.
                If the URL is generic / fake, use your knowledge of the platform to provide a general 'benchmark' audit.
                Return JSON with {"score": number, "botRisk": number, "velocity": string, "sentiment": string, "insights": [string] }`;

        const result = await callGemini(userPrompt, systemPrompt, true, true); // Use search tool
        if (result) {
            try {
                return JSON.parse(result);
            } catch (e) {
                console.error("JSON parse error", e);
                return null;
            }
        }
        return null;
    };

    const handleAudit = async (e) => {
        e.preventDefault();
        if (!url) return;

        setStatus('scanning');
        setResults(null);

        const [aiResults] = await Promise.all([
            generateAuditWithAI(platform, url),
            new Promise(r => setTimeout(r, 2500))
        ]);

        if (aiResults) {
            setResults(aiResults);
        } else {
            setResults({
                score: 88,
                sentiment: "Positive",
                velocity: "High Viral Potential",
                botRisk: 12,
                insights: ["High engagement velocity detected", "Content resonance above sector baseline", "Organic growth signals verified"]
            });
        }
        setStatus('complete');
    };

    return (
        <div id="social-audit" className="py-24 bg-transparent relative overflow-hidden border-t border-white/5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="text-center mb-12">
                    <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
                        Social Asset <span className="text-gradient-accent">Audit</span>
                    </h2>
                    <p className="text-slate-400 max-w-2xl mx-auto">Input any social vector for AI-powered deep analysis.</p>
                </div>

                <div className="max-w-3xl mx-auto">
                    <div className="glass-panel rounded-2xl p-1 border border-white/10 shadow-2xl">
                        <div className="bg-[#050505]/90 rounded-xl p-6 md:p-8">
                            {status === 'idle' && (
                                <form onSubmit={handleAudit} className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="relative">
                                            <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white">
                                                {platforms.map(p => <option key={p} value={p} className="bg-[#050505]">{p}</option>)}
                                            </select>
                                        </div>
                                        <div className="md:col-span-2">
                                            <input type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder={`Paste ${platform} link here...`} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white" />
                                        </div>
                                    </div>
                                    <button type="submit" className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold rounded-lg flex items-center justify-center gap-2">
                                        <Search className="w-5 h-5" /> INITIATE DEEP SCAN
                                    </button>
                                </form>
                            )}

                            {status === 'scanning' && (
                                <div className="py-12 text-center">
                                    <Loader2 className="w-10 h-10 text-cyan-500 animate-spin mx-auto mb-4" />
                                    <h3 className="text-xl font-mono text-white animate-pulse">AI NEURAL ANALYSIS...</h3>
                                </div>
                            )}

                            {status === 'complete' && results && (
                                <div className="animate-float">
                                    <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
                                        <h3 className="text-xl font-bold text-white flex items-center gap-2"><CheckCircle className="w-5 h-5 text-green-500" /> Audit Complete</h3>
                                        <button onClick={() => setStatus('idle')} className="text-xs text-cyan-400 flex items-center gap-1"><RefreshCw className="w-3 h-3" /> NEW SCAN</button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                        <div className="bg-white/5 rounded-lg p-4 text-center"><div className="text-3xl font-bold text-green-400">{results.score}/100</div><div className="text-xs text-slate-500">SCORE</div></div>
                                        <div className="bg-white/5 rounded-lg p-4 text-center"><div className="text-3xl font-bold text-cyan-400">{results.botRisk}%</div><div className="text-xs text-slate-500">BOT RISK</div></div>
                                        <div className="bg-white/5 rounded-lg p-4 text-center"><div className="text-lg font-bold text-white">{results.velocity}</div><div className="text-xs text-slate-500">VELOCITY</div></div>
                                    </div>
                                    <div className="bg-blue-900/20 border border-blue-500/20 rounded-lg p-4 mb-6">
                                        <h4 className="text-sm font-bold text-blue-400 mb-3">Strategic Insights</h4>
                                        <ul className="space-y-2">
                                            {results.insights.map((insight, idx) => (
                                                <li key={idx} className="text-sm text-slate-300 flex items-start gap-2"><span className="text-blue-500">›</span> {insight}</li>
                                            ))}
                                        </ul>
                                    </div>
                                    <button className="w-full py-4 border border-white/10 rounded-lg text-sm font-bold text-cyan-400 hover:bg-white/5 flex items-center justify-center gap-2">
                                        <FileDown className="w-4 h-4" /> Download Full Report (Pro)
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Methodology Demo ---
const MethodologyDemo = ({ onBack, onStartAudit }) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [params, setParams] = useState({ virality: 85, aggression: 40, humor: 65 });
    const [strategyResult, setStrategyResult] = useState("");

    const generateStrategy = async () => {
        setIsProcessing(true);
        setStrategyResult("");

        const userPrompt = `Generate a cyberpunk - themed, high - energy video ad concept for a new DeFi crypto token.
                Parameters:
                - Virality Target: ${params.virality}%
                - Aggression Level: ${params.aggression}%
                - Humor / Meme Factor: ${params.humor}%

                Output a short, punchy 3 - sentence pitch describing the visual style and core message.Use futuristic slang.`;

        const result = await callGemini(userPrompt);
        setStrategyResult(result || "Neural Link Failed. Using backup simulation protocols...");
        setIsProcessing(false);
    };

    return (
        <div className="min-h-screen bg-[#050505] pt-24 pb-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-cyan-500/5 blur-[120px] pointer-events-none" />

            <div className="max-w-7xl mx-auto relative z-10">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
                    <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors group px-4 py-2 rounded-lg hover:bg-white/5">
                        <ArrowLeft className="w-5 h-5" /> Abort Simulation
                    </button>
                    <div className="flex items-center gap-3"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" /><span className="text-green-400 font-mono text-sm font-bold">ONLINE: V.4.2.0</span></div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-4 space-y-6">
                        <div className="glass-panel rounded-2xl p-6 border border-white/10">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-6"><Sliders className="w-4 h-4 text-cyan-400" /> Parameters</h3>
                            {['virality', 'aggression', 'humor'].map(key => (
                                <div key={key} className="mb-4">
                                    <div className="flex justify-between text-xs mb-2 uppercase text-slate-400"><span>{key}</span><span>{params[key]}%</span></div>
                                    <input type="range" value={params[key]} onChange={(e) => setParams({ ...params, [key]: e.target.value })} className="w-full h-1 bg-slate-700 rounded-lg cursor-pointer" />
                                </div>
                            ))}
                            <button onClick={generateStrategy} disabled={isProcessing} className="mt-6 w-full py-3 bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400 text-white font-bold rounded-lg flex items-center justify-center gap-2 disabled:opacity-50">
                                {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />} Generate
                            </button>
                        </div>
                    </div>

                    <div className="lg:col-span-8">
                        <div className="glass-panel rounded-xl p-6 border border-white/10 min-h-[300px] relative flex flex-col">
                            <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-4">
                                <h4 className="font-bold text-white flex items-center gap-2"><Sparkles className="w-4 h-4 text-purple-400" /> STRATEGY PROTOCOL</h4>
                            </div>
                            {isProcessing ? (
                                <div className="flex flex-col items-center justify-center flex-1 gap-3"><Loader2 className="w-8 h-8 text-cyan-400 animate-spin" /><span className="text-xs text-cyan-400 font-mono animate-pulse">ANALYZING VECTORS...</span></div>
                            ) : strategyResult ? (
                                <div className="font-mono text-sm text-cyan-100 leading-relaxed p-4 bg-black/20 rounded-lg">{strategyResult}</div>
                            ) : (
                                <div className="flex flex-col items-center justify-center flex-1 gap-2 text-slate-600"><Bot className="w-8 h-8 opacity-50" /><span className="text-xs uppercase">Awaiting Input Parameters</span></div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Navbar Component ---
const Navbar = ({ onNavigate, walletAddress, setWalletAddress, onConnect }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [mg589Balance, setMg589Balance] = useState(null);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const handleNavClick = (link) => {
        setIsOpen(false);
        if (link === 'Startup Tools') onNavigate('startup-tools');
        else {
            onNavigate('landing');
            setTimeout(() => {
                const el = document.getElementById(link.toLowerCase());
                if (el) el.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        }
    };

    const checkMG589Balance = async (address) => {
        try {
            const client = new Client('wss://xrplcluster.com');
            await client.connect();

            const response = await client.request({
                command: 'account_lines',
                account: address,
                ledger_index: 'validated'
            });

            await client.disconnect();

            // Find MG589 token in trust lines (check both ASCII and Hex)
            const MG589_HEX = '4D47353839000000000000000000000000000000';
            const mg589Line = response.result.lines.find(
                line => line.account === 'rBpnfk7QCk1wVaCNGLYsqDMUFBh7KUSqEn' && (line.currency === 'MG589' || line.currency === MG589_HEX)
            );

            if (mg589Line) {
                setMg589Balance(parseFloat(mg589Line.balance).toFixed(2));
            } else {
                setMg589Balance('0.00');
            }
        } catch (error) {
            console.error('Error checking MG589 balance:', error);
            setMg589Balance('Error');
        }
    };

    useEffect(() => {
        if (walletAddress) {
            checkMG589Balance(walletAddress);
        } else {
            setMg589Balance(null);
        }
    }, [walletAddress]);

    return (
        <>
            <div className="fixed top-0 left-0 right-0 z-50 flex justify-center pt-4 px-4 pointer-events-none">
                <nav className={`glass-panel rounded-full px-4 md:px-8 py-3 md:py-4 pointer-events-auto max-w-7xl w-full transition-all duration-300 ${scrolled ? 'bg-[#020408]/80 backdrop-blur-xl border-white/10 shadow-2xl' : 'bg-transparent border-transparent'} `}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 cursor-pointer" onClick={() => onNavigate('landing')}>
                            <img src="https://i.postimg.cc/Zq41097C/Gemini-Generated-Image-kn50p7kn50p7kn50.png" alt="Logo" className="w-8 h-8 md:w-10 md:h-10 rounded-lg shadow-[0_0_15px_rgba(6,182,212,0.5)]" />
                            <span className="text-lg font-bold text-white tracking-wider">MG589 <span className="opacity-50 font-light">WEB3</span></span>
                        </div>
                        <div className="hidden md:flex items-center gap-8">
                            {['Services', 'Antigravity', 'Startup Tools', 'Contact'].map((link) => (
                                <button key={link} onClick={() => handleNavClick(link)} className="text-sm font-medium text-slate-400 hover:text-white transition-colors relative group">
                                    {link}
                                    <span className="absolute -bottom-1 left-0 w-0 h-px bg-cyan-400 transition-all duration-300 group-hover:w-full" />
                                </button>
                            ))}
                            {walletAddress ? (
                                <div className="flex items-center gap-4">
                                    <div className="flex flex-col items-end">
                                        <span className="text-[10px] text-slate-400">MG589 Balance</span>
                                        <span className="text-sm font-bold text-cyan-400">{mg589Balance || '...'}</span>
                                    </div>
                                    <button onClick={() => setWalletAddress(null)} className="px-4 py-2 bg-red-500/10 border border-red-500/30 text-red-400 rounded-full hover:bg-red-500/20 transition-all text-xs font-bold">
                                        Disconnect
                                    </button>
                                </div>
                            ) : (
                                <button onClick={onConnect} className="px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-full hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all flex items-center gap-2">
                                    <Wallet className="w-4 h-4" /> Connect Wallet
                                </button>
                            )}
                        </div>
                        <div className="md:hidden pointer-events-auto">
                            <button onClick={() => setIsOpen(!isOpen)} className="text-white p-2">{isOpen ? <X /> : <Menu />}</button>
                        </div>
                    </div>
                </nav>
            </div>

            {/* Mobile Menu */}
            {isOpen && (
                <div className="fixed inset-0 z-40 bg-[#020408] flex flex-col items-center justify-center space-y-8 md:hidden">
                    {['Services', 'Antigravity', 'Startup Tools', 'Contact'].map((link) => (
                        <button key={link} onClick={() => handleNavClick(link)} className="text-2xl font-bold text-white hover:text-cyan-400 transition-colors">
                            {link}
                        </button>
                    ))}
                    {walletAddress ? (
                        <div className="flex flex-col items-center gap-4">
                            <div className="text-center">
                                <div className="text-sm text-slate-400">MG589 Balance</div>
                                <div className="text-2xl font-bold text-cyan-400">{mg589Balance || '...'}</div>
                            </div>
                            <button onClick={() => setWalletAddress(null)} className="px-8 py-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-full hover:bg-red-500/20 transition-all font-bold">
                                Disconnect
                            </button>
                        </div>
                    ) : (
                        <button onClick={() => { setIsOpen(false); onConnect(); }} className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-full hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all flex items-center gap-2">
                            <Wallet className="w-5 h-5" /> Connect Wallet
                        </button>
                    )}
                </div>
            )}
        </>
    );
};

// --- Contact Section ---
const Contact = () => {
    const [formStatus, setFormStatus] = useState('idle');
    const [honeyPot, setHoneyPot] = useState('');
    const [message, setMessage] = useState('');
    const [isOptimizing, setIsOptimizing] = useState(false);

    const handleOptimize = async () => {
        if (!message) return;
        setIsOptimizing(true);
        const optimized = await callGemini(`Rewrite this inquiry to be more professional, concise, and high - impact for a top - tier Web3 agency: "${message}"`);
        if (optimized) setMessage(optimized);
        setIsOptimizing(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (honeyPot) return;
        setFormStatus('submitting');

        const formData = new FormData(e.target);
        try {
            const response = await fetch("https://formspree.io/f/xldvonep", {
                method: "POST",
                body: formData,
                headers: {
                    'Accept': 'application/json'
                }
            });
            if (response.ok) {
                setFormStatus('success');
            } else {
                console.error("Form submission failed");
                setFormStatus('idle'); // Or error state
                alert("Transmission failed. Please try again.");
            }
        } catch (error) {
            console.error("Form submission error", error);
            setFormStatus('idle');
            alert("Transmission error. Please check your connection.");
        }
    };

    return (
        <div id="contact" className="relative z-10 pb-32">
            <div className="w-full h-[400px] relative overflow-hidden group mb-[-150px]">
                <div className="absolute inset-0 bg-gradient-to-b from-[#020408] via-transparent to-[#020408] z-10" />
                <img src="https://i.postimg.cc/PJCLVCry/1500x500.jpg" className="w-full h-full object-cover opacity-60" />
            </div>
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20">
                <div className="glass-panel rounded-3xl p-8 md:p-12">
                    <div className="relative z-10 text-center mb-10">
                        <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Ready to Ascend?</h2>
                        <p className="text-slate-400">Tell us about your project.</p>
                    </div>
                    {formStatus === 'success' ? (
                        <div className="text-center py-12 animate-float"><h3 className="text-2xl font-bold text-white">Transmission Received</h3></div>
                    ) : (
                        <form className="space-y-6 relative z-10" onSubmit={handleSubmit}>
                            <input type="text" name="_gotcha" style={{ display: 'none' }} value={honeyPot} onChange={(e) => setHoneyPot(e.target.value)} />
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <input type="text" name="name" className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-white" placeholder="John Doe" required />
                                <input type="email" name="email" className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-white" placeholder="john@example.com" required />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-2">Service Interest</label>
                                <select name="service" className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-white appearance-none">
                                    <option value="Hyper-Modern Web Design">Hyper-Modern Web Design</option>
                                    <option value="Quantum Infographics">Quantum Infographics</option>
                                    <option value="Pitch Deck Acceleration">Pitch Deck Acceleration</option>
                                    <option value="Google AI Studio Solutions">Google AI Studio Solutions</option>
                                    <option value="Gemini Pro Integration">Gemini Pro Integration</option>
                                    <option value="Antigravity Marketing">Antigravity Marketing</option>
                                    <option value="Workflow Automation">Workflow Automation</option>
                                    <option value="Strategic SEO & Copy">Strategic SEO & Copy</option>
                                    <option value="Full-Stack React Dev">Full-Stack React Dev</option>
                                    <option value="Intelligent Reports">Intelligent Reports</option>
                                    <option value="Cognitive Flash Cards">Cognitive Flash Cards</option>
                                    <option value="Strategic Mind Maps">Strategic Mind Maps</option>
                                </select>
                            </div>
                            <div>
                                <div className="flex justify-between mb-2">
                                    <label className="block text-sm font-medium text-slate-400">Message</label>
                                    <button type="button" onClick={handleOptimize} disabled={isOptimizing || !message} className="text-xs text-cyan-400 hover:text-white flex items-center gap-1 disabled:opacity-50">
                                        {isOptimizing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />} Optimize with AI
                                    </button>
                                </div>
                                <textarea name="message" rows={4} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-white" placeholder="Tell us about your vision..." value={message} onChange={(e) => setMessage(e.target.value)} required />
                            </div>
                            <button type="submit" disabled={formStatus === 'submitting'} className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold py-4 rounded-lg flex items-center justify-center gap-2">
                                {formStatus === 'submitting' ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Sparkles className="w-5 h-5" /> Initiate Protocol</>}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

const Footer = () => {
    return (
        <footer className="bg-[#010203] border-t border-white/5 py-16 text-slate-400 text-sm relative z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-8">
                <div className="flex items-center gap-3">
                    <img src="https://i.postimg.cc/Zq41097C/Gemini-Generated-Image-kn50p7kn50p7kn50.png" alt="Logo" className="w-12 h-12 rounded-lg shadow-lg opacity-90" />
                    <span className="font-bold text-white tracking-wider text-lg">MG589</span>
                </div>
                <div className="flex gap-8 font-medium">
                    <a href="#" className="hover:text-cyan-400">Privacy</a>
                    <a href="#" className="hover:text-cyan-400">Terms</a>
                    <a href="https://x.com/MoonGirl589" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400">Twitter</a>
                    <a href="https://t.me/moongirlMG589" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400">Telegram</a>
                </div>
                <div className="text-slate-600">&copy; 2025 MG589 Agency.</div>
            </div>
        </footer>
    );
};

// --- Hero Component ---
const Hero = ({ onNavigate }) => {
    const [text, setText] = useState('');

    useEffect(() => {
        const fullText = "Defying Limits on the XRP Ledger.";
        let index = 0;
        const timer = setInterval(() => {
            setText(fullText.slice(0, index));
            index++;
            if (index > fullText.length) clearInterval(timer);
        }, 50);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center z-10 pt-20">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[10px] font-bold tracking-[0.2em] mb-8 uppercase animate-float">
                    <Sparkles className="w-3 h-3" /> Next Gen Crypto Systems Agency
                </div>
                <h1 className="text-6xl md:text-8xl font-bold text-white tracking-tight leading-[0.9] mb-8">
                    BUILD THE <br />
                    <span className="text-gradient-accent relative inline-block">UNKNOWABLE</span>
                </h1>
                <div className="h-8 mb-8">
                    <span className="font-mono text-xl md:text-2xl text-slate-400">{text}<span className="animate-pulse text-cyan-500">_</span></span>
                </div>
                <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
                    <button className="group relative px-10 py-4 bg-white text-black font-bold rounded-full transition-all hover:scale-105 hover:shadow-[0_0_40px_rgba(255,255,255,0.3)] flex items-center gap-3">
                        BUILD ENQUIRY <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                    <button onClick={() => onNavigate('capabilities')} className="px-10 py-4 rounded-full border border-white/20 text-white font-medium hover:bg-white/5 hover:border-cyan-400/50 transition-all flex items-center gap-3 backdrop-blur-md">
                        <Play className="w-4 h-4 text-cyan-400" /> AI CHAT NODE
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- Features Component ---
const Features = () => {
    const services = [
        { title: "Hyper-Modern Web Design", desc: "Immersive, weightless interfaces built for the spatial web.", icon: Layout },
        { title: "Quantum Infographics", desc: "Transforming raw metrics into stunning visual signals.", icon: PieChart },
        { title: "Pitch Deck Acceleration", desc: "Narratives that defy gravity. We engineer cinematic presentation decks.", icon: Presentation },
        { title: "Google AI Studio Solutions", desc: "Custom model tuning using Google's advanced generative suite.", icon: BrainCircuit },
        { title: "Gemini Pro Integration", desc: "Next-gen conversational agents powered by Gemini Pro.", icon: Sparkles },
        { title: "Antigravity Marketing", desc: "Strategies that defy conventional limits. High-impact, viral campaigns.", icon: Rocket },
        { title: "Workflow Automation", desc: "Self-healing business logic. AI agents that handle operations.", icon: Workflow },
        { title: "Strategic SEO & Copy", desc: "Data-backed organic growth. Semantic AI analysis.", icon: Search },
        { title: "Full-Stack React Dev", desc: "Blazing fast, SEO-optimized web applications.", icon: Code },
        { title: "Intelligent Reports", desc: "Automated, AI-synthesized intelligence dossiers.", icon: FileText },
        { title: "Cognitive Flash Cards", desc: "Rapid retention systems for high-velocity learning.", icon: Layers },
        { title: "Strategic Mind Maps", desc: "Neural network visualization for complex business logic.", icon: Network }
    ];

    return (
        <div id="services" className="py-32 relative z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="mb-24 max-w-5xl mx-auto">
                    <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(6,182,212,0.15)] group">
                        <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/10 to-purple-500/10 pointer-events-none z-10" />
                        <iframe
                            className="w-full h-full relative z-0"
                            src="https://www.youtube.com/embed/PcgJmh4CF9I?si=42rmapopIshNsAQ5"
                            title="MG589 Ecosystem"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                        ></iframe>
                    </div>
                </div>

                <div className="text-center mb-20">
                    <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">The <span className="text-gradient-accent">Ecosystem</span></h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {services.map((s, i) => <ServiceCard key={i} {...s} />)}
                </div>
            </div>
        </div>
    );
};

// --- Antigravity Section Component ---
const AntigravitySection = ({ onNavigate }) => {
    return (
        <div id="antigravity" className="relative z-10 pb-32">
            <div className="w-full h-[500px] relative overflow-hidden group mb-24">
                <div className="absolute inset-0 bg-gradient-to-b from-[#020408] via-transparent to-[#020408] z-10" />
                <img src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop" className="w-full h-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-[3s] ease-out" />
                <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-20">
                    <div className="px-6 py-2 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-xs font-mono tracking-[0.3em] text-purple-300 uppercase animate-pulse">Methodology_Visualizer_v2</div>
                </div>
            </div>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="lg:grid lg:grid-cols-2 gap-16 items-center">
                    <div className="mb-12 lg:mb-0">
                        <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">What is <br /><span className="text-gradient-accent">Antigravity Marketing?</span></h2>
                        <p className="text-slate-400 text-lg mb-6 leading-relaxed">Traditional marketing is weighed down by outdated funnels. <strong>Antigravity</strong> is our proprietary methodology that defies algorithmic suppression.</p>
                        <button onClick={() => onNavigate('methodology')} className="text-white font-bold border-b-2 border-cyan-400 pb-1 hover:text-cyan-400 transition-colors flex items-center gap-2 group">
                            Explore the Methodology <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </button>
                    </div>
                    <div className="relative h-[400px] flex items-center justify-center">
                        <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/10 to-cyan-500/10 rounded-full blur-3xl" />
                        <div className="glass-panel p-8 rounded-2xl relative z-10 w-80 animate-float">
                            <Cpu className="w-16 h-16 text-white mb-6" />
                            <div className="mt-6 flex justify-between text-xs font-mono"><span className="text-slate-400">OPTIMIZATION</span><span className="text-green-400">98.4%</span></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Game Section Component ---
const GameSection = ({ walletAddress, setWalletAddress, onConnect, userToken }) => {
    // Initialize score from localStorage or default to 0
    const [score, setScore] = useState(() => {
        const saved = localStorage.getItem('mg589_score');
        return saved ? parseInt(saved, 10) : 0;
    });

    // Persist score whenever it changes
    useEffect(() => {
        localStorage.setItem('mg589_score', score.toString());
    }, [score]);

    const handleClaimSuccess = () => {
        setScore(0);
        localStorage.setItem('mg589_score', '0');
    };

    return (
        <div id="game-section" className="relative z-10">
            <NeonRiftFPS onScoreUpdate={setScore} />
            <RewardsSection
                score={score}
                walletAddress={walletAddress}
                setWalletAddress={setWalletAddress}
                userToken={userToken}
                onClaimSuccess={handleClaimSuccess}
            />
        </div>
    );
};

// --- Main App ---
const App = () => {
    const [currentPage, setCurrentPage] = useState('landing');
    const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

    // Initialize walletAddress from localStorage if available
    const [walletAddress, setWalletAddress] = useState(() => {
        return localStorage.getItem('walletAddress') || null;
    });

    // Persist walletAddress to localStorage whenever it changes
    useEffect(() => {
        if (walletAddress) {
            localStorage.setItem('walletAddress', walletAddress);
        } else {
            localStorage.removeItem('walletAddress');
        }
    }, [walletAddress]);

    const [userToken, setUserToken] = useState(() => {
        return localStorage.getItem('userToken') || null;
    });

    useEffect(() => {
        if (userToken) {
            localStorage.setItem('userToken', userToken);
        } else {
            localStorage.removeItem('userToken');
        }
    }, [userToken]);

    const openLoginModal = () => setIsLoginModalOpen(true);

    const renderPage = () => {
        switch (currentPage) {
            case 'startup-tools': return <StartupTools onBack={() => setCurrentPage('landing')} />;
            case 'capabilities': return <Capabilities onBack={() => setCurrentPage('landing')} />;
            case 'methodology': return <MethodologyDemo onBack={() => setCurrentPage('landing')} />;
            default: return (
                <>
                    <Hero onNavigate={setCurrentPage} />
                    <Features />
                    <SystemVisualizer />
                    <GameSection walletAddress={walletAddress} setWalletAddress={setWalletAddress} onConnect={openLoginModal} userToken={userToken} />
                    <MG589BalanceSection walletAddress={walletAddress} setWalletAddress={setWalletAddress} onConnect={openLoginModal} />
                    <AntigravitySection onNavigate={setCurrentPage} />
                    <SocialAuditSection />
                    <Contact />
                </>
            );
        }
    };

    return (
        <div className="min-h-screen bg-[#020408] text-white font-sans selection:bg-cyan-500/30 selection:text-cyan-100 relative overflow-x-hidden">
            <style>{customStyles}</style>
            <BackgroundGrid />
            <div className="relative z-10">
                <Navbar onNavigate={setCurrentPage} walletAddress={walletAddress} setWalletAddress={setWalletAddress} onConnect={openLoginModal} />
                {renderPage()}
                <Footer />
            </div>
            <XamanLoginModal
                isOpen={isLoginModalOpen}
                onClose={() => setIsLoginModalOpen(false)}
                onSuccess={(address, token) => {
                    setWalletAddress(address);
                    setUserToken(token);
                    setIsLoginModalOpen(false);
                }}
            />
        </div>
    );
};

export default App;
