const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.m3u': 'text/plain; charset=utf-8',
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.ts': 'video/mp2t',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

// Curated 100% verified live streams
const CURATED_TELUGU = [
  {
    name: "Gemini TV (576p) [Live]",
    tvgId: "GeminiTV.in",
    url: "http://ptuf.ridsys.in/riptv/live/GEMINI_TV/index.m3u8",
    category: "entertainment",
    language: "Telugu"
  },
  {
    name: "Zee Telugu HD (720p) [Live]",
    tvgId: "ZeeTelugu.in@HD",
    url: "https://d1rc86nwwc9fag.cloudfront.net/260723/smil:zeetelugu.smil/chunklist_b2628000.m3u8",
    category: "entertainment",
    language: "Telugu"
  },
  {
    name: "Star Maa Movies HD (720p) [Live - Movies]",
    tvgId: "StarMaaMovies.in@HD",
    url: "https://da86m1sqpm3o0.cloudfront.net/28072023/smil:maamovies.smil/chunklist_b2628000.m3u8",
    category: "movies",
    language: "Telugu"
  },
  {
    name: "Star Maa HD (720p) [Live]",
    tvgId: "StarMaa.in@HD",
    url: "https://da86m1sqpm3o0.cloudfront.net/28072023/smil:starmaa1.smil/chunklist_b2628000.m3u8",
    category: "entertainment",
    language: "Telugu"
  },
  {
    name: "Studio One + (720p) [Live - Movies]",
    tvgId: "StudioOnePlus.in@SD",
    url: "https://cdn.pishow.tv/ott/live/276/master.m3u8",
    category: "movies",
    language: "Telugu"
  },
  {
    name: "ETV Telangana (720p) [Live]",
    tvgId: "ETVTelangana.in",
    url: "https://d1taaads3ztvmu.cloudfront.net/120723/smil:etvtelangana.smil/chunklist_b696000.m3u8",
    category: "news",
    language: "Telugu"
  },
  {
    name: "Animal Planet HD (1080p) [Live]",
    tvgId: "AnimalPlanet.us",
    url: "http://23.237.104.106:8080/USA_ANIMAL_PLANET/index.m3u8",
    category: "documentary",
    language: "English"
  },
  {
    name: "History TV18 HD (1080p) [Live - Multi-Audio]",
    tvgId: "HistoryTV18.in@HD",
    url: "https://raw.githubusercontent.com/amazeyourself/adaptive-streams/refs/heads/main/streams/in/HistoryTV18HD.m3u8",
    category: "documentary",
    language: "Hindi / Telugu / English"
  },
  {
    name: "ETV Comedy (1080p) [Live]",
    tvgId: "ETVComedy.in",
    url: "https://cc-wie8j8y69d2uy.akamaized.net/WWBI/Amagi/ETV_Comedy_IN/playlist.m3u8",
    category: "comedy",
    language: "Telugu"
  },
  {
    name: "ETV Josh (1080p) [Live]",
    tvgId: "ETVJosh.in",
    url: "https://cc-uyh1ow5zouoio.akamaized.net/WWBI/Amagi/ETV_Josh_IN/playlist.m3u8",
    category: "entertainment",
    language: "Telugu"
  },
  {
    name: "ETV News (1080p) [Live]",
    tvgId: "ETVNews.in",
    url: "https://cc-3448kp65yhc5w.akamaized.net/WWBI/Amagi/ETV_News_IN/playlist.m3u8",
    category: "news",
    language: "Telugu"
  },
  {
    name: "ETV Music (1080p) [Live]",
    tvgId: "ETVMusic.in",
    url: "https://cc-szivnms4rlah6.akamaized.net/WWBI/Amagi/ETV_Music_IN/playlist.m3u8",
    category: "music",
    language: "Telugu"
  },
  {
    name: "ETV Beats (1080p) [Live]",
    tvgId: "ETVBeats.in",
    url: "https://jmp2.uk/stvp-IN4900002RV",
    category: "music",
    language: "Telugu"
  },
  {
    name: "Zee Telugu News (720p) [Live]",
    tvgId: "ZeeTeluguNews.in@SD",
    url: "https://d116gfrn8orazi.cloudfront.net/index.m3u8?akes=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJleHAiOjE3NjcxOTc5NzJ9.O4qmdMPbHwKrCg6hFXvD70vjSPWKQd0a7NrjmFdeMB8",
    category: "news",
    language: "Telugu"
  },
  {
    name: "WOW Kidz Telugu (720p) [Live]",
    tvgId: "WOWKidz.in@Telugu",
    url: "https://yuppparoriglin.akamaized.net/181224/smil:wowkidztelgu.smil/playlist.m3u8?hdnts=st=1735898689~exp=1835898688~acl=*~hmac=f5fe24724fe05481e3841f9eb5ab8efdee0a3dd83645ae9dcf45703f525bab7b",
    category: "kids",
    language: "Telugu"
  },
  {
    name: "TV9 Telugu (1080p) [Live]",
    tvgId: "TV9Telugu.in",
    url: "https://amg01106-amg01106c4-amgplt0747.playout.now3.amagi.tv/amg01106c4/hls.m3u8",
    category: "news",
    language: "Telugu"
  },
  {
    name: "Sakshi TV (1080p) [Live]",
    tvgId: "SakshiTV.in",
    url: "https://d1g35elx8qnif3.cloudfront.net/v1/master/9d43eacaed199f8d5883927e7aef514a8a08e108/SAKSHI_TV_H264_cloud_in/index.m3u8",
    category: "news",
    language: "Telugu"
  },
  {
    name: "NTV Telugu (1080p) [Live]",
    tvgId: "NTVTelugu.in",
    url: "https://mumt07.tangotv.in/zHjX9OFlNTVTELUGU/index.m3u8",
    category: "news",
    language: "Telugu"
  },
  {
    name: "10TV (720p) [Live]",
    tvgId: "10TV.in",
    url: "https://cdn.pishow.tv/ott/live/391/master.m3u8",
    category: "news",
    language: "Telugu"
  },
  {
    name: "V6 News (576p) [Live]",
    tvgId: "V6News.in",
    url: "https://cdn.pishow.tv/ott/live/389/master.m3u8",
    category: "news",
    language: "Telugu"
  },
  {
    name: "ABN Andhra Jyoti (1080p) [Live]",
    tvgId: "ABNAndhraJyoti.in",
    url: "https://d3qs3d2rkhfqrt.cloudfront.net/out/v1/abn_andhra_jyoti/index.m3u8",
    category: "news",
    language: "Telugu"
  },
  {
    name: "Telugu One (1080p) [Live]",
    tvgId: "TeluguOne.in",
    url: "https://vglivessai.akamaized.net/sg/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/4eda1f4a-c0ee-4273-adfe-17afc51977fc/playlist.m3u8",
    category: "entertainment",
    language: "Telugu"
  },
  {
    name: "Bhakthi TV (720p) [Live]",
    tvgId: "BhakthiTV.in",
    url: "https://cdn.pishow.tv/ott/live/397/master.m3u8",
    category: "religious",
    language: "Telugu"
  },
  {
    name: "SVBC Sri Venkateswara Bhakti Channel (1080p) [Live]",
    tvgId: "SVBC.in",
    url: "https://d2gvyg6lvauoko.cloudfront.net/out/v1/86b5952f41fb4ff29e8b15d97f2aa2f5/index.m3u8",
    category: "religious",
    language: "Telugu"
  }
];

const CURATED_WILDLIFE = [
  {
    name: "Animal Planet HD (1080p) [Live]",
    tvgId: "AnimalPlanet.us",
    url: "http://23.237.104.106:8080/USA_ANIMAL_PLANET/index.m3u8",
    category: "documentary",
    language: "English"
  },
  {
    name: "History TV18 HD (1080p) [Live - Multi-Audio]",
    tvgId: "HistoryTV18.in@HD",
    url: "https://raw.githubusercontent.com/amazeyourself/adaptive-streams/refs/heads/main/streams/in/HistoryTV18HD.m3u8",
    category: "documentary",
    language: "Hindi / Telugu / English"
  },
  {
    name: "BBC Earth (1080p) [Live]",
    tvgId: "BBCEarth.uk",
    url: "https://jmp2.uk/plu-656535fc2c46f30008870fae.m3u8",
    category: "documentary",
    language: "English"
  },
  {
    name: "Love Nature (1080p) [Live]",
    tvgId: "LoveNature.ca",
    url: "https://jmp2.uk/plu-66df8a29b25d2b0008fc5fe0.m3u8",
    category: "documentary",
    language: "English"
  },
  {
    name: "Love Nature 4K / HD [Live]",
    tvgId: "LoveNature4K.ca",
    url: "https://pb-ehs1glsha1juy.akamaized.net/Love_Nature_4K.m3u8",
    category: "documentary",
    language: "English"
  },
  {
    name: "Wild Planet (1080p) [Live]",
    tvgId: "WildPlanet.gb",
    url: "https://d1h8whhtg5u7om.cloudfront.net/WildPlanet_GB.m3u8",
    category: "documentary",
    language: "English"
  },
  {
    name: "Curiosity Animales (1080p) [Live]",
    tvgId: "CuriosityAnimales.us",
    url: "https://d2j2obpavpuw3t.cloudfront.net/CuriosityAnimales.m3u8",
    category: "documentary",
    language: "Spanish"
  }
];

const CURATED_KIDS = [
  {
    name: "WOW Kidz Telugu (720p) [Live]",
    tvgId: "WOWKidz.in@Telugu",
    url: "https://yuppparoriglin.akamaized.net/181224/smil:wowkidztelgu.smil/playlist.m3u8?hdnts=st=1735898689~exp=1835898688~acl=*~hmac=f5fe24724fe05481e3841f9eb5ab8efdee0a3dd83645ae9dcf45703f525bab7b",
    category: "kids",
    language: "Telugu"
  },
  {
    name: "WOW Kidz Hindi (720p) [Live]",
    tvgId: "WOWKidz.in@Hindi",
    url: "https://yuppparoriglin.akamaized.net/181224/smil:wowkidzhindi.smil/playlist.m3u8?hdnts=st=1735898689~exp=1835898688~acl=*~hmac=f5fe24724fe05481e3841f9eb5ab8efdee0a3dd83645ae9dcf45703f525bab7b",
    category: "kids",
    language: "Hindi"
  },
  {
    name: "Nickelodeon (720p) [Live]",
    tvgId: "Nickelodeon.us",
    url: "https://jmp2.uk/plu-5ca673e0d0bd6c2689c94ce3.m3u8",
    category: "kids",
    language: "English"
  },
  {
    name: "Nick Jr. (720p) [Live]",
    tvgId: "NickJr.us",
    url: "https://jmp2.uk/plu-5ca6748a37b88b269472dad9.m3u8",
    category: "kids",
    language: "English"
  },
  {
    name: "Nickelodeon Toons (720p) [Live]",
    tvgId: "NickelodeonToons.us",
    url: "https://jmp2.uk/plu-645951c0e94c38000802d2cb.m3u8",
    category: "kids",
    language: "English"
  },
  {
    name: "Baby Shark TV (720p) [Live]",
    tvgId: "BabySharkTV.us",
    url: "https://jmp2.uk/plu-5fab09a8749b1a00077d35d2.m3u8",
    category: "kids",
    language: "English"
  },
  {
    name: "Nickelodeon Teen (720p) [Live]",
    tvgId: "NickelodeonTeen.us",
    url: "https://jmp2.uk/plu-60f5fabf0721880007cd50e3.m3u8",
    category: "kids",
    language: "English"
  },
  {
    name: "Nick Jr Club (720p) [Live]",
    tvgId: "NickJrClub.us",
    url: "https://jmp2.uk/plu-5ddd7cb2cbb9010009b4fe32.m3u8",
    category: "kids",
    language: "English"
  }
];

const CURATED_MOVIES = [
  {
    name: "Star Maa Movies HD (720p) [Live]",
    tvgId: "StarMaaMovies.in@HD",
    url: "https://da86m1sqpm3o0.cloudfront.net/28072023/smil:maamovies.smil/chunklist_b2628000.m3u8",
    category: "movies",
    language: "Telugu"
  },
  {
    name: "Studio One + (720p) [Live]",
    tvgId: "StudioOnePlus.in@SD",
    url: "https://cdn.pishow.tv/ott/live/276/master.m3u8",
    category: "movies",
    language: "Telugu"
  },
  {
    name: "00s Replay (720p) [Live]",
    tvgId: "00sReplay.us",
    url: "https://jmp2.uk/plu-5ca675000000000000000000.m3u8",
    category: "movies",
    language: "English"
  }
];

// Pre-load API data for language/category lookup
let feedsData = [];
let channelsData = [];
let languagesData = [];
let categoriesData = [];

function loadApiData() {
  const dataDir = path.join(__dirname, '..', 'temp', 'data');
  try {
    feedsData = JSON.parse(fs.readFileSync(path.join(dataDir, 'feeds.json'), 'utf8'));
    channelsData = JSON.parse(fs.readFileSync(path.join(dataDir, 'channels.json'), 'utf8'));
    languagesData = JSON.parse(fs.readFileSync(path.join(dataDir, 'languages.json'), 'utf8'));
    categoriesData = JSON.parse(fs.readFileSync(path.join(dataDir, 'categories.json'), 'utf8'));
    console.log(`Loaded API data: ${feedsData.length} feeds, ${channelsData.length} channels`);
  } catch (e) {
    console.error('Warning: Could not load API data:', e.message);
  }
}
loadApiData();

const feedMap = {};
const channelMap = {};
const langMap = {};

feedsData.forEach(f => {
  const key = `${f.channel}@${f.id}`;
  feedMap[key] = f;
  if (!feedMap[f.channel]) feedMap[f.channel] = f;
});
channelsData.forEach(c => { channelMap[c.id] = c; });
languagesData.forEach(l => { langMap[l.code] = l.name; });

// Streaming CORS Proxy
function proxyRequest(targetUrl, req, res, redirectCount = 0) {
  if (redirectCount > 6) {
    res.writeHead(502, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
    res.end('Too many redirects');
    return;
  }

  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
    res.end('Invalid URL: ' + targetUrl);
    return;
  }

  const client = parsed.protocol === 'https:' ? https : http;
  const options = {
    method: 'GET',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': '*/*',
      ...(req.headers.range ? { 'Range': req.headers.range } : {})
    }
  };

  const proxyReq = client.request(parsed, options, proxyRes => {
    // Follow HTTP redirects (301, 302, 307, 308)
    if ([301, 302, 303, 307, 308].includes(proxyRes.statusCode) && proxyRes.headers.location) {
      const redirectUrl = new URL(proxyRes.headers.location, targetUrl).href;
      proxyRequest(redirectUrl, req, res, redirectCount + 1);
      return;
    }

    const contentType = (proxyRes.headers['content-type'] || '').toLowerCase();
    const isM3U8 = contentType.includes('mpegurl') || contentType.includes('application/x-mpegurl') || parsed.pathname.endsWith('.m3u8') || targetUrl.includes('.m3u8');

    if (isM3U8) {
      let data = '';
      proxyRes.on('data', chunk => data += chunk);
      proxyRes.on('end', () => {
        // Rewrite lines in M3U8 so all subsequent requests also go through proxy
        const lines = data.split(/\r?\n/);
        const rewritten = lines.map(line => {
          const trimmed = line.trim();
          if (!trimmed) return line;

          if (trimmed.startsWith('#')) {
            // Rewrite URI="..." in tags (e.g. #EXT-X-KEY, #EXT-X-MEDIA:TYPE=AUDIO)
            return line.replace(/URI="([^"]+)"/g, (match, uri) => {
              try {
                const absUri = new URL(uri, targetUrl).href;
                return `URI="/proxy?url=${encodeURIComponent(absUri)}"`;
              } catch (e) {
                return match;
              }
            });
          }

          // Video chunk or sub-playlist URL
          try {
            const absUrl = new URL(trimmed, targetUrl).href;
            return `/proxy?url=${encodeURIComponent(absUrl)}`;
          } catch (e) {
            return line;
          }
        }).join('\n');

        res.writeHead(200, {
          'Content-Type': 'application/vnd.apple.mpegurl',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Cache-Control': 'no-cache'
        });
        res.end(rewritten);
      });
    } else {
      // Direct binary stream (.ts, .aac, .m4s, key, etc.)
      const headers = {
        'Content-Type': proxyRes.headers['content-type'] || 'video/mp2t',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Cache-Control': 'no-cache'
      };
      if (proxyRes.headers['content-length']) headers['Content-Length'] = proxyRes.headers['content-length'];
      if (proxyRes.headers['content-range']) headers['Content-Range'] = proxyRes.headers['content-range'];
      if (proxyRes.headers['accept-ranges']) headers['Accept-Ranges'] = proxyRes.headers['accept-ranges'];

      res.writeHead(proxyRes.statusCode || 200, headers);
      proxyRes.pipe(res);
    }
  });

  proxyReq.setTimeout(8000, () => {
    proxyReq.destroy(new Error('Upstream request timeout'));
  });

  proxyReq.on('error', err => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
      res.end('Proxy Error: ' + err.message);
    }
  });

  proxyReq.end();
}

// Parse M3U playlist file and enrich with API data
function parseAndEnrichPlaylist(filepath) {
  const content = fs.readFileSync(filepath, 'utf8');
  const lines = content.split(/\r?\n/);
  const channels = [];
  let currentInfo = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('#EXTINF:')) {
      const commaIdx = line.indexOf(',');
      const name = commaIdx !== -1 ? line.substring(commaIdx + 1).trim() : 'Unknown';
      let tvgId = '';
      const idMatch = line.match(/tvg-id="([^"]+)"/);
      if (idMatch) tvgId = idMatch[1];
      let group = '';
      const groupMatch = line.match(/group-title="([^"]+)"/);
      if (groupMatch) group = groupMatch[1];
      currentInfo = { name, tvgId, group };
    } else if (line && !line.startsWith('#') && currentInfo) {
      const tvgId = currentInfo.tvgId;
      let languages = [];
      let categories = [];

      if (tvgId) {
        const feed = feedMap[tvgId] || feedMap[tvgId.split('@')[0]];
        const chId = tvgId.split('@')[0];
        const channel = channelMap[chId];
        if (feed && feed.languages) {
          languages = feed.languages.map(code => ({ code, name: langMap[code] || code }));
        }
        if (channel && channel.categories) {
          categories = channel.categories;
        }
      }

      channels.push({
        name: currentInfo.name,
        tvgId,
        group: currentInfo.group,
        url: line,
        languages,
        categories
      });
      currentInfo = null;
    }
  }

  // Prepend curated working channels if this is in.m3u
  if (filepath.endsWith('in.m3u')) {
    const existingUrls = new Set(channels.map(c => c.url));
    const toPrepend = CURATED_TELUGU.filter(c => !existingUrls.has(c.url)).map(c => ({
      name: c.name,
      tvgId: c.tvgId,
      group: '',
      url: c.url,
      languages: [{ code: 'tel', name: 'Telugu' }],
      categories: [c.category]
    }));
    return [...toPrepend, ...channels];
  }

  return channels;
}

const server = http.createServer((req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': '*'
    });
    res.end();
    return;
  }

  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  let reqPath = urlObj.pathname;

  // Stream Proxy Endpoint: /proxy?url=...
  if (reqPath === '/proxy') {
    const targetUrl = urlObj.searchParams.get('url');
    if (!targetUrl) {
      res.writeHead(400, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
      res.end('Missing url parameter');
      return;
    }
    proxyRequest(targetUrl, req, res);
    return;
  }

  // Curated Channels API: /api/curated?type=telugu, kids, wildlife, movies
  if (reqPath === '/api/curated') {
    const type = (urlObj.searchParams.get('type') || '').toLowerCase();
    let result = [];
    if (type === 'telugu') {
      result = CURATED_TELUGU.map(c => ({
        name: c.name,
        tvgId: c.tvgId,
        url: c.url,
        languages: [{ code: 'tel', name: 'Telugu' }],
        categories: [c.category]
      }));
    } else if (type === 'wildlife') {
      result = CURATED_WILDLIFE.map(c => ({
        name: c.name,
        tvgId: c.tvgId,
        url: c.url,
        languages: [{ code: 'eng', name: c.language }],
        categories: ['documentary', 'wildlife']
      }));
    } else if (type === 'kids') {
      result = CURATED_KIDS.map(c => ({
        name: c.name,
        tvgId: c.tvgId,
        url: c.url,
        languages: [{ code: c.language.toLowerCase().substring(0, 3), name: c.language }],
        categories: ['kids']
      }));
    } else if (type === 'movies') {
      result = CURATED_MOVIES.map(c => ({
        name: c.name,
        tvgId: c.tvgId,
        url: c.url,
        languages: [{ code: 'tel', name: c.language }],
        categories: ['movies']
      }));
    }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(result));
    return;
  }

  // API: list playlists
  if (reqPath === '/api/playlists') {
    const streamsDir = path.join(__dirname, '..', 'streams');
    const files = fs.readdirSync(streamsDir).filter(f => f.endsWith('.m3u')).sort();
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(files));
    return;
  }

  // API: get enriched channels from a playlist
  if (reqPath === '/api/channels') {
    const playlist = urlObj.searchParams.get('playlist') || 'in.m3u';
    const filepath = path.join(__dirname, '..', 'streams', playlist);
    if (!fs.existsSync(filepath)) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Playlist not found' }));
      return;
    }
    try {
      const channels = parseAndEnrichPlaylist(filepath);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify(channels));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  // API: list languages
  if (reqPath === '/api/languages') {
    const usedLangs = new Set();
    feedsData.forEach(f => {
      if (f.languages) f.languages.forEach(l => usedLangs.add(l));
    });
    const langs = [...usedLangs].map(code => ({ code, name: langMap[code] || code }))
      .sort((a, b) => a.name.localeCompare(b.name));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(langs));
    return;
  }

  // API: list categories
  if (reqPath === '/api/categories') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(categoriesData));
    return;
  }

  // Routing for backup / legacy UI
  if (reqPath === '/legacy' || reqPath === '/backup' || reqPath === '/classic') {
    reqPath = '/player-backup.html';
  }

  // Default route to modern player
  if (reqPath === '/' || reqPath === '') {
    reqPath = '/player.html';
  }

  const fullPath = path.join(__dirname, '..', reqPath);

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType, 'Access-Control-Allow-Origin': '*' });
    res.end(data);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`IPTV Server running at http://${HOST}:${PORT}`);
  console.log(`- Modern Player: http://localhost:${PORT}`);
  console.log(`- Backup/Classic UI: http://localhost:${PORT}/legacy`);
});
