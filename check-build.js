import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist', 'assets');
const apiKeyPart = 'sk-proj-C4AK';

if (!fs.existsSync(distDir)) {
    console.log('Dist directory not found.');
    process.exit(1);
}

const files = fs.readdirSync(distDir);
let found = false;

files.forEach(file => {
    if (file.endsWith('.js')) {
        const content = fs.readFileSync(path.join(distDir, file), 'utf-8');
        if (content.includes(apiKeyPart)) {
            console.log(`Found API key in ${file}`);
            found = true;
        }
    }
});

if (!found) {
    console.log('API key NOT found in any JS file in dist/assets.');
}
