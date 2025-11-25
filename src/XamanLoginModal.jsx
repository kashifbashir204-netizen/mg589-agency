import React, { useState, useEffect, useRef } from 'react';
import { Wallet, X, Loader2, RefreshCw } from 'lucide-react';

/**
 * XamanLoginModal – handles the Xaman QR‑code sign‑in flow.
 *
 * It creates a SignIn payload via the Netlify proxy, shows the QR code,
 * polls the payload until the user signs (meta.signed) or the payload
 * resolves (meta.resolved). When the payload resolves we obtain the XRPL
 * account address and call `onSuccess(address)`.
 */
const XamanLoginModal = ({ isOpen, onClose, onSuccess }) => {
    // UI state
    const [qrUrl, setQrUrl] = useState(null);
    const [nextUrl, setNextUrl] = useState(null);
    const [status, setStatus] = useState('loading'); // loading | waiting | success | error | expired
    const [errorMessage, setErrorMessage] = useState('');
    const [payloadUuid, setPayloadUuid] = useState(null);
    const pollInterval = useRef(null);

    // Netlify proxy – use production URL when running locally to avoid CORS issues
    const PROXY_URL =
        window.location.hostname === 'localhost'
            ? 'https://moongirl589buildweb3.netlify.app/.netlify/functions/xumm-proxy'
            : '/.netlify/functions/xumm-proxy';

    // ---------------------------------------------------------------------
    // Lifecycle: create payload when modal opens, clean up when it closes
    // ---------------------------------------------------------------------
    useEffect(() => {
        if (isOpen) {
            createPayload();
        } else {
            cleanup();
        }
        // Cleanup on unmount as well
        return () => cleanup();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    const cleanup = () => {
        if (pollInterval.current) clearInterval(pollInterval.current);
        setQrUrl(null);
        setNextUrl(null);
        setPayloadUuid(null);
        setStatus('loading');
        setErrorMessage('');
    };

    // ---------------------------------------------------------------------
    // Create the Xaman SignIn payload via the Netlify proxy
    // ---------------------------------------------------------------------
    const createPayload = async () => {
        setStatus('loading');
        setErrorMessage('');
        try {
            console.log('Creating Xaman payload via:', PROXY_URL);
            const response = await fetch(PROXY_URL, {
                method: 'POST',
                body: JSON.stringify({
                    path: 'payload',
                    method: 'POST',
                    body: {
                        txjson: { TransactionType: 'SignIn' },
                        options: { submit: false, expire: 5 }, // expire in 5 minutes
                    },
                }),
            });

            console.log('Proxy response status:', response.status);
            const data = await response.json();
            console.log('Proxy response data:', data);

            if (data.error) {
                setErrorMessage(data.error || 'API error');
                setStatus('error');
                return;
            }

            if (data.refs && data.refs.qr_png) {
                setQrUrl(data.refs.qr_png);
                setNextUrl(data.next?.always || null);
                setPayloadUuid(data.uuid);
                setStatus('waiting');
                startPolling(data.uuid);
            } else {
                setErrorMessage('Unexpected response from Xaman API');
                setStatus('error');
            }
        } catch (err) {
            console.error('Xaman payload creation error:', err);
            setErrorMessage(err.message || 'Network error');
            setStatus('error');
        }
    };

    // ---------------------------------------------------------------------
    // Poll the payload until it is signed or resolved (or expires)
    // ---------------------------------------------------------------------
    const startPolling = (uuid) => {
        pollInterval.current = setInterval(async () => {
            try {
                const response = await fetch(PROXY_URL, {
                    method: 'POST',
                    body: JSON.stringify({
                        path: `payload/${uuid}`,
                        method: 'GET',
                    }),
                });
                const data = await response.json();

                // Xaman returns meta.signed when the user has scanned & approved.
                // meta.resolved is the final state (including the account address).
                if (data.meta && (data.meta.signed || data.meta.resolved)) {
                    clearInterval(pollInterval.current);
                    const account = data.response?.account || null;
                    const userToken = data.response?.user_token || null;
                    setStatus('success');
                    // Give the UI a tiny moment before closing
                    setTimeout(() => {
                        if (account) onSuccess(account, userToken);
                        onClose();
                    }, 500);
                } else if (data.meta && data.meta.expired) {
                    clearInterval(pollInterval.current);
                    setStatus('expired');
                }
            } catch (err) {
                console.error('Polling error:', err);
                // Keep polling – optionally you could set a retry limit.
                setErrorMessage('Polling failed, retrying...');
            }
        }, 3000);
    };

    // ---------------------------------------------------------------------
    // Render UI
    // ---------------------------------------------------------------------
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-50 pointer-events-auto">
            <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl p-8 w-full max-w-md mx-4 relative shadow-[0_0_50px_rgba(6,182,212,0.2)]">
                {/* Close button */}
                <button
                    className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
                    onClick={onClose}
                >
                    <X className="w-6 h-6" />
                </button>

                {/* Header */}
                <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-white mb-2">Connect Xaman</h2>
                    <p className="text-slate-400 text-sm">Scan the QR code with your Xaman Wallet</p>
                </div>

                {/* Main content */}
                <div className="flex flex-col items-center justify-center min-h-[250px] bg-black/40 rounded-xl border border-white/10 p-6 mb-6">
                    {/* Loading */}
                    {status === 'loading' && (
                        <div className="flex flex-col items-center gap-4 text-cyan-400">
                            <Loader2 className="w-10 h-10 animate-spin" />
                            <span className="text-sm font-mono animate-pulse">INITIALIZING...</span>
                        </div>
                    )}

                    {/* QR code waiting */}
                    {status === 'waiting' && qrUrl && (
                        <>
                            <img src={qrUrl} alt="Xaman QR" className="w-48 h-48 rounded-lg shadow-lg mb-4" />
                            <p className="text-xs text-slate-500 font-mono">Waiting for scan…</p>
                            {nextUrl && (
                                <a
                                    href={nextUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-4 text-cyan-400 text-sm hover:underline md:hidden"
                                >
                                    Open in Xaman App
                                </a>
                            )}
                        </>
                    )}

                    {/* Success */}
                    {status === 'success' && (
                        <div className="flex flex-col items-center gap-4 text-green-400">
                            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center border border-green-500/50">
                                <Wallet className="w-8 h-8" />
                            </div>
                            <span className="text-lg font-bold">CONNECTED</span>
                        </div>
                    )}

                    {/* Error */}
                    {status === 'error' && (
                        <div className="flex flex-col items-center gap-4 text-red-400">
                            <span className="text-sm font-bold">Connection Failed</span>
                            {errorMessage && (
                                <p className="text-xs text-slate-400 font-mono text-center max-w-xs break-words">
                                    {errorMessage}
                                </p>
                            )}
                            <button
                                onClick={createPayload}
                                className="flex items-center gap-2 px-4 py-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors text-white text-sm"
                            >
                                <RefreshCw className="w-4 h-4" /> Retry
                            </button>
                        </div>
                    )}

                    {/* Expired */}
                    {status === 'expired' && (
                        <div className="flex flex-col items-center gap-4 text-yellow-400">
                            <span className="text-sm">QR Code Expired</span>
                            <button
                                onClick={createPayload}
                                className="flex items-center gap-2 px-4 py-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors text-white text-sm"
                            >
                                <RefreshCw className="w-4 h-4" /> Refresh QR
                            </button>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="text-center">
                    <p className="text-xs text-slate-500">
                        Don't have Xaman?{' '}
                        <a
                            href="https://xaman.app/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-cyan-400 hover:text-white transition-colors"
                        >
                            Download here
                        </a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default XamanLoginModal;
