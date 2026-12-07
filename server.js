const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const rawBasePath = (process.env.BASE_PATH !== undefined ? process.env.BASE_PATH : '/shithead').trim();
const BASE_PATH = rawBasePath === '' || rawBasePath === '/' ? '' : '/' + rawBasePath.replace(/^\/+|\/+$/g, '');
const SOCKET_PATH = BASE_PATH ? `${BASE_PATH}/socket.io` : '/socket.io';
const PUBLIC_DIR = path.join(__dirname, 'public');

const app = express();
app.set('trust proxy', true);
const server = http.createServer(app);
const io = new Server(server, {
  path: SOCKET_PATH,
  cors: { origin: "*" }
});

const HOST = process.env.HOST || '0.0.0.0';
const PORT = process.env.PORT || 3000;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 4;

function setNoCache(res) {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
}

function setHtmlCache(res) {
  // Always revalidate HTML for freshness while keeping browser bfcache & conditional GET intact
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
}

const healthHandler = (req, res) => {
  res.json({
    ok: true,
    service: 'shithead',
    basePath: BASE_PATH || '/',
    activeConnections: io.engine.clientsCount,
    activeRooms: rooms.size
  });
};

app.get('/health', healthHandler);
if (BASE_PATH) {
  app.get(`${BASE_PATH}/health`, healthHandler);
}

const GAME_ROUTE_PATHS = new Set([
  '/play',
  '/game',
  '/lobby',
  '/gt',
  '/gt2',
  '/guatemala',
  '/guatemala2',
  '/atitlan',
  '/trip',
  '/hostel',
  '/2',
  '/3',
  '/v2',
  '/v3',
  '/bg2',
  '/bg3'
]);

function hasLegacyGameThemeQuery(query) {
  if (!query) return false;
  return (
    query.bg !== undefined ||
    query.v !== undefined ||
    query.gt !== undefined ||
    query.gt2 !== undefined ||
    query.guatemala !== undefined ||
    query.trip !== undefined ||
    query.atitlan !== undefined
  );
}

function createAppRouter() {
  const router = express.Router();
  const canonicalBase = BASE_PATH || '/';

  router.get('/sw.js', (req, res) => {
    setNoCache(res);
    res.sendFile(path.join(PUBLIC_DIR, 'sw.js'));
  });

  router.get('/sitemap.xml', (req, res) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(path.join(PUBLIC_DIR, 'sitemap.xml'));
  });

  router.get('/admin', (req, res) => {
    setNoCache(res);
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
  });

  router.get('/', (req, res) => {
    setHtmlCache(res);
    if (hasLegacyGameThemeQuery(req.query)) {
      res.setHeader('X-Robots-Tag', 'noindex, follow');
      res.setHeader('Link', '<https://shaharsolutions.com/shithead/play>; rel="canonical"');
      return res.sendFile(path.join(PUBLIC_DIR, 'play.html'));
    }
    res.setHeader('Link', '<https://shaharsolutions.com/shithead>; rel="canonical"');
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });

  router.get(['/rules', '/rules/'], (req, res) => {
    setHtmlCache(res);
    res.setHeader('Link', '<https://shaharsolutions.com/shithead/rules>; rel="canonical"');
    res.sendFile(path.join(PUBLIC_DIR, 'rules.html'));
  });

  router.get(['/landing', '/welcome'], (req, res) => {
    res.redirect(301, canonicalBase);
  });

  router.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const normalized = req.path.replace(/\/+$/, '').toLowerCase() || '/';
    if (GAME_ROUTE_PATHS.has(normalized) || normalized.startsWith('/play/')) {
      setHtmlCache(res);
      res.setHeader('Link', '<https://shaharsolutions.com/shithead/play>; rel="canonical"');
      if (normalized !== '/play') {
        res.setHeader('X-Robots-Tag', 'noindex, follow');
      }
      return res.sendFile(path.join(PUBLIC_DIR, 'play.html'));
    }
    return next();
  });

  router.use(express.static(PUBLIC_DIR, {
    index: false,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('sw.js')) {
        setNoCache(res);
      } else if (filePath.endsWith('.html') || filePath.endsWith('.css')) {
        setHtmlCache(res);
        if (filePath.endsWith('admin.html')) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        }
      } else if (filePath.includes(`${path.sep}assets${path.sep}landing${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      }
    }
  }));

  router.use((req, res) => {
    res.status(404);
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>העמוד לא נמצא | שיטהד אונליין</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,sans-serif;background:#F6F1E7;color:#231D18;text-align:center;padding:24px}main{max-width:460px}h1{font-size:2rem;margin:0 0 12px}p{color:#5C4A3A;line-height:1.7;margin:0 0 24px}.links{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}a{padding:12px 22px;border-radius:12px;text-decoration:none;font-weight:700}.p{background:#C95B2B;color:#FFFBF6}.s{background:#EDE4D3;color:#231D18;border:1px solid rgba(99,81,66,.25)}</style></head><body><main><h1>העמוד שחיפשתם לא נמצא</h1><p>אפשר לחזור לדף הראשי של שיטהד אונליין או להיכנס ישר לשולחן המשחק.</p><div class="links"><a class="p" href="/shithead/play">כניסה למשחק</a><a class="s" href="/shithead">לדף הראשי</a></div></main></body></html>`);
  });

  return router;
}

const appRouter = createAppRouter();
if (BASE_PATH) {
  app.use(BASE_PATH, appRouter);
}
app.use('/', appRouter);

// ═══════════════════════════════════════════
//  GAME ENGINE TYPES & CONSTANTS
// ═══════════════════════════════════════════
const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

function mkDeck() {
  const d = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      d.push({ rank: r, suit: s });
    }
  }
  return d;
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sortH(h) {
  h.sort((a, b) => a.rank - b.rank);
}

// ═══════════════════════════════════════════
//  ROOM DATA STRUCTURE
// ═══════════════════════════════════════════
const rooms = new Map(); // roomId -> roomState

// ═══════════════════════════════════════════
// ═══════════════════════════════════════════
//  ADMIN PANEL STATISTICS & GEOLOCATION
// ═══════════════════════════════════════════
const stats = {
  totalConnections: 0,
  uniqueUsers: new Set(),
  totalGamesCount: 0,
  computerGamesCount: 0,
  friendGamesCount: 0,
  historyLog: [],
  recentLocations: []
};

const activeSockets = new Map(); // socket.id -> socketMetadata
const geoCache = new Map(); // ip -> locationData

const COUNTRY_NAMES_HE = {
  'IL': 'ישראל',
  'US': 'ארצות הברית',
  'GB': 'בריטניה',
  'FR': 'צרפת',
  'DE': 'גרמניה',
  'CA': 'קנדה',
  'AU': 'אוסטרליה',
  'RU': 'רוסיה',
  'UA': 'אוקראינה',
  'IT': 'איטליה',
  'ES': 'ספרד',
  'NL': 'הולנד',
  'BE': 'בלגיה',
  'CH': 'שווייץ',
  'AT': 'אוסטריה',
  'SE': 'שוודיה',
  'NO': 'נורווגיה',
  'DK': 'דנמרק',
  'PL': 'פולין',
  'RO': 'רומניה',
  'GR': 'יוון',
  'CY': 'קפריסין',
  'TR': 'טורקיה',
  'AE': 'איחוד האמירויות',
  'SA': 'ערב הסעודית',
  'EG': 'מצרים',
  'JO': 'ירדן',
  'TH': 'תאילנד',
  'IN': 'הודו',
  'CN': 'סין',
  'JP': 'יפן',
  'KR': 'דרום קוריאה',
  'SG': 'סינגפור',
  'BR': 'ברזיל',
  'AR': 'ארגנטינה',
  'MX': 'מקסיקו',
  'ZA': 'דרום אפריקה',
  'LOCAL': 'רשת מקומית'
};

const CITY_NAMES_HE = {
  'Tel Aviv': 'תל אביב',
  'Tel Aviv-Yafo': 'תל אביב - יפו',
  'Jerusalem': 'ירושלים',
  'Haifa': 'חיפה',
  'Rishon LeZion': 'ראשון לציון',
  'Petah Tikva': 'פתח תקווה',
  'Ashdod': 'אשדוד',
  'Netanya': 'נתניה',
  'Beersheba': 'באר שבע',
  'Beer Sheva': 'באר שבע',
  'Holon': 'חולון',
  'Bnei Brak': 'בני ברק',
  'Ramat Gan': 'רמת גן',
  'Rehovot': 'רחובות',
  'Bat Yam': 'בת ים',
  'Ashkelon': 'אשקלון',
  'Herzliya': 'הרצליה',
  'Kfar Saba': 'כפר סבא',
  'Hadera': 'חדרה',
  'Modiin': 'מודיעין',
  'Ra\'anana': 'רעננה',
  'Raanana': 'רעננה',
  'Givatayim': 'גבעתיים',
  'Lod': 'לוד',
  'Ramla': 'רמלה',
  'Nazareth': 'נצרת',
  'Acre': 'עכו',
  'Eilat': 'אילת',
  'Tiberias': 'טבריה'
};

const TIMEZONE_TO_COUNTRY = {
  'Asia/Jerusalem': 'IL',
  'Asia/Tel_Aviv': 'IL',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'Europe/London': 'GB',
  'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE',
  'Europe/Rome': 'IT',
  'Europe/Madrid': 'ES',
  'Europe/Amsterdam': 'NL',
  'Europe/Moscow': 'RU',
  'Europe/Kiev': 'UA',
  'Europe/Kyiv': 'UA',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'Asia/Dubai': 'AE',
  'Asia/Bangkok': 'TH'
};

function getFlagEmoji(countryCode) {
  if (!countryCode || countryCode.length !== 2) return '🌐';
  const code = countryCode.toUpperCase();
  try {
    return String.fromCodePoint(
      127397 + code.charCodeAt(0),
      127397 + code.charCodeAt(1)
    );
  } catch {
    return '🌐';
  }
}

function maskIp(ip) {
  if (!ip) return 'מקומי';
  if (ip === '127.0.0.1' || ip === '::1') return '127.0.0.1 (מקומי)';
  if (ip.includes('.')) {
    const parts = ip.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.***.***.${parts[3]}`;
    }
  }
  if (ip.includes(':')) {
    const parts = ip.split(':');
    return `${parts.slice(0, 2).join(':')}:****`;
  }
  return ip;
}

function isPrivateIp(ip) {
  if (!ip) return true;
  if (ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.')) return true;
  if (ip.startsWith('172.')) {
    const parts = ip.split('.');
    const second = parseInt(parts[1], 10);
    if (second >= 16 && second <= 31) return true;
  }
  if (ip.startsWith('fc00:') || ip.startsWith('fe80:')) return true;
  return false;
}

function getClientIp(socket) {
  let ip = socket.handshake.headers['x-forwarded-for'] ||
           socket.handshake.headers['x-real-ip'] ||
           socket.handshake.headers['cf-connecting-ip'] ||
           socket.handshake.address ||
           (socket.conn && socket.conn.remoteAddress) || '';
  if (ip && ip.includes(',')) {
    ip = ip.split(',')[0].trim();
  }
  if (ip && ip.startsWith('::ffff:')) {
    ip = ip.substring(7);
  }
  return ip.trim();
}

function getInitialFastLocation(ip, clientHints = {}) {
  if (ip && geoCache.has(ip)) {
    return { ...geoCache.get(ip) };
  }

  const tz = clientHints.timezone || '';
  const lang = (clientHints.language || '').toLowerCase();

  if (!ip || isPrivateIp(ip)) {
    const tzCountry = tz ? TIMEZONE_TO_COUNTRY[tz] : null;
    const countryCode = tzCountry || (lang.includes('he') ? 'IL' : 'LOCAL');
    const countryName = COUNTRY_NAMES_HE[countryCode] || (countryCode === 'LOCAL' ? 'רשת מקומית' : countryCode);
    const flag = countryCode === 'LOCAL' ? '🏠' : getFlagEmoji(countryCode);
    const loc = {
      ip: ip || '127.0.0.1',
      maskedIp: maskIp(ip || '127.0.0.1'),
      country: countryName,
      countryCode: countryCode,
      flag: flag,
      city: countryCode === 'IL' ? 'ישראל (מקומי)' : 'פיתוח מקומי',
      region: 'Local Network',
      isp: 'Localhost',
      timezone: tz || 'Asia/Jerusalem',
      isLocal: true
    };
    if (ip) geoCache.set(ip, loc);
    return loc;
  }

  // Fast estimate based on timezone/language
  const tzCountry = tz ? TIMEZONE_TO_COUNTRY[tz] : null;
  const countryCode = tzCountry || (lang.includes('he') ? 'IL' : 'UNKNOWN');
  const countryName = COUNTRY_NAMES_HE[countryCode] || (countryCode === 'UNKNOWN' ? 'ממתין לזיהוי...' : countryCode);
  const flag = countryCode === 'UNKNOWN' ? '🌐' : getFlagEmoji(countryCode);

  return {
    ip,
    maskedIp: maskIp(ip),
    country: countryName,
    countryCode,
    flag,
    city: countryCode === 'IL' ? 'ישראל' : '',
    region: '',
    isp: 'מזהה ספק...',
    timezone: tz,
    isLocal: false
  };
}

async function resolveIpLocation(ip, clientHints = {}) {
  if (!ip) return getInitialFastLocation(ip, clientHints);
  if (geoCache.has(ip)) return { ...geoCache.get(ip) };
  if (isPrivateIp(ip)) return getInitialFastLocation(ip, clientHints);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Shithead-Game-Server/1.0' }
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && data.success) {
        const countryCode = (data.country_code || 'IL').toUpperCase();
        const rawCity = data.city || '';
        const city = CITY_NAMES_HE[rawCity] || rawCity || 'לא ידוע';
        const countryName = COUNTRY_NAMES_HE[countryCode] || data.country || countryCode;
        const flag = data.flag?.emoji || getFlagEmoji(countryCode);
        const isp = data.connection?.isp || data.connection?.org || 'ספק רשת';

        const loc = {
          ip,
          maskedIp: maskIp(ip),
          country: countryName,
          countryCode,
          flag,
          city,
          region: data.region || '',
          isp,
          timezone: data.timezone?.id || clientHints.timezone || '',
          isLocal: false
        };
        geoCache.set(ip, loc);
        return loc;
      }
    }
  } catch (e) {
    // Network or timeout failure - fallback
  }

  const fallback = getInitialFastLocation(ip, clientHints);
  if (fallback.countryCode === 'UNKNOWN') {
    fallback.country = 'לא ידוע';
    fallback.isp = 'לא ידוע';
  }
  geoCache.set(ip, fallback);
  return fallback;
}

function addLocationRecord(record) {
  stats.recentLocations.push({
    id: record.id,
    name: record.name || 'אורח',
    ip: record.maskedIp,
    fullIp: record.ip,
    country: record.country,
    countryCode: record.countryCode,
    flag: record.flag,
    city: record.city,
    region: record.region || '',
    isp: record.isp || '',
    deviceType: record.deviceType,
    connectedAt: record.connectedAt,
    disconnectedAt: record.disconnectedAt || null,
    isOnline: record.isOnline !== false,
    roomId: record.roomId || null
  });

  if (stats.recentLocations.length > 500) {
    stats.recentLocations.shift();
  }
}

function computeLocationStats(locationsList = [], activeMap = new Map()) {
  const countryCounts = {};
  const cityCounts = {};
  const ispCounts = {};
  let totalTracked = locationsList.length;

  locationsList.forEach(loc => {
    const cKey = loc.countryCode || 'UNKNOWN';
    if (!countryCounts[cKey]) {
      countryCounts[cKey] = {
        code: cKey,
        name: loc.country || 'לא ידוע',
        flag: loc.flag || '🌐',
        count: 0
      };
    }
    countryCounts[cKey].count++;

    if (loc.city && loc.city !== 'לא ידוע' && loc.city !== 'פיתוח מקומי') {
      const cityKey = `${loc.city}__${cKey}`;
      if (!cityCounts[cityKey]) {
        cityCounts[cityKey] = {
          city: loc.city,
          country: loc.country,
          flag: loc.flag || '🌐',
          count: 0
        };
      }
      cityCounts[cityKey].count++;
    }

    if (loc.isp && loc.isp !== 'Localhost' && loc.isp !== 'לא ידוע' && loc.isp !== 'מזהה ספק...') {
      ispCounts[loc.isp] = (ispCounts[loc.isp] || 0) + 1;
    }
  });

  const topCountries = Object.values(countryCounts)
    .sort((a, b) => b.count - a.count)
    .map(c => ({
      ...c,
      percentage: totalTracked > 0 ? Math.round((c.count / totalTracked) * 100) : 0
    }));

  const topCities = Object.values(cityCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const topIsps = Object.entries(ispCounts)
    .map(([isp, count]) => ({ isp, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Active online connections summary
  const activeByCountry = {};
  for (const s of activeMap.values()) {
    const cKey = s.countryCode || 'UNKNOWN';
    activeByCountry[cKey] = (activeByCountry[cKey] || 0) + 1;
  }

  return {
    totalTracked,
    topCountries,
    topCities,
    topIsps,
    activeByCountry
  };
}

const STATS_FILE = process.env.STATS_FILE || path.join(__dirname, 'stats.json');

function ensureStatsDir() {
  const dir = path.dirname(STATS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function saveStats() {
  try {
    ensureStatsDir();
    const dataToSave = {
      totalConnections: stats.totalConnections,
      uniqueUsers: Array.from(stats.uniqueUsers),
      totalGamesCount: stats.totalGamesCount,
      computerGamesCount: stats.computerGamesCount,
      friendGamesCount: stats.friendGamesCount,
      historyLog: stats.historyLog,
      recentLocations: stats.recentLocations.slice(-500),
      lastUpdated: new Date().toISOString()
    };
    const tmpFile = `${STATS_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(dataToSave, null, 2), 'utf8');
    fs.renameSync(tmpFile, STATS_FILE);
  } catch (err) {
    console.error('Failed to save stats to file:', err);
  }
}

async function loadStats() {
  try {
    if (fs.existsSync(STATS_FILE)) {
      const data = fs.readFileSync(STATS_FILE, 'utf8');
      const loaded = JSON.parse(data);
      stats.totalConnections = loaded.totalConnections || 0;
      stats.uniqueUsers = new Set(loaded.uniqueUsers || []);
      stats.totalGamesCount = loaded.totalGamesCount || 0;
      stats.computerGamesCount = loaded.computerGamesCount || 0;
      stats.friendGamesCount = loaded.friendGamesCount || 0;
      stats.historyLog = loaded.historyLog || [];
      stats.recentLocations = (loaded.recentLocations || []).map(r => ({ ...r, isOnline: false }));
      console.log(`Successfully loaded stats from ${STATS_FILE}. Total logs:`, stats.historyLog.length);
    } else {
      await saveStats();
      console.log(`Created initial stats file at ${STATS_FILE}.`);
    }
  } catch (err) {
    console.error('Failed to load stats from file:', err);
  }
}

// Load persisted statistics on startup
loadStats();

async function addLog(type, message, meta = null) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    type,
    message,
    ...(meta ? { meta } : {})
  };

  stats.historyLog.push(logEntry);

  if (stats.historyLog.length > 2000) {
    stats.historyLog.shift();
  }

  await saveStats();
  broadcastAdminStats();
}

function getAdminStats() {
  const activeRooms = [];
  for (const room of rooms.values()) {
    activeRooms.push({
      id: room.id,
      mode: room.mode,
      phase: room.phase,
      maxPlayers: room.maxPlayers,
      playerCount: room.players.length,
      hasPassword: !!room.password,
      players: room.players.map(p => {
        const sInfo = activeSockets.get(p.id);
        return {
          name: p.name,
          isBot: p.isBot,
          ready: p.ready,
          finished: p.finished,
          location: sInfo ? {
            city: sInfo.city,
            country: sInfo.country,
            flag: sInfo.flag
          } : null
        };
      })
    });
  }

  const activeOnlinePlayers = [];
  for (const room of rooms.values()) {
    for (const p of room.players) {
      if (!p.isBot) {
        const sInfo = activeSockets.get(p.id);
        activeOnlinePlayers.push({
          name: p.name,
          roomId: room.id,
          id: p.id,
          location: sInfo ? {
            city: sInfo.city,
            country: sInfo.country,
            flag: sInfo.flag
          } : null
        });
      }
    }
  }

  const locationStats = computeLocationStats(stats.recentLocations, activeSockets);

  return {
    totalConnections: stats.totalConnections,
    uniqueUsersCount: stats.uniqueUsers.size,
    totalGames: stats.totalGamesCount,
    computerGames: stats.computerGamesCount,
    friendGames: stats.friendGamesCount,
    activeConnections: io.engine.clientsCount,
    activeOnlinePlayers,
    activeRooms,
    historyLog: stats.historyLog,
    locationStats,
    recentLocations: stats.recentLocations.slice(-200)
  };
}

function broadcastAdminStats() {
  io.to('admin_room').emit('admin_stats_update', getAdminStats());
}


function generateRoomId() {
  let id = '';
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < 4; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  // Make sure it's unique
  if (rooms.has(id)) return generateRoomId();
  return id;
}

// Deal a new game in a room
function dealGame(room) {
  const deck = shuffle(mkDeck());
  
  room.players.forEach(p => {
    p.hand = [];
    p.ts = [
      { facedown: deck.pop(), faceup: null },
      { facedown: deck.pop(), faceup: null },
      { facedown: deck.pop(), faceup: null }
    ];
    p.ready = false;
    p.finished = false;
  });

  // Deal exactly 6 starting cards to each player's hand
  room.players.forEach(p => {
    p.hand = [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()];
    sortH(p.hand);

    // Bots strategically select their 3 highest cards to put face-up on the table immediately!
    if (p.isBot) {
      p.ts[0].faceup = p.hand.pop();
      p.ts[1].faceup = p.hand.pop();
      p.ts[2].faceup = p.hand.pop();
      sortH(p.hand);
      p.ready = true; // Bot is ready!
    }
  });

  room.deck = deck;
  room.discardPile = [];
  room.burned = [];
  room.seven = false;
  room.phase = 'swap';
  room.winners = [];
}

function canPlay(room, card) {
  if (card.rank === 2 || card.rank === 3 || card.rank === 10) return true;
  if (!room.discardPile.length) return true;
  const topCard = getEffectiveTopCard(room);
  if (!topCard) return true;
  if (room.seven) return card.rank <= 7;
  return card.rank >= topCard.rank;
}

function getEffectiveTopCard(room) {
  for (let i = room.discardPile.length - 1; i >= 0; i--) {
    const card = room.discardPile[i];
    if (card.rank !== 3) return card;
  }
  return null;
}

function pSrc(player, deckLength) {
  if (player.hand.length > 0) return 'hand';
  if (deckLength > 0) return 'hand';
  if (player.ts.some(s => s.faceup !== null)) return 'faceup';
  if (player.ts.some(s => s.facedown !== null)) return 'facedown';
  return null;
}

function drawCards(room, player) {
  while (player.hand.length < 3 && room.deck.length > 0) {
    player.hand.push(room.deck.pop());
  }
  sortH(player.hand);
}

function chk4(room) {
  if (room.discardPile.length < 4) return false;
  const t = room.discardPile.slice(-4);
  return t.every(c => c.rank === t[0].rank);
}

function validatePlayIndices(indices, maxLength) {
  if (!Array.isArray(indices) || indices.length === 0) return null;
  if (!indices.every(idx => Number.isInteger(idx) && idx >= 0 && idx < maxLength)) return null;
  if (new Set(indices).size !== indices.length) return null;
  return indices;
}

function burnPile(room) {
  room.burned.push(...room.discardPile);
  room.discardPile = [];
  room.seven = false;
}

function isWin(player, deckLength) {
  return !player.hand.length && deckLength === 0 && player.ts.every(s => !s.faceup && !s.facedown);
}

// Determine who starts based on lowest card in hand (excluding 2 and 10)
function determineFirstPlayer(room) {
  const getLowestRank = (hand) => {
    const ns = hand.filter(c => c.rank !== 2 && c.rank !== 10).map(c => c.rank);
    return ns.length ? Math.min(...ns) : Infinity;
  };

  let bestIdx = 0;
  let bestRank = Infinity;

  room.players.forEach((player, idx) => {
    const lowest = getLowestRank(player.hand);
    if (lowest < bestRank) {
      bestRank = lowest;
      bestIdx = idx;
    }
  });

  return bestIdx;
}

// Sanitize state for a specific socket
function getSanitizedState(room, socketId) {
  return {
    roomId: room.id,
    phase: room.phase,
    mode: room.mode,
    seven: room.seven,
    discardCount: room.discardPile.length,
    deckCount: room.deck.length,
    discardTop: getEffectiveTopCard(room),
    discardHistory: room.discardPile.slice(-3), // send top 3 cards for fancy layering
    winners: room.winners || [],
    players: room.players.map(p => {
      const isSelf = p.id === socketId;
      return {
        id: p.id,
        name: p.name,
        ready: p.ready,
        finished: !!p.finished,
        isSelf: isSelf,
        isBot: !!p.isBot,
        handCount: p.hand.length,
        // Only send hand array to the player themselves
        hand: isSelf ? p.hand : [],
        // Send table cards to the player themselves, others only see boolean hasCard indicator
        ts: p.ts.map(s => ({
          facedown: null,
          hasFacedown: s.facedown !== null,
          faceup: s.faceup
        }))
      };
    }),
    turnIdx: room.turnIdx
  };
}

function broadcastState(room) {
  room.players.filter(p => !p.isBot).forEach(p => {
    io.to(p.id).emit('state-update', getSanitizedState(room, p.id));
  });
}

function clampPlayerCount(value) {
  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed)) return MIN_PLAYERS;
  return Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, parsed));
}

function createPlayer(id, name, isBot = false) {
  return { id, name, isBot, ready: isBot, finished: false, hand: [], ts: [] };
}

function addBots(room, targetCount) {
  const botNames = ['מחשב 1', 'מחשב 2', 'מחשב 3'];
  while (room.players.length < targetCount) {
    const botIdx = room.players.filter(p => p.isBot).length;
    room.players.push(createPlayer(`bot:${room.id}:${botIdx + 1}`, botNames[botIdx] || `מחשב ${botIdx + 1}`, true));
  }
}

function startRoomGame(room) {
  dealGame(room);
  room.players.filter(p => p.isBot).forEach(p => { p.ready = true; });
  io.to(room.id).emit('game-start', { roomId: room.id });
  broadcastState(room);

  // Stats tracking
  stats.totalGamesCount++;
  const modeText = room.mode === 'computer' ? 'נגד המחשב' : (room.mode === 'tutorial' ? 'משחק הדרכה' : 'של חברים');
  addLog('game_start', `המשחק בחדר ${room.id} (${modeText}) התחיל!`);
}

function getRoomForSocket(socketId) {
  for (const room of rooms.values()) {
    const playerIdx = room.players.findIndex(p => p.id === socketId);
    if (playerIdx !== -1) return { room, player: room.players[playerIdx], playerIdx };
  }
  return { room: null, player: null, playerIdx: -1 };
}

function nextTurn(room) {
  let attempts = 0;
  do {
    room.turnIdx = (room.turnIdx + 1) % room.players.length;
    attempts++;
  } while (room.players[room.turnIdx].finished && attempts < room.players.length);
}

function scheduleBotTurn(room) {
  if (!room || room.phase !== 'play') return;
  const bot = room.players[room.turnIdx];
  if (!bot || !bot.isBot || room.botTimer) return;

  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    playBotTurn(room);
  }, 900);
}

function choosePlayableGroup(cards, room) {
  const playable = cards
    .map((card, idx) => ({ card, idx }))
    .filter(({ card }) => card && canPlay(room, card))
    .sort((a, b) => a.card.rank - b.card.rank);

  if (!playable.length) return [];
  const rank = playable[0].card.rank;
  return playable.filter(({ card }) => card.rank === rank).map(({ idx }) => idx);
}

function playBotTurn(room) {
  if (!room || room.phase !== 'play') return;
  room.lastActiveAt = Date.now();
  const bot = room.players[room.turnIdx];
  if (!bot || !bot.isBot) return;

  const src = pSrc(bot, room.deck.length);
  if (src === 'hand') {
    const indices = choosePlayableGroup(bot.hand, room);
    if (!indices.length) {
      if (room.discardPile.length) {
        bot.hand.push(...room.discardPile);
        room.discardPile = [];
        room.seven = false;
        sortH(bot.hand);
        io.to(room.id).emit('toast-msg', { msg: `${bot.name} לקח את הערימה`, type: 'info' });
        nextTurn(room);
        broadcastState(room);
        scheduleBotTurn(room);
      }
      return;
    }
    const cards = indices.map(idx => bot.hand[idx]);
    [...indices].sort((a, b) => b - a).forEach(idx => bot.hand.splice(idx, 1));
    executePlayState(room, bot, cards);
    return;
  }

  if (src === 'faceup') {
    const tableCards = bot.ts.map(slot => slot.faceup);
    const indices = choosePlayableGroup(tableCards, room);
    if (!indices.length) {
      if (room.discardPile.length) {
        bot.hand.push(...room.discardPile);
        room.discardPile = [];
        room.seven = false;
        sortH(bot.hand);
        io.to(room.id).emit('toast-msg', { msg: `${bot.name} לקח את הערימה`, type: 'info' });
        nextTurn(room);
        broadcastState(room);
        scheduleBotTurn(room);
      }
      return;
    }
    const cards = indices.map(idx => bot.ts[idx].faceup);
    indices.forEach(idx => { bot.ts[idx].faceup = null; });
    executePlayState(room, bot, cards);
    return;
  }

  if (src === 'facedown') {
    const indices = bot.ts.map((s, idx) => s.facedown !== null ? idx : -1).filter(idx => idx !== -1);
    if (!indices.length) return;
    const chosenIdx = indices[0];
    const card = bot.ts[chosenIdx].facedown;
    const isPlayable = canPlay(room, card);

    if (isPlayable) {
      bot.ts[chosenIdx].facedown = null;
      executePlayState(room, bot, [card]);
    } else {
      room.discardPile.push(card);
      bot.ts[chosenIdx].facedown = null;
      broadcastState(room);

      const cardString = getCardString(card);
      io.to(room.id).emit('toast-msg', {
        msg: `${bot.name} ניסה לשחק קלף שולחן מוסתר (${cardString}) - לא חוקי! לוקח את הערימה`,
        type: 'warning'
      });

      setTimeout(() => {
        bot.hand.push(...room.discardPile);
        room.discardPile = [];
        room.seven = false;
        sortH(bot.hand);
        nextTurn(room);
        broadcastState(room);
        scheduleBotTurn(room);
      }, 1200);
    }
    return;
  }
}

function getOpenRooms() {
  const list = [];
  for (const room of rooms.values()) {
    if (room.mode === 'online' && room.phase === 'lobby' && room.players.length < room.maxPlayers) {
      list.push({
        roomId: room.id,
        hostName: room.players[0] ? room.players[0].name : 'אנונימי',
        playerCount: room.players.length,
        maxPlayers: room.maxPlayers,
        hasPassword: !!room.password
      });
    }
  }
  return list;
}

function broadcastOpenRooms() {
  io.to('lobby').emit('open-rooms-list', getOpenRooms());
}

function getDeviceType(userAgent) {
  if (!userAgent) return 'מחשב';
  const ua = userAgent.toLowerCase();
  if (/(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk|(puffin(?!.*mobile)))/.test(ua)) {
    return 'טאבלט';
  }
  if (/(mobi|ipod|phone|blackberry|opera mini|fennec|minimo|symbian|psp|nintendo ds|archos|webos)/.test(ua)) {
    return 'נייד';
  }
  return 'מחשב';
}

// ═══════════════════════════════════════════
//  SOCKET.IO EVENT HANDLER
// ═══════════════════════════════════════════
io.on('connection', (socket) => {
  console.log(`Connected: ${socket.id}`);
  stats.totalConnections++;
  const userAgent = socket.handshake.headers['user-agent'] || '';
  const deviceType = getDeviceType(userAgent);
  const clientIp = getClientIp(socket);
  const clientHints = socket.handshake.auth?.clientHints || {};

  const fastLoc = getInitialFastLocation(clientIp, clientHints);
  const socketRecord = {
    id: socket.id,
    ip: clientIp,
    maskedIp: maskIp(clientIp),
    country: fastLoc.country,
    countryCode: fastLoc.countryCode,
    flag: fastLoc.flag,
    city: fastLoc.city,
    region: fastLoc.region || '',
    isp: fastLoc.isp || '',
    deviceType,
    name: 'אורח',
    connectedAt: new Date().toISOString(),
    disconnectedAt: null,
    isOnline: true,
    roomId: null
  };
  activeSockets.set(socket.id, socketRecord);
  addLocationRecord(socketRecord);

  // Background enrichment if public IP and not yet in cache
  resolveIpLocation(clientIp, clientHints).then(resolved => {
    if (resolved && activeSockets.has(socket.id)) {
      const rec = activeSockets.get(socket.id);
      rec.country = resolved.country;
      rec.countryCode = resolved.countryCode;
      rec.flag = resolved.flag;
      rec.city = resolved.city;
      rec.region = resolved.region || rec.region;
      rec.isp = resolved.isp || rec.isp;
      rec.maskedIp = resolved.maskedIp || rec.maskedIp;

      const hist = stats.recentLocations.find(r => r.id === socket.id && r.isOnline);
      if (hist) {
        hist.country = rec.country;
        hist.countryCode = rec.countryCode;
        hist.flag = rec.flag;
        hist.city = rec.city;
        hist.region = rec.region;
        hist.isp = rec.isp;
      }
      broadcastAdminStats();
    }
  }).catch(() => {});

  const locDesc = `${socketRecord.city ? socketRecord.city + ', ' : ''}${socketRecord.country} ${socketRecord.flag}`;
  addLog('connection', `מכשיר חדש (${deviceType}) התחבר מ-${locDesc} (מזהה: ${socket.id})`, {
    location: socketRecord,
    deviceType
  });

  socket.on('client-geo-report', (clientGeo) => {
    if (!clientGeo) return;
    const rec = activeSockets.get(socket.id);
    if (rec) {
      if (clientGeo.country) rec.country = COUNTRY_NAMES_HE[clientGeo.countryCode] || clientGeo.country;
      if (clientGeo.countryCode) {
        rec.countryCode = clientGeo.countryCode.toUpperCase();
        rec.flag = getFlagEmoji(rec.countryCode);
      }
      if (clientGeo.city) rec.city = CITY_NAMES_HE[clientGeo.city] || clientGeo.city;
      if (clientGeo.isp) rec.isp = clientGeo.isp;

      const hist = stats.recentLocations.find(r => r.id === socket.id && r.isOnline);
      if (hist) {
        hist.country = rec.country;
        hist.countryCode = rec.countryCode;
        hist.flag = rec.flag;
        hist.city = rec.city;
        hist.isp = rec.isp;
      }
      broadcastAdminStats();
    }
  });

  socket.on('admin_register', ({ password } = {}) => {
    if (password !== '1627') {
      socket.emit('error-msg', 'גישה נדחתה: סיסמה שגויה');
      socket.disconnect();
      return;
    }
    socket.join('admin_room');
    socket.emit('admin_stats_update', getAdminStats());
  });

  socket.join('lobby');
  socket.emit('open-rooms-list', getOpenRooms());

  // 1. Create Room
  socket.on('create-room', ({ name, mode, playerCount, password } = {}) => {
    if (!name || name.trim() === '') {
      return socket.emit('error-msg', 'נא להזין שם תקין.');
    }
    const roomId = generateRoomId();
    const maxPlayers = clampPlayerCount(playerCount);
    const resolvedMode = mode === 'computer' ? 'computer' : (mode === 'tutorial' ? 'tutorial' : 'online');
    const cleanPassword = (resolvedMode === 'online' && typeof password === 'string' && password.trim() !== '')
      ? password.trim().slice(0, 20)
      : null;
    const room = {
      id: roomId,
      maxPlayers,
      mode: resolvedMode,
      password: cleanPassword,
      players: [createPlayer(socket.id, name.trim())],
      deck: [],
      discardPile: [],
      burned: [],
      seven: false,
      turnIdx: 0,
      phase: 'lobby',
      winners: [],
      voiceUsers: new Map(),
      lastActiveAt: Date.now()
    };
    rooms.set(roomId, room);
    socket.leave('lobby');
    socket.join(roomId);
    socket.emit('room-created', {
      roomId,
      player: room.players[0],
      maxPlayers,
      playerCount: room.players.length,
      hasPassword: !!room.password
    });
    console.log(`Room created: ${roomId} by ${name}${room.password ? ' (password protected)' : ''}`);

    // Stats tracking
    stats.uniqueUsers.add(name.trim());
    const sInfo = activeSockets.get(socket.id);
    if (sInfo) {
      sInfo.name = name.trim();
      sInfo.roomId = roomId;
    }
    const recentEntry = stats.recentLocations.find(r => r.id === socket.id && r.isOnline);
    if (recentEntry) {
      recentEntry.name = name.trim();
      recentEntry.roomId = roomId;
    }

    if (room.mode === 'computer' || room.mode === 'tutorial') {
      stats.computerGamesCount++;
      const logType = room.mode === 'tutorial' ? 'room_created_tutorial' : 'room_created_bot';
      const logDesc = room.mode === 'tutorial' ? 'משחק הדרכה' : 'משחק נגד המחשב';
      addLog(logType, `השחקן ${name.trim()} יצר ${logDesc} בחדר ${roomId} (${maxPlayers} שחקנים)`);
    } else {
      stats.friendGamesCount++;
      const passTag = room.password ? ' 🔒 (מוגן בסיסמה)' : '';
      addLog('room_created_friend', `השחקן ${name.trim()} פתח חדר משחק של חברים: ${roomId} (${maxPlayers} שחקנים)${passTag}`);
    }

    if (room.mode === 'computer' || room.mode === 'tutorial') {
      addBots(room, maxPlayers);
      startRoomGame(room);
    } else {
      broadcastOpenRooms();
    }
  });

  // 2. Join Room
  socket.on('join-room', ({ name, roomId, password } = {}) => {
    if (!name || name.trim() === '') {
      return socket.emit('error-msg', 'נא להזין שם תקין.');
    }
    if (!roomId || typeof roomId !== 'string') {
      return socket.emit('error-msg', 'נא להזין קוד חדר תקין.');
    }
    const id = roomId.trim().toUpperCase();
    if (!rooms.has(id)) {
      return socket.emit('error-msg', 'החדר לא נמצא.');
    }
    const room = rooms.get(id);
    if (room.phase !== 'lobby' || room.players.length >= room.maxPlayers) {
      return socket.emit('error-msg', 'החדר מלא או שהמשחק כבר התחיל.');
    }
    if (room.password) {
      const submittedPassword = typeof password === 'string' ? password.trim() : '';
      if (!submittedPassword) {
        return socket.emit('password-required', {
          roomId: id,
          hostName: room.players[0] ? room.players[0].name : 'אנונימי'
        });
      }
      if (submittedPassword !== room.password) {
        return socket.emit('password-error', {
          roomId: id,
          msg: 'סיסמת החדר שגויה, נסה שוב.'
        });
      }
    }

    room.players.push(createPlayer(socket.id, name.trim()));
    room.lastActiveAt = Date.now();
    socket.leave('lobby');
    socket.join(id);
    socket.emit('room-joined', {
      roomId: id,
      maxPlayers: room.maxPlayers,
      playerCount: room.players.length,
      hasPassword: !!room.password
    });
    console.log(`${name} joined room ${id}`);

    // Stats tracking
    stats.uniqueUsers.add(name.trim());
    const sInfo = activeSockets.get(socket.id);
    if (sInfo) {
      sInfo.name = name.trim();
      sInfo.roomId = id;
    }
    const recentEntry = stats.recentLocations.find(r => r.id === socket.id && r.isOnline);
    if (recentEntry) {
      recentEntry.name = name.trim();
      recentEntry.roomId = id;
    }

    addLog('player_joined', `השחקן ${name.trim()} הצטרף לחדר ${id}`);

    io.to(id).emit('toast-msg', { msg: `${name.trim()} הצטרף לחדר`, type: 'info' });

    if (room.players.length === room.maxPlayers) {
      startRoomGame(room);
    }
    broadcastOpenRooms();
  });

  // 3. Swap Cards (in swap phase)
  socket.on('swap-cards', ({ handIdx, slotIdx }) => {
    // Find room
    const { room: activeRoom, player } = getRoomForSocket(socket.id);

    if (!activeRoom || activeRoom.phase !== 'swap' || player.ready) return;

    activeRoom.lastActiveAt = Date.now();

    if (slotIdx >= 0 && slotIdx < 3) {
      const tableCard = player.ts[slotIdx].faceup;

      if (handIdx >= 0 && handIdx < player.hand.length) {
        const handCard = player.hand[handIdx];
        if (tableCard === null) {
          // Move from hand to empty table slot
          player.ts[slotIdx].faceup = handCard;
          player.hand.splice(handIdx, 1);
        } else {
          // Swap hand card and table card
          player.hand[handIdx] = tableCard;
          player.ts[slotIdx].faceup = handCard;
        }
      } else if (handIdx === -1 && tableCard !== null) {
        // Move from table slot back to hand
        player.hand.push(tableCard);
        player.ts[slotIdx].faceup = null;
      }
      sortH(player.hand);
      broadcastState(activeRoom);
    }
  });

  // 4. Ready / Lock Hand
  socket.on('ready', () => {
    const { room: activeRoom, player } = getRoomForSocket(socket.id);

    if (!activeRoom || activeRoom.phase !== 'swap') return;

    activeRoom.lastActiveAt = Date.now();

    const placedCount = player.ts.filter(s => s.faceup !== null).length;
    if (placedCount !== 3) {
      return socket.emit('error-msg', 'עליך לבחור בדיוק 3 קלפים לשולחן לפני שתוכל להתחיל.');
    }

    player.ready = true;
    
    const allReady = activeRoom.players.every(p => p.ready);
    if (allReady) {
      activeRoom.phase = 'play';
      activeRoom.turnIdx = determineFirstPlayer(activeRoom);
      const activePlayer = activeRoom.players[activeRoom.turnIdx];
      io.to(activeRoom.id).emit('toast-msg', {
        msg: `${activePlayer.name} מתחיל!`,
        type: 'info'
      });
      scheduleBotTurn(activeRoom);
    } else {
      socket.to(activeRoom.id).emit('toast-msg', {
        msg: `${player.name} מוכן`,
        type: 'info'
      });
    }
    broadcastState(activeRoom);
  });

  // 5. Play Cards
  socket.on('play-cards', ({ indices }) => {
    const { room: activeRoom, playerIdx } = getRoomForSocket(socket.id);

    if (!activeRoom || activeRoom.phase !== 'play') return;

    activeRoom.lastActiveAt = Date.now();

    const player = activeRoom.players[playerIdx];
    const src = pSrc(player, activeRoom.deck.length);
    const maxLength = src === 'hand' ? player.hand.length : player.ts.length;
    const selectedIndices = validatePlayIndices(indices, maxLength);
    if (!selectedIndices) {
      return socket.emit('error-msg', 'בחירת הקלפים אינה תקינה.');
    }
    let isInterjection = false;

    if (activeRoom.turnIdx !== playerIdx) {
      if (activeRoom.discardPile.length === 0) {
        let cards = [];
        if (src === 'hand') {
          cards = selectedIndices.map(idx => player.hand[idx]);
        } else if (src === 'faceup') {
          cards = selectedIndices.map(idx => player.ts[idx].faceup);
        }
        if (cards.length && cards.every(c => c && c.rank === 4)) {
          isInterjection = true;
        }
      }
      
      if (!isInterjection) {
        return socket.emit('error-msg', 'זה לא התור שלך.');
      }
    }

    if (isInterjection) {
      activeRoom.turnIdx = playerIdx; // Shift turn to the interjector!
      io.to(activeRoom.id).emit('toast-msg', {
        msg: `⚡ ${player.name} התפרץ עם קלף 4 וגנב את התור!`,
        type: 'special'
      });
    }

    if (src === 'hand') {
      const cards = selectedIndices.map(idx => player.hand[idx]);
      if (!cards.length || cards.some(c => !c) || !cards.every(c => c.rank === cards[0].rank)) {
        return socket.emit('error-msg', 'בחירת הקלפים אינה תקינה.');
      }
      if (!canPlay(activeRoom, cards[0])) {
        return socket.emit('error-msg', 'אי אפשר לשחק את הקלף הזה על הערימה.');
      }

      // Valid play! Remove from hand. Sort indices descending to avoid shifting issues
      const sortedIdxs = [...selectedIndices].sort((a, b) => b - a);
      sortedIdxs.forEach(idx => player.hand.splice(idx, 1));

      // Execute play
      executePlayState(activeRoom, player, cards);
    } else if (src === 'faceup') {
      const cards = selectedIndices.map(idx => player.ts[idx].faceup);
      if (!cards.length || cards.some(c => c === null)) return socket.emit('error-msg', 'בחירת הקלפים אינה תקינה.');

      const allSameRank = cards.every(c => c.rank === cards[0].rank);
      if (!allSameRank) return socket.emit('error-msg', 'על כל הקלפים להיות מאותו הדרגה.');
      if (!canPlay(activeRoom, cards[0])) {
        return socket.emit('error-msg', 'אי אפשר לשחק את הקלף הזה על הערימה.');
      }

      // Valid play! Remove from faceup table slots
      selectedIndices.forEach(idx => {
        player.ts[idx].faceup = null;
      });
      executePlayState(activeRoom, player, cards);
    } else if (src === 'facedown') {
      if (selectedIndices.length !== 1) return socket.emit('error-msg', 'במשחק עיוור עליך לבחור קלף אחד בכל פעם.');

      const idx = selectedIndices[0];
      const card = player.ts[idx].facedown;
      if (!card) return socket.emit('error-msg', 'אין קלף בסלוט הנבחר.');

      const isPlayable = canPlay(activeRoom, card);
      if (isPlayable) {
        player.ts[idx].facedown = null;
        executePlayState(activeRoom, player, [card]);
      } else {
        // Illegal blind play! Reveal card by putting it on discard pile,
        // and player must pick up the entire pile.
        activeRoom.discardPile.push(card);
        player.ts[idx].facedown = null;
        
        broadcastState(activeRoom);
        
        const cardString = getCardString(card);
        io.to(activeRoom.id).emit('toast-msg', {
          msg: `${player.name} ניסה לשחק קלף שולחן מוסתר (${cardString}) - לא חוקי! לוקח את הערימה`,
          type: 'warning'
        });

        // Force pickup and end turn after a slight delay
        setTimeout(() => {
          player.hand.push(...activeRoom.discardPile);
          activeRoom.discardPile = [];
          activeRoom.seven = false;
          sortH(player.hand);
          
          nextTurn(activeRoom);
          broadcastState(activeRoom);
          scheduleBotTurn(activeRoom);
        }, 1200);
      }
    }
  });

  // 6. Pick up the pile
  socket.on('pick-up', () => {
    const { room: activeRoom, playerIdx } = getRoomForSocket(socket.id);

    if (!activeRoom || activeRoom.phase !== 'play') return;
    if (activeRoom.turnIdx !== playerIdx) {
      return socket.emit('error-msg', 'זה לא התור שלך.');
    }

    activeRoom.lastActiveAt = Date.now();

    if (!activeRoom.discardPile.length) return;

    const player = activeRoom.players[playerIdx];
    
    player.hand.push(...activeRoom.discardPile);
    activeRoom.discardPile = [];
    activeRoom.seven = false;
    sortH(player.hand);

    io.to(activeRoom.id).emit('toast-msg', {
      msg: `${player.name} לקח את הערימה`,
      type: 'info'
    });

    // Pass turn
    nextTurn(activeRoom);
    broadcastState(activeRoom);
    scheduleBotTurn(activeRoom);
  });

  // 8. Rematch / Reset
  socket.on('rematch', () => {
    let activeRoom = null;
    for (const room of rooms.values()) {
      if (room.players.some(p => p.id === socket.id)) {
        activeRoom = room;
        break;
      }
    }

    if (!activeRoom || activeRoom.phase !== 'over') return;

    activeRoom.lastActiveAt = Date.now();

    // Reset game and deal again
    dealGame(activeRoom);
    activeRoom.players.filter(p => p.isBot).forEach(p => { p.ready = true; });
    io.to(activeRoom.id).emit('game-start', { roomId: activeRoom.id });
    broadcastState(activeRoom);
    io.to(activeRoom.id).emit('toast-msg', {
      msg: `משחק חדש התחיל`,
      type: 'info'
    });
    scheduleBotTurn(activeRoom);
  });

  // ═══════════════════════════════════════════
  //  VOIP / VOICE CHAT SIGNALING
  // ═══════════════════════════════════════════
  socket.on('voice-join', ({ roomId } = {}) => {
    if (!roomId || typeof roomId !== 'string') return;
    const id = roomId.trim().toUpperCase();
    const room = rooms.get(id);
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    if (!room.voiceUsers) {
      room.voiceUsers = new Map();
    }

    const currentUsers = Array.from(room.voiceUsers.values()).map(u => ({
      id: u.id,
      name: u.name,
      isMuted: !!u.isMuted
    }));

    room.voiceUsers.set(socket.id, {
      id: socket.id,
      name: player.name,
      isMuted: false
    });

    socket.emit('voice-users-list', { users: currentUsers });
    socket.to(id).emit('voice-user-joined', {
      id: socket.id,
      name: player.name,
      isMuted: false
    });
    console.log(`Voice: ${player.name} (${socket.id}) joined voice in room ${id}`);
  });

  socket.on('voice-signal', ({ to, signal }) => {
    if (!to || !signal) return;
    io.to(to).emit('voice-signal', {
      from: socket.id,
      signal
    });
  });

  socket.on('voice-mute-toggle', ({ isMuted }) => {
    const { room } = getRoomForSocket(socket.id);
    if (!room || !room.voiceUsers || !room.voiceUsers.has(socket.id)) return;
    const user = room.voiceUsers.get(socket.id);
    user.isMuted = !!isMuted;
    socket.to(room.id).emit('voice-user-muted', {
      id: socket.id,
      isMuted: !!isMuted
    });
  });

  socket.on('voice-speaking', ({ isSpeaking }) => {
    const { room } = getRoomForSocket(socket.id);
    if (!room || !room.voiceUsers || !room.voiceUsers.has(socket.id)) return;
    socket.to(room.id).emit('voice-user-speaking', {
      id: socket.id,
      isSpeaking: !!isSpeaking
    });
  });

  socket.on('voice-leave', () => {
    const { room } = getRoomForSocket(socket.id);
    if (!room || !room.voiceUsers || !room.voiceUsers.has(socket.id)) return;
    room.voiceUsers.delete(socket.id);
    socket.to(room.id).emit('voice-user-left', { id: socket.id });
    console.log(`Voice: ${socket.id} left voice in room ${room.id}`);
  });

  // 9. Disconnect handling
  socket.on('disconnect', () => {
    console.log(`Disconnected: ${socket.id}`);
    const userAgent = socket.handshake.headers['user-agent'] || '';
    const deviceType = getDeviceType(userAgent);
    const sInfo = activeSockets.get(socket.id);
    const locDesc = sInfo ? ` מ-${sInfo.city ? sInfo.city + ', ' : ''}${sInfo.country} ${sInfo.flag}` : '';
    addLog('disconnection', `מכשיר התנתק מסוג ${deviceType}${locDesc} (מזהה: ${socket.id})`, {
      location: sInfo || null,
      deviceType
    });

    if (sInfo) {
      sInfo.isOnline = false;
      sInfo.disconnectedAt = new Date().toISOString();
    }
    const recentEntry = stats.recentLocations.find(r => r.id === socket.id && r.isOnline);
    if (recentEntry) {
      recentEntry.isOnline = false;
      recentEntry.disconnectedAt = new Date().toISOString();
    }
    activeSockets.delete(socket.id);
    broadcastAdminStats();
    
    for (const [roomId, room] of rooms.entries()) {
      if (room.voiceUsers && room.voiceUsers.has(socket.id)) {
        room.voiceUsers.delete(socket.id);
        io.to(roomId).emit('voice-user-left', { id: socket.id });
      }

      const idx = room.players.findIndex(p => p.id === socket.id);
      if (idx !== -1) {
        // Player disconnected from a room!
        const leaver = room.players[idx];
        room.players.splice(idx, 1);
        room.lastActiveAt = Date.now();
        
        if (room.players.filter(p => !p.isBot).length === 0) {
          // Room empty, delete it
          rooms.delete(roomId);
          console.log(`Deleted empty room ${roomId}`);
          addLog('room_deleted', `חדר ${roomId} נסגר כי לא נשארו בו שחקנים`);
        } else {
          room.phase = 'lobby';
          io.to(roomId).emit('opponent-disconnected', {
            msg: `${leaver.name} התנתק. חוזרים ללובי.`
          });
          console.log(`Player left room ${roomId}. Room reset to lobby.`);
          addLog('player_left', `השחקן ${leaver.name} עזב את חדר ${roomId}. החדר חזר למצב לובי.`);
        }
        break;
      }
    }
    broadcastOpenRooms();
  });
});

// Helper play logic
function executePlayState(room, player, cards) {
  room.lastActiveAt = Date.now();
  cards.forEach(c => room.discardPile.push(c));
  let extraTurn = false;
  const r = cards[0].rank;

  // Broadcast played cards
  io.to(room.id).emit('toast-msg', {
    msg: `${player.name} שיחק ${cards.map(getCardString).join(', ')}`,
    type: 'info'
  });

  if (r === 10) {
    burnPile(room);
    extraTurn = true;
    io.to(room.id).emit('toast-msg', {
      msg: `${player.name} שרף את הערימה`,
      type: 'burn'
    });
  } else if (r === 7) {
    room.seven = true;
  } else if (r === 3) {
    // 3 is transparent: it can be played on anything and keeps the previous rule active.
  } else if (r === 8) {
    room.seven = false;
    // Skip next players
    const skipCount = cards.length;
    for (let k = 0; k < skipCount; k++) {
      // Find the player to be skipped
      let tempTurnIdx = room.turnIdx;
      let attempts = 0;
      do {
        tempTurnIdx = (tempTurnIdx + 1) % room.players.length;
        attempts++;
      } while (room.players[tempTurnIdx].finished && attempts < room.players.length);

      const skippedPlayer = room.players[tempTurnIdx];
      if (skippedPlayer && !skippedPlayer.finished) {
        io.to(room.id).emit('toast-msg', {
          msg: `🚫 התור של ${skippedPlayer.name} דולג!`,
          type: 'skip'
        });
      }
      
      // Advance room.turnIdx past the skipped player
      room.turnIdx = tempTurnIdx;
    }
  } else {
    room.seven = false;
  }

  // Automatic 4 of a kind burn check
  if (!extraTurn && chk4(room)) {
    burnPile(room);
    extraTurn = true;
    io.to(room.id).emit('toast-msg', {
      msg: `רביעייה. הערימה נשרפה`,
      type: 'burn'
    });
  }

  // Draw cards to maintain 3
  drawCards(room, player);

  // Check victory
  if (isWin(player, room.deck.length)) {
    player.finished = true;
    if (!room.winners) room.winners = [];
    if (!room.winners.includes(player.name)) {
      room.winners.push(player.name);
    }
    
    io.to(room.id).emit('toast-msg', {
      msg: `🎉 ${player.name} סיים את כל הקלפים שלו!`,
      type: 'special'
    });

    const activePlayers = room.players.filter(p => !p.finished);
    if (activePlayers.length <= 1) {
      // Game over! Add the last player to the ranking list
      if (activePlayers.length === 1) {
        const lastPlayer = activePlayers[0];
        lastPlayer.finished = true;
        if (!room.winners.includes(lastPlayer.name)) {
          room.winners.push(lastPlayer.name);
        }
      }
      room.phase = 'over';
      broadcastState(room);
      addLog('game_over', `המשחק בחדר ${room.id} הסתיים! המנצח: ${room.winners[0] || 'אנונימי'}`);
      return;
    }
    
    // If the active player finished, they cannot take an extra turn
    extraTurn = false;
  }

  // Pass turn if not extra turn
  if (!extraTurn) {
    nextTurn(room);
  }

  broadcastState(room);
  scheduleBotTurn(room);
}

const RD = { 2:'2', 3:'3', 4:'4', 5:'5', 6:'6', 7:'7', 8:'8', 9:'9', 10:'10', 11:'J', 12:'Q', 13:'K', 14:'A' };
const SS = { spades:'♠', hearts:'♥', diamonds:'♦', clubs:'♣' };

function getCardString(c) {
  return RD[c.rank] + SS[c.suit];
}

// Periodically check for inactive rooms (inactive for more than 2 minutes)
setInterval(() => {
  const now = Date.now();
  const INACTIVITY_TIMEOUT = 2 * 60 * 1000; // 2 minutes
  const roomsToDelete = [];

  for (const [roomId, room] of rooms.entries()) {
    const lastActive = room.lastActiveAt || now;
    if (now - lastActive > INACTIVITY_TIMEOUT) {
      roomsToDelete.push({ roomId, room });
    }
  }

  for (const { roomId, room } of roomsToDelete) {
    console.log(`Closing room ${roomId} due to inactivity (inactive for ${((now - (room.lastActiveAt || now)) / 1000).toFixed(1)}s)`);
    
    // Notify all players in the room
    io.to(roomId).emit('opponent-disconnected', {
      msg: 'החדר נסגר אוטומטית עקב חוסר פעילות.'
    });

    // Stats logging
    addLog('room_closed_inactivity', `חדר ${roomId} נסגר אוטומטית עקב חוסר פעילות`);

    // Make sockets in the room leave the socket.io room
    const roomSockets = io.sockets.adapter.rooms.get(roomId);
    if (roomSockets) {
      for (const socketId of roomSockets) {
        const socket = io.sockets.sockets.get(socketId);
        if (socket) {
          socket.leave(roomId);
          socket.join('lobby');
        }
      }
    }

    // Delete the room
    rooms.delete(roomId);
  }

  if (roomsToDelete.length > 0) {
    broadcastOpenRooms();
  }
}, 10000); // Check every 10 seconds

// Start Server (with automatic port fallback if default port is already in use)
let currentPort = Number(PORT) || 3000;
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE' && !process.env.PORT) {
    console.warn(`Port ${currentPort} is in use, trying port ${currentPort + 1}...`);
    currentPort += 1;
    setTimeout(() => {
      server.listen(currentPort, HOST);
    }, 100);
  } else {
    throw err;
  }
});

server.listen(currentPort, HOST, () => {
  console.log(`Server is running on http://${HOST}:${currentPort}${BASE_PATH || '/'}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, saving stats and shutting down...`);
  saveStats().finally(() => {
    io.close(() => {
      server.close(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 3000).unref();
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
