import { Client, Wallet, xrpToDrops } from 'xrpl';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// --- Configuration ---
const CLAIM_ADDRESS = 'rNf8TdhNsinTqTruf4qC3yDeeYLiw5JRYL';
const MG589_ISSUER = 'rBpnfk7QCk1wVaCNGLYsqDMUFBh7KUSqEn';
const MG589_CURRENCY_HEX = '4D47353839000000000000000000000000000000'; // MG589
const PROCESSED_FILE = path.join(__dirname, 'processed_claims.json');

// --- Load Environment Variables (.env.local) ---
const loadEnv = () => {
    const envPath = path.join(__dirname, '.env.local');
    if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf-8');
        content.split('\n').forEach(line => {
            const [key, value] = line.split('=');
            if (key && value) {
                process.env[key.trim()] = value.trim();
            }
        });
    }
};
loadEnv();

const ISSUER_SECRET = process.env.MG589_ISSUER_SECRET;

if (!ISSUER_SECRET) {
    console.error('CRITICAL ERROR: MG589_ISSUER_SECRET is missing from .env.local');
    console.error('Please add it: MG589_ISSUER_SECRET=sEd...');
    process.exit(1);
}

// --- Persistence (Processed Claims) ---
let processedClaims = new Set();
if (fs.existsSync(PROCESSED_FILE)) {
    try {
        const data = JSON.parse(fs.readFileSync(PROCESSED_FILE, 'utf-8'));
        processedClaims = new Set(data);
    } catch (e) {
        console.error('Error reading processed_claims.json:', e);
    }
}

const saveProcessedClaim = (txHash) => {
    processedClaims.add(txHash);
    fs.writeFileSync(PROCESSED_FILE, JSON.stringify([...processedClaims], null, 2));
};

// --- XRPL Client ---
const client = new Client('wss://xrplcluster.com');

const main = async () => {
    try {
        console.log('Connecting to XRPL...');
        await client.connect();
        console.log('Connected!');

        const wallet = Wallet.fromSeed(ISSUER_SECRET);
        console.log(`Processor Wallet: ${wallet.address}`);

        // 1. Process Historical Claims
        console.log('Checking historical claims...');
        await processHistory(wallet);

        // 2. Listen for New Claims
        console.log(`Listening for new claims to ${CLAIM_ADDRESS}...`);
        await client.request({
            command: 'subscribe',
            accounts: [CLAIM_ADDRESS]
        });
    }
};

const processHistory = async (wallet) => {
    let marker = undefined;
    let hasMore = true;

    while (hasMore) {
        const response = await client.request({
            command: 'account_tx',
            account: CLAIM_ADDRESS,
            limit: 20,
            marker: marker
        });

        const txs = response.result.transactions;
        for (const tx of txs) {
            // Handle different response structures (tx vs transaction)
            const transaction = tx.tx || tx.transaction;
            if (tx.validated && transaction && transaction.TransactionType === 'Payment') {
                await processClaim(transaction, tx.meta, wallet, true);
            }
        }

        marker = response.result.marker;
        hasMore = !!marker;
    }
    console.log('Historical check complete.');
};

const processClaim = async (tx, meta, wallet, isHistorical = false) => {
    const txHash = tx.hash;

    if (processedClaims.has(txHash)) {
        if (!isHistorical) console.log(`Skipping already processed claim: ${txHash}`);
        return;
    }

    // Validation: Must be 1 drop XRP payment
    if (tx.Amount !== '1') {
        // console.log(`Ignored non-claim payment (Amount: ${tx.Amount})`);
        return;
    }

    // Parse Memo for Reward Amount
    let rewardAmount = 0;
    try {
        if (tx.Memos && tx.Memos.length > 0) {
            const memoData = tx.Memos[0].Memo.MemoData;
            const decoded = Buffer.from(memoData, 'hex').toString('utf-8'); // "CLAIM:1.50"
            if (decoded.startsWith('CLAIM:')) {
                rewardAmount = parseFloat(decoded.split(':')[1]);
            }
        }
    } catch (e) {
        console.error('Error parsing memo:', e);
        return;
    }

    if (!rewardAmount || rewardAmount <= 0) {
        console.log(`Invalid claim amount in memo: ${txHash}`);
        return;
    }

    console.log(`Processing Claim: ${rewardAmount} MG589 from ${tx.Account} (Tx: ${txHash})`);

    // Send MG589 Reward
    try {
        const payment = {
            TransactionType: 'Payment',
            Account: wallet.address,
            Destination: tx.Account,
            Amount: {
                currency: MG589_CURRENCY_HEX,
                issuer: MG589_ISSUER,
                value: rewardAmount.toString()
            },
            Memos: [
                {
                    Memo: {
                        MemoData: Buffer.from(`MG589 Reward for Claim ${txHash}`).toString('hex')
                    }
                }
            ]
        };

        const prepared = await client.autofill(payment);
        const signed = wallet.sign(prepared);
        const result = await client.submitAndWait(signed.tx_blob);

        if (result.result.meta.TransactionResult === 'tesSUCCESS') {
            console.log(`✅ Sent ${rewardAmount} MG589 to ${tx.Account}`);
            saveProcessedClaim(txHash);
        } else {
            console.error(`❌ Failed to send reward: ${result.result.meta.TransactionResult}`);
        }

    } catch (err) {
        console.error(`❌ Error sending reward:`, err);
    }
};

main();
