const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');
const REVIEWS_FILE = path.join(DATA_DIR, 'reviews.json');
const WHATSAPP_NUMBER = '917888750806';

// Lightweight .env loader (no external dependencies)
function loadEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}
loadEnv();

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '127.0.0.1';
const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY || '';
const GOOGLE_PLACE_ID = process.env.GOOGLE_PLACE_ID || '';
const GOOGLE_PLACE_QUERY = process.env.GOOGLE_PLACE_QUERY || 'Mission Fitness Gym Palm City Kohara Ludhiana';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// 10-minute in-memory cache for Google Places API responses
const CACHE_TTL_MS = 10 * 60 * 1000;
let googlePlaceCache = { expiresAt: 0, data: null };

const DEFAULT_LOCAL_GALLERY = [
  {
    id: 'strength-1',
    category: 'strength',
    tag: 'Strength Zone',
    title: 'Power Racks & Calibrated Barbells',
    caption: 'Heavy-duty squat stations and Olympic lifting platforms.',
    url: 'https://images.unsplash.com/photo-1623874106686-5be2b325c8f1?auto=format&fit=crop&w=1400&q=80',
    source: 'curated'
  },
  {
    id: 'strength-2',
    category: 'strength',
    tag: 'Free Weights',
    title: 'Organized Dumbbell & Plate Wall',
    caption: 'Complete range of rubber-coated dumbbells for progressive overload.',
    url: 'https://images.unsplash.com/photo-1590487988256-9ed24133863e?auto=format&fit=crop&w=1400&q=80',
    source: 'curated'
  },
  {
    id: 'cardio-1',
    category: 'cardio',
    tag: 'Cardio Deck',
    title: 'Commercial Treadmills & Conditioning',
    caption: 'Dedicated endurance zone for fat loss and cardiovascular stamina.',
    url: 'https://images.unsplash.com/photo-1775993167571-cd1ff4cadada?auto=format&fit=crop&w=1400&q=80',
    source: 'curated'
  },
  {
    id: 'functional-1',
    category: 'functional',
    tag: 'Functional Turf',
    title: 'Battle Ropes & Athletic Conditioning',
    caption: 'High-intensity conditioning tools for explosive strength and core.',
    url: 'https://plus.unsplash.com/premium_photo-1661301057249-bd008eebd06a?auto=format&fit=crop&w=1400&q=80',
    source: 'curated'
  },
  {
    id: 'machines-1',
    category: 'strength',
    tag: 'Hygiene & Layout',
    title: 'Plate-Loaded Biomechanic Machines',
    caption: 'Spacious, sanitized training floor with zero cramped aisles.',
    url: 'https://images.unsplash.com/photo-1778828494354-9b717d36dc99?auto=format&fit=crop&w=1400&q=80',
    source: 'curated'
  },
  {
    id: 'strength-3',
    category: 'strength',
    tag: 'Barbell Zone',
    title: 'Deadlift & Compound Lifting Floor',
    caption: 'Dedicated platforms for squats, deadlifts, and heavy barbell work.',
    url: 'https://images.unsplash.com/photo-1605296867724-fa87a8ef53fd?auto=format&fit=crop&w=1400&q=80',
    source: 'curated'
  },
  {
    id: 'strength-4',
    category: 'google-maps',
    tag: 'Dumbbell Rack',
    title: 'Full Dumbbell Progression Lineup',
    caption: '2.5 kg to 50 kg dumbbells racked cleanly for every split.',
    url: 'https://images.unsplash.com/photo-1775993699105-4d18bcac7e54?auto=format&fit=crop&w=1400&q=80',
    source: 'curated'
  },
  {
    id: 'functional-2',
    category: 'functional',
    tag: 'Kettlebell & Core',
    title: 'Kettlebell Conditioning Station',
    caption: 'Functional strength, mobility, and high-calorie burn circuits.',
    url: 'https://plus.unsplash.com/premium_photo-1671028546491-f70b21a32cc2?auto=format&fit=crop&w=1400&q=80',
    source: 'curated'
  },
  {
    id: 'cardio-2',
    category: 'cardio',
    tag: 'HIIT & Stamina',
    title: 'High-Intensity Battle Rope Zone',
    caption: 'Metabolic conditioning equipment for fat loss and athletic endurance.',
    url: 'https://plus.unsplash.com/premium_photo-1682096753944-875d4f37c8d4?auto=format&fit=crop&w=1400&q=80',
    source: 'curated'
  }
];

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

async function readJsonArray(filePath) {
  try {
    const raw = await fsp.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function appendJsonArray(filePath, item) {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  const items = await readJsonArray(filePath);
  items.unshift(item);
  await fsp.writeFile(filePath, JSON.stringify(items, null, 2), 'utf8');
}

function readRequestBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function buildWhatsAppUrl({ fullName, phone, goal, batch }) {
  const message = [
    'Hi Mission Fitness Gym (Palm City, Kohara)!',
    'I would like to claim my Free Trial Pass:',
    `• Name: ${fullName}`,
    `• Phone: ${phone}`,
    `• Fitness Goal: ${goal}`,
    `• Preferred Batch: ${batch}`
  ].join('\n');
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

let resolvedPlaceId = GOOGLE_PLACE_ID;

async function resolveGooglePlaceId() {
  if (resolvedPlaceId) return resolvedPlaceId;
  if (!GOOGLE_PLACES_API_KEY) return null;

  const searchRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
      'X-Goog-FieldMask': 'places.id,places.displayName'
    },
    body: JSON.stringify({ textQuery: GOOGLE_PLACE_QUERY })
  });

  if (!searchRes.ok) {
    const errText = await searchRes.text();
    throw new Error(`Google Places Text Search error (${searchRes.status}): ${errText}`);
  }

  const searchData = await searchRes.json();
  const firstPlaceId = searchData.places?.[0]?.id || null;
  if (firstPlaceId) {
    resolvedPlaceId = firstPlaceId;
  }
  return resolvedPlaceId;
}

async function fetchGooglePlaceDetails() {
  if (!GOOGLE_PLACES_API_KEY) {
    return null;
  }
  const now = Date.now();
  if (googlePlaceCache.data && now < googlePlaceCache.expiresAt) {
    return googlePlaceCache.data;
  }

  const placeId = await resolveGooglePlaceId();
  if (!placeId) {
    throw new Error('Could not find a matching Google Maps Place ID.');
  }

  const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
  const response = await fetch(endpoint, {
    headers: {
      'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
      'X-Goog-FieldMask': 'displayName,rating,userRatingCount,reviews,photos,googleMapsUri'
    }
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Places API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  googlePlaceCache = {
    expiresAt: now + CACHE_TTL_MS,
    data
  };
  return data;
}

async function handleApi(req, res, url) {
  const pathname = url.pathname;

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      service: 'mission-fitness-gym',
      googlePlacesConfigured: Boolean(GOOGLE_PLACES_API_KEY),
      timestamp: new Date().toISOString()
    });
  }

  // Real-time Google Reviews + local verified member reviews fallback
  if (req.method === 'GET' && pathname === '/api/reviews') {
    if (GOOGLE_PLACES_API_KEY) {
      try {
        const place = await fetchGooglePlaceDetails();
        const reviews = (place.reviews || []).map((r, idx) => ({
          id: `google-${idx}`,
          author: r.authorAttribution?.displayName || 'Google Reviewer',
          authorPhoto: r.authorAttribution?.photoUri || null,
          rating: r.rating || 5,
          text: r.text?.text || '',
          relativeTime: r.relativePublishTimeDescription || 'Recently',
          source: 'google'
        }));
        return sendJson(res, 200, {
          source: 'google',
          googleConfigured: true,
          rating: place.rating || null,
          userRatingCount: place.userRatingCount || reviews.length,
          googleMapsUri: place.googleMapsUri || null,
          reviews
        });
      } catch (err) {
        console.error('Failed to fetch Google reviews:', err.message);
        return sendJson(res, 502, {
          source: 'error',
          googleConfigured: true,
          error: 'Unable to fetch live Google reviews right now.',
          reviews: []
        });
      }
    }

    const localReviews = await readJsonArray(REVIEWS_FILE);
    return sendJson(res, 200, {
      source: 'local',
      googleConfigured: false,
      rating: localReviews.length
        ? Number((localReviews.reduce((s, r) => s + Number(r.rating || 5), 0) / localReviews.length).toFixed(1))
        : null,
      userRatingCount: localReviews.length,
      reviews: localReviews
    });
  }

  // Allow members to submit a real-time local review when Google Places isn't linked yet
  if (req.method === 'POST' && pathname === '/api/reviews') {
    let body;
    try {
      body = JSON.parse((await readRequestBody(req)) || '{}');
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON request body.' });
    }

    const author = String(body.author || '').trim();
    const locality = String(body.locality || 'Palm City, Kohara').trim();
    const text = String(body.text || '').trim();
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));

    if (author.length < 2) return sendJson(res, 400, { error: 'Please enter your name.' });
    if (text.length < 10) return sendJson(res, 400, { error: 'Please write at least 10 characters for your review.' });

    const review = {
      id: crypto.randomUUID(),
      author,
      locality,
      rating,
      text,
      relativeTime: 'Just now',
      createdAt: new Date().toISOString(),
      source: 'local'
    };

    await appendJsonArray(REVIEWS_FILE, review);
    return sendJson(res, 201, { ok: true, review });
  }

  // Real-time Google Maps uploaded photos + local assets/gallery + curated fallback
  if (req.method === 'GET' && pathname === '/api/gallery') {
    if (GOOGLE_PLACES_API_KEY) {
      try {
        const place = await fetchGooglePlaceDetails();
        const googlePhotos = (place.photos || []).map((p, idx) => ({
          id: `gmap-${idx}`,
          category: 'google-maps',
          tag: 'Google Maps Upload',
          title: `Mission Fitness Gym — Photo ${idx + 1}`,
          caption: p.authorAttributions?.[0]?.displayName
            ? `Uploaded via Google Maps by ${p.authorAttributions[0].displayName}`
            : 'Uploaded on Google Maps Business Profile',
          url: `/api/place-photo?name=${encodeURIComponent(p.name)}`,
          source: 'google'
        }));
        return sendJson(res, 200, {
          source: 'google',
          googleConfigured: true,
          googleMapsUri: place.googleMapsUri || null,
          photos: googlePhotos
        });
      } catch (err) {
        console.error('Failed to fetch Google gallery:', err.message);
      }
    }

    let localFiles = [];
    const customGalleryDir = path.join(ROOT_DIR, 'assets', 'gallery');
    try {
      const entries = await fsp.readdir(customGalleryDir, { withFileTypes: true });
      localFiles = entries
        .filter((e) => e.isFile() && /\.(png|jpe?g|webp)$/i.test(e.name))
        .map((e, idx) => ({
          id: `local-${idx}`,
          category: 'google-maps',
          tag: 'Gym Upload',
          title: e.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
          caption: 'Mission Fitness Gym • Palm City, Kohara',
          url: `/assets/gallery/${encodeURIComponent(e.name)}`,
          source: 'local'
        }));
    } catch {
      // assets/gallery folder is optional
    }

    return sendJson(res, 200, {
      source: 'curated',
      googleConfigured: Boolean(GOOGLE_PLACES_API_KEY),
      photos: [...localFiles, ...DEFAULT_LOCAL_GALLERY]
    });
  }

  // Securely proxy Google Places photo bytes without exposing API key to browser
  if (req.method === 'GET' && pathname === '/api/place-photo') {
    if (!GOOGLE_PLACES_API_KEY) {
      return sendJson(res, 503, { error: 'Google Places API key is not configured.' });
    }
    const photoName = url.searchParams.get('name');
    if (!photoName || !photoName.startsWith('places/')) {
      return sendJson(res, 400, { error: 'Invalid photo reference.' });
    }
    const mediaUrl = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=1400&key=${encodeURIComponent(GOOGLE_PLACES_API_KEY)}`;
    const upstream = await fetch(mediaUrl);
    if (!upstream.ok) {
      res.writeHead(upstream.status);
      res.end('Unable to load Google Maps photo.');
      return;
    }
    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.writeHead(200, {
      'Content-Type': upstream.headers.get('content-type') || 'image/jpeg',
      'Cache-Control': 'public, max-age=3600'
    });
    res.end(buffer);
    return;
  }

  if (req.method === 'GET' && pathname === '/api/leads') {
    const leads = await readJsonArray(LEADS_FILE);
    return sendJson(res, 200, { count: leads.length, leads });
  }

  if (req.method === 'POST' && pathname === '/api/leads') {
    let body;
    try {
      body = JSON.parse((await readRequestBody(req)) || '{}');
    } catch (err) {
      const code = err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
      return sendJson(res, code, { error: 'Invalid JSON request body.' });
    }

    const fullName = String(body.fullName || '').trim();
    const phone = String(body.phone || '').trim();
    const goal = String(body.goal || 'General Fitness').trim();
    const batch = String(body.batch || 'Morning').trim();

    if (fullName.length < 2) {
      return sendJson(res, 400, { error: 'Please enter your full name.' });
    }
    if (phone.replace(/\D/g, '').length < 10) {
      return sendJson(res, 400, { error: 'Please enter a valid 10-digit phone or WhatsApp number.' });
    }

    const lead = {
      id: crypto.randomUUID(),
      fullName,
      phone,
      goal,
      batch,
      createdAt: new Date().toISOString()
    };

    await appendJsonArray(LEADS_FILE, lead);
    return sendJson(res, 201, {
      ok: true,
      lead,
      whatsappUrl: buildWhatsAppUrl(lead)
    });
  }

  return sendJson(res, 404, { error: 'API endpoint not found.' });
}

async function serveStatic(res, pathname) {
  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const resolvedPath = path.resolve(ROOT_DIR, relativePath);

  if (!resolvedPath.startsWith(ROOT_DIR + path.sep) && resolvedPath !== path.join(ROOT_DIR, 'index.html')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  const baseName = path.basename(resolvedPath);
  if (resolvedPath.startsWith(DATA_DIR + path.sep) || baseName === 'server.js' || baseName.startsWith('.env')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  try {
    const data = await fsp.readFile(resolvedPath);
    const ext = path.extname(resolvedPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'EISDIR') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    throw err;
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }
    await serveStatic(res, url.pathname);
  } catch (err) {
    console.error('Server error:', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Internal server error.' });
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Mission Fitness Gym server running at http://${HOST}:${PORT}`);
});
