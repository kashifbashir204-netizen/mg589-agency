// Simple CORS proxy for Xumm API
// This file can be deployed to Netlify Functions to bypass CORS

exports.handler = async (event) => {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
            },
            body: ''
        };
    }

    const { path, method, body } = JSON.parse(event.body || '{}');

    const API_KEY = '888d0d56-2375-4f55-8ce9-35e0d06c4704';
    const API_SECRET = '0c768717-638c-4f72-a40a-1742071ed09f';

    try {
        const response = await fetch(`https://xumm.app/api/v1/platform/${path}`, {
            method: method || 'GET',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': API_KEY,
                'X-API-Secret': API_SECRET
            },
            body: body ? JSON.stringify(body) : undefined
        });

        const data = await response.json();

        // Log for debugging
        console.log('Xumm API Response:', { status: response.status, data });

        return {
            statusCode: response.ok ? 200 : response.status,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        };
    } catch (error) {
        console.error('Xumm Proxy Error:', error);
        return {
            statusCode: 500,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ error: error.message, details: 'Xumm API request failed' })
        };
    }
};
