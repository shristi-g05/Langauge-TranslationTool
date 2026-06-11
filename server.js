import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import os from 'os';

// Initialize dotenv configuration
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON body parsing
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Supported languages list
const SUPPORTED_LANGUAGES = [
  { code: 'auto', name: 'Auto Detect' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'zh', name: 'Chinese (Simplified)' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'bn', name: 'Bengali' },
  { code: 'nl', name: 'Dutch' },
  { code: 'tr', name: 'Turkish' },
  { code: 'pl', name: 'Polish' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'sv', name: 'Swedish' },
  { code: 'id', name: 'Indonesian' }
];

// Helper to check which provider is configured
function getTranslationProvider() {
  if (process.env.GOOGLE_API_KEY) {
    return 'google';
  } else if (process.env.AZURE_TRANSLATOR_KEY) {
    return 'azure';
  } else {
    return 'mymemory';
  }
}

// Log selected provider at startup
console.log(`[Translator] Using provider: ${getTranslationProvider().toUpperCase()}`);

/**
 * Route: GET /api/languages
 * Returns list of supported languages
 */
app.get('/api/languages', (req, res) => {
  res.json(SUPPORTED_LANGUAGES);
});

/**
 * Route: POST /api/translate
 * Body: { text: "...", from: "...", to: "..." }
 */
app.post('/api/translate', async (req, res) => {
  const { text, from = 'auto', to } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Text content is required for translation.' });
  }
  if (!to) {
    return res.status(400).json({ error: 'Target language (to) is required.' });
  }

  const provider = getTranslationProvider();

  try {
    let translatedText = '';
    let detectedSource = null;

    if (provider === 'google') {
      const apiKey = process.env.GOOGLE_API_KEY;
      const url = `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`;
      
      const body = {
        q: [text],
        target: to
      };
      if (from && from !== 'auto') {
        body.source = from;
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Google Translate API error');
      }

      const data = await response.json();
      translatedText = data.data.translations[0].translatedText;
      detectedSource = data.data.translations[0].detectedSourceLanguage || null;

    } else if (provider === 'azure') {
      const apiKey = process.env.AZURE_TRANSLATOR_KEY;
      const region = process.env.AZURE_TRANSLATOR_REGION || 'global';
      
      let url = `https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=${to}`;
      if (from && from !== 'auto') {
        url += `&from=${from}`;
      }

      const headers = {
        'Ocp-Apim-Subscription-Key': apiKey,
        'Content-Type': 'application/json'
      };
      if (region && region !== 'global') {
        headers['Ocp-Apim-Subscription-Region'] = region;
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify([{ Text: text }])
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Azure Translator API error');
      }

      const data = await response.json();
      translatedText = data[0].translations[0].text;
      detectedSource = data[0].detectedLanguage?.language || null;

    } else {
      // Fallback: MyMemory Translation API (Free & Keyless)
      const fromLang = from === 'auto' ? 'autodetect' : from;
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${fromLang}|${to}`;

      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error('MyMemory API request failed.');
      }

      const data = await response.json();
      
      if (data.responseStatus !== 200) {
        throw new Error(data.responseDetails || 'MyMemory translation failed');
      }

      translatedText = data.responseData.translatedText;
      
      // If we used auto, parse the match score or use the translated text
      // Note: MyMemory doesn't always explicitly return detected language code in a standard field, 
      // but responseData could contain match details. We can default detectedSource to null.
      detectedSource = null;
    }

    res.json({
      translatedText,
      from: from === 'auto' && detectedSource ? detectedSource : from,
      to,
      provider
    });

  } catch (error) {
    console.error('[Translation Error]', error);
    res.status(500).json({
      error: 'Translation failed',
      details: error.message
    });
  }
});

// Helper to find local IP address
function getLocalIpAddress() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

const localIp = getLocalIpAddress();

// Start the server on 0.0.0.0 (all interfaces) to allow local network access
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Server] Translator backend running at:`);
  console.log(`  - Local loopback:  http://127.0.0.1:${PORT}`);
  console.log(`  - Local network:   http://${localIp}:${PORT}`);
});

export default app;
