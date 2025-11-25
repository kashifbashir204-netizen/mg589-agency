import React, { useState, useEffect, useRef } from 'react';
import { Wallet, TrendingUp, Trophy, CheckCircle, Loader2 } from 'lucide-react';
import XamanLoginModal from './XamanLoginModal';
import { Client } from 'xrpl';

/**
 * RewardsSection – displays score, pending MG589 rewards and handles the
 * claim flow via Xaman. It checks for the required trustline, creates it if
 * missing, then sends a 0‑XRP claim transaction.
 */
const RewardsSection = ({ score, walletAddress, setWalletAddress, userToken, onClaimSuccess }) => {
    // UI state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [claimStatus, setClaimStatus] = useState('IDLE'); // IDLE, CHECKING_TRUSTLINE, TRUSTLINE_NEEDED, WAITING_FOR_SCAN, SUCCESS, ERROR
    const [qrUrl, setQrUrl] = useState(null);
    const [nextUrl, setNextUrl] = useState(null);
    const [payloadUuid, setPayloadUuid] = useState(null);
    const pollInterval = useRef(null);

    const PROXY_URL =
        window.location.hostname === 'localhost'
            ? 'https://moongirl589buildweb3.netlify.app/.netlify/functions/xumm-proxy'
            : '/.netlify/functions/xumm-proxy';

    // Reward calculation (1000 score = 1 MG589)
    const pendingRewards = (score / 1000).toFixed(2);

    // Constants for the MG589 token
    const MG589_ISSUER = 'rBpnfk7QCk1wVaCNGLYsqDMUFBh7KUSqEn';
    // MG589 is 5 chars, so we must use the 160-bit hex format for TrustSet
    // ASCII "MG589" -> Hex "4D47353839" -> Padded to 40 chars
    const MG589_CURRENCY = '4D47353839000000000000000000000000000000';
    const CLAIM_ADDRESS = 'rNf8TdhNsinTqTruf4qC3yDeeYLiw5JRYL';

    // ---------------------------------------------------------------------
    // Clean up any polling when the component unmounts
    // ---------------------------------------------------------------------
    useEffect(() => {
        return () => {
            if (pollInterval.current) clearInterval(pollInterval.current);
        };
    }, []);

    // -----------------------------------------------------------------
    // Check whether the connected wallet already has the MG589 trustline
    // -----------------------------------------------------------------
    const checkTrustline = async () => {
        if (!walletAddress) return false;
        try {
            const client = new Client('wss://xrplcluster.com');
            await client.connect();
            const response = await client.request({
                command: 'account_lines',
                account: walletAddress,
                ledger_index: 'validated'
            });
            await client.disconnect();

            const MG589_HEX = '4D47353839000000000000000000000000000000';
            const hasLine = response.result.lines.some(
                line => line.account === MG589_ISSUER && (line.currency === 'MG589' || line.currency === MG589_HEX)
            );
            return hasLine;
        } catch (err) {
            console.error('Error checking trustline:', err);
            return false;
        }
    };

    // ---------------------------------------------------------------------
    // Create a TrustSet payload (to add the MG589 trustline)
    // ---------------------------------------------------------------------
    const createTrustlinePayload = async () => {
        setClaimStatus('TRUSTLINE_NEEDED');
        try {
            const body = {
                txjson: {
                    TransactionType: 'TrustSet',
                    LimitAmount: {
                        currency: MG589_CURRENCY,
                        issuer: MG589_ISSUER,
                        value: '1000000000', // effectively unlimited
                    },
                },
                options: { submit: true, expire: 5 },
            };
            if (userToken) body.user_token = userToken;

            const response = await fetch(PROXY_URL, {
                method: 'POST',
                body: JSON.stringify({
                    path: 'payload',
                    method: 'POST',
                    body: body,
                }),
            });
            const data = await response.json();
            console.log('Trustline Payload Response:', JSON.stringify(data, null, 2)); // Debug log

            if (data.refs && data.refs.qr_png) {
                setQrUrl(data.refs.qr_png);
                setNextUrl(data.next?.always || null);
                setPayloadUuid(data.uuid);
                startPolling(data.uuid, 'TRUSTLINE_SUCCESS');
            } else if (data.pushed) {
                console.log('Trustline request pushed to device');
                setPayloadUuid(data.uuid);
                startPolling(data.uuid, 'TRUSTLINE_SUCCESS');
            } else {
                console.error('Unexpected trustline payload response:', JSON.stringify(data, null, 2));
                setClaimStatus('ERROR');
            }
        } catch (err) {
            console.error('Trustline payload error:', err);
            setClaimStatus('ERROR');
        }
    };

    // ---------------------------------------------------------------------
    // Create the claim transaction payload (0‑XRP payment with memo)
    // ---------------------------------------------------------------------
    const createClaimPayload = async () => {
        setClaimStatus('WAITING_FOR_SCAN');
        try {
            const body = {
                txjson: {
                    TransactionType: 'Payment',
                    Destination: CLAIM_ADDRESS,
                    Amount: '1', // 1 drop signals the claim
                    Memos: [
                        {
                            Memo: {
                                MemoData: Array.from(new TextEncoder().encode(`CLAIM:${pendingRewards}`))
                                    .map(b => b.toString(16).padStart(2, '0'))
                                    .join('')
                                    .toUpperCase(),
                            },
                        },
                    ],
                },
                options: { submit: true, expire: 5 },
            };
            if (userToken) body.user_token = userToken;

            const response = await fetch(PROXY_URL, {
                method: 'POST',
                body: JSON.stringify({
                    path: 'payload',
                    method: 'POST',
                    body: body,
                }),
            });
            const data = await response.json();
            console.log('Claim Payload Response:', JSON.stringify(data, null, 2)); // Debug log

            if (data.refs && data.refs.qr_png) {
                setQrUrl(data.refs.qr_png);
                setNextUrl(data.next?.always || null);
                setPayloadUuid(data.uuid);
                startPolling(data.uuid, 'SUCCESS');
            } else if (data.pushed) {
                console.log('Request pushed to device');
                setPayloadUuid(data.uuid);
                startPolling(data.uuid, 'SUCCESS');
            } else {
                console.error('Unexpected claim payload response', data);
                setClaimStatus('ERROR');
            }
        } catch (err) {
            console.error('Claim payload error:', err);
            setClaimStatus('ERROR');
        }
    };

    // ---------------------------------------------------------------------
    // Poll a Xumm payload until it is signed/resolved (or expires)
    // ---------------------------------------------------------------------
    const startPolling = (uuid, successStatus) => {
        if (pollInterval.current) clearInterval(pollInterval.current);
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
                if (data.meta && data.meta.resolved) {
                    clearInterval(pollInterval.current);
                    if (data.meta.signed) {
                        if (successStatus === 'TRUSTLINE_SUCCESS') {
                            // Trustline established – move straight to claim
                            createClaimPayload();
                        } else {
                            setClaimStatus('SUCCESS');
                            setQrUrl(null);
                            if (onClaimSuccess) onClaimSuccess();
                        }
                    } else {
                        setClaimStatus('ERROR');
                    }
                } else if (data.meta && data.meta.expired) {
                    clearInterval(pollInterval.current);
                    setClaimStatus('ERROR');
                }
            } catch (err) {
                console.error('Polling error:', err);
                // Keep polling – optionally you could set a retry limit.
            }
        }, 3000);
    };

    // ---------------------------------------------------------------------
    // Main entry point when the user clicks the CLAIM button
    // ---------------------------------------------------------------------
    const handleClaim = async () => {
        if (!walletAddress) {
            setIsModalOpen(true);
            return;
        }
        setClaimStatus('IDLE');
        const hasTrustline = await checkTrustline();
        if (!hasTrustline) {
            await createTrustlinePayload();
        } else {
            await createClaimPayload();
        }
    };

    // ---------------------------------------------------------------------
    // Render UI
    // ---------------------------------------------------------------------
    return (
        <div className="mt-8 glass-panel rounded-2xl p-6 border border-cyan-500/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

            <div className="flex flex-col md:flex-row justify-between items-center gap-8 relative z-10">
                {/* Left side – score & pending rewards */}
                <div className="flex-1 w-full">
                    <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-yellow-500" /> MISSION REWARDS
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-black/40 rounded-xl p-4 border border-white/10">
                            <div className="text-slate-400 text-xs font-mono mb-1">CURRENT SCORE</div>
                            <div className="text-2xl font-bold text-white">{score}</div>
                        </div>
                        <div className="bg-black/40 rounded-xl p-4 border border-cyan-500/30 relative overflow-hidden group">
                            <div className="absolute inset-0 bg-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="text-cyan-400 text-xs font-mono mb-1">PENDING MG589</div>
                            <div className="text-2xl font-bold text-cyan-400">{pendingRewards}</div>
                        </div>
                    </div>
                </div>

                {/* Right side – claim button / status */}
                <div className="flex-1 w-full flex flex-col items-center md:items-end">
                    <div className="w-full max-w-xs">
                        {/* Wallet address display */}
                        {walletAddress && (
                            <div className="flex items-center justify-between text-xs text-slate-500 font-mono mb-2">
                                <span>WALLET CONNECTED</span>
                                <span className="text-cyan-400">
                                    {walletAddress.slice(0, 4)}...{walletAddress.slice(-4)}
                                </span>
                            </div>
                        )}

                        {/* Main button */}
                        {(claimStatus === 'IDLE' || claimStatus === 'ERROR') && (
                            <button
                                onClick={!walletAddress ? () => setIsModalOpen(true) : handleClaim}
                                disabled={!!walletAddress && score === 0}
                                className={`w-full py-3 font-bold rounded-lg flex items-center justify-center gap-2 transition-all ${!walletAddress || score > 0
                                    ? 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                                    : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                                    }`}
                            >
                                {!walletAddress ? <Wallet className="w-5 h-5" /> : <TrendingUp className="w-5 h-5" />}
                                {!walletAddress ? 'CONNECT TO CLAIM' : `CLAIM ${pendingRewards} MG589`}
                            </button>
                        )}

                        {/* Loading trustline check */}
                        {claimStatus === 'CHECKING_TRUSTLINE' && (
                            <div className="w-full py-3 bg-slate-800 text-cyan-400 font-bold rounded-lg flex items-center justify-center gap-2">
                                <Loader2 className="w-5 h-5 animate-spin" /> CHECKING TRUSTLINE…
                            </div>
                        )}

                        {/* QR code for trustline or claim */}
                        {(claimStatus === 'TRUSTLINE_NEEDED' || claimStatus === 'WAITING_FOR_SCAN') && qrUrl && (
                            <div className="bg-white p-4 rounded-lg shadow-lg flex flex-col items-center">
                                <p className="text-black font-bold mb-2 text-sm text-center">
                                    {claimStatus === 'TRUSTLINE_NEEDED' ? 'Sign Trustline Transaction' : 'Sign Claim Transaction'}
                                </p>
                                <img src={qrUrl} alt="Xaman QR" className="w-40 h-40 mb-2" />
                                <p className="text-xs text-slate-500 mb-2 text-center">
                                    Scan with Xaman to authorize<br />
                                    {claimStatus === 'TRUSTLINE_NEEDED' ? 'Trustline Setup' : 'Reward Claim'}
                                </p>
                                {nextUrl && (
                                    <a
                                        href={nextUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-cyan-600 text-xs font-bold hover:underline md:hidden"
                                    >
                                        Open in Xaman App
                                    </a>
                                )}
                            </div>
                        )}

                        {/* Success message */}
                        {claimStatus === 'SUCCESS' && (
                            <div className="w-full py-3 bg-green-500/20 border border-green-500/50 text-green-400 font-bold rounded-lg flex items-center justify-center gap-2">
                                <CheckCircle className="w-5 h-5" /> CLAIM SUBMITTED!
                            </div>
                        )}

                        {/* Generic error */}
                        {claimStatus === 'ERROR' && (
                            <p className="text-red-400 text-xs text-center mt-2">
                                Action failed or was cancelled. Please try again.
                            </p>
                        )}
                    </div>

                    {/* Prompt to connect wallet if none */}
                    {!walletAddress && (
                        <p className="text-slate-400 text-xs text-center mt-2">
                            Connect Xaman Wallet to receive rewards
                        </p>
                    )}
                </div>
            </div>

            {/* Login Modal */}
            <XamanLoginModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={(address) => {
                    setWalletAddress(address);
                    setIsModalOpen(false);
                }}
            />
        </div>
    );
};

export default RewardsSection;
