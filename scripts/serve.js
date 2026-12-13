const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const dns = require('dns');
const net = require('net');
const zlib = require('zlib');
const os = require('os');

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

/**
 * Send a gzip-compressed response when supported by the client to reduce bandwidth.
 */
function sendCompressed(req, res, statusCode, headers, body) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  const acceptEnc = (req.headers['accept-encoding'] || '').toLowerCase();
  if (acceptEnc.includes('gzip') && buf.length > 1024) {
    zlib.gzip(buf, (err, compressed) => {
      if (err) {
        res.writeHead(statusCode, headers);
        res.end(buf);
        return;
      }
      res.writeHead(statusCode, { ...headers, 'Content-Encoding': 'gzip', 'Vary': 'Accept-Encoding' });
      res.end(compressed);
    });
    return;
  }
  res.writeHead(statusCode, headers);
  res.end(buf);
}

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
    url: "https://service-stitcher.clusters.pluto.tv/v1/stitch/embed/hls/channel/656535fc2c46f30008870fae/master.m3u8?deviceId=channel&deviceModel=web&deviceVersion=1.0&appVersion=1.0&deviceType=rokuChannel&deviceMake=rokuChannel&deviceDNT=1&advertisingId=channel&embedPartner=rokuChannel&appName=rokuchannel&is_lat=1&bmodel=bm1&content=channel&platform=web&tags=ROKU_CONTENT_TAGS&coppa=false&content_type=livefeed&rdid=channel&genre=ROKU_ADS_CONTENT_GENRE&content_rating=ROKU_ADS_CONTENT_RATING&studio_id=viacom&channel_id=channel",
    category: "documentary",
    language: "English"
  },
  {
    name: "Love Nature (1080p) [Live]",
    tvgId: "LoveNature.ca",
    url: "https://service-stitcher.clusters.pluto.tv/v1/stitch/embed/hls/channel/66df8a29b25d2b0008fc5fe0/master.m3u8?deviceId=channel&deviceModel=web&deviceVersion=1.0&appVersion=1.0&deviceType=rokuChannel&deviceMake=rokuChannel&deviceDNT=1&advertisingId=channel&embedPartner=rokuChannel&appName=rokuchannel&is_lat=1&bmodel=bm1&content=channel&platform=web&tags=ROKU_CONTENT_TAGS&coppa=false&content_type=livefeed&rdid=channel&genre=ROKU_ADS_CONTENT_GENRE&content_rating=ROKU_ADS_CONTENT_RATING&studio_id=viacom&channel_id=channel",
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
    name: "Nickelodeon HD (720p) [Live]",
    tvgId: "Nickelodeon.us",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Nickelodeon_2009_logo.svg/960px-Nickelodeon_2009_logo.svg.png",
    url: "https://x1colegal.com/hls/stream.m3u8",
    category: "kids",
    language: "English"
  },
  {
    name: "Nick Jr. (720p) [Live - Multi-Audio]",
    tvgId: "NickJr.us",
    logo: "https://i.imgur.com/6p3eFgf.png",
    url: "http://102.129.186.182:81/nick/index.m3u8",
    category: "kids",
    language: "English / Multi"
  },
  {
    name: "Nickelodeon Arabia (1080p) [Live]",
    tvgId: "NickelodeonArabia.ae",
    logo: "https://i.imgur.com/E84jnP8.png",
    url: "http://85.237.89.159:3342/ar-s/Nickelodeon/index.m3u8",
    category: "kids",
    language: "English / Arabic"
  },
  {
    name: "Nicktoons (720p) [Live]",
    tvgId: "NickelodeonToons.us",
    logo: "https://upload.wikimedia.org/wikipedia/commons/d/d8/Nicktoons_UK_Logo_2014.png",
    url: "http://88.212.15.50/live/test_nicktoons/playlist.m3u8",
    category: "kids",
    language: "Multi-Audio"
  },
  {
    name: "Cartoon Network (720p) [Live]",
    tvgId: "CartoonNetwork.pk",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/Cartoon_Network_2010_logo.svg/960px-Cartoon_Network_2010_logo.svg.png",
    url: "https://vodzong.mjunoon.tv:8087/streamtest/cartoon-network-87/live/87H/chunks.m3u8",
    category: "kids",
    language: "English / Hindi"
  },
  {
    name: "Disney Channel (720p) [Live]",
    tvgId: "DisneyChannel.us",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/2024_Disney_Channel_text_logo.svg/960px-2024_Disney_Channel_text_logo.svg.png",
    url: "http://4.30.180.36:8420/disneychannel/index.m3u8?token=test",
    category: "kids",
    language: "English"
  },
  {
    name: "Boomerang (720p) [Live]",
    tvgId: "Boomerang.us",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/Boomerang_2014_logo.svg/960px-Boomerang_2014_logo.svg.png",
    url: "http://23.237.104.106:8080/USA_BOOMERANG/index.m3u8",
    category: "kids",
    language: "English"
  },
  {
    name: "Baby Shark TV (720p) [Live]",
    tvgId: "BabySharkTV.us",
    url: "https://service-stitcher.clusters.pluto.tv/v1/stitch/embed/hls/channel/5fab09a8749b1a00077d35d2/master.m3u8?deviceId=channel&deviceModel=web&deviceVersion=1.0&appVersion=1.0&deviceType=rokuChannel&deviceMake=rokuChannel&deviceDNT=1&advertisingId=channel&embedPartner=rokuChannel&appName=rokuchannel&is_lat=1&bmodel=bm1&content=channel&platform=web&tags=ROKU_CONTENT_TAGS&coppa=false&content_type=livefeed&rdid=channel&genre=ROKU_ADS_CONTENT_GENRE&content_rating=ROKU_ADS_CONTENT_RATING&studio_id=viacom&channel_id=channel",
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

const CURATED_SPORTS = [
  {
    name: "Star Sports 1 HD (1080p) [Live]",
    tvgId: "StarSports1.in@HD",
    logo: "https://dtil.tmsimg.com/assets/s143837_ld_h15_aa.png?lock=720x540",
    url: "http://111.88.7.92:8000/play/a05r/index.m3u8",
    category: "sports",
    language: "English / Hindi"
  },
  {
    name: "Star Sports Khel (1080p) [Live]",
    tvgId: "StarSportsKhel.in@SD",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_STAR_SPORTS_KHEL/images/LOGO_HD/LOGO_HD_image.png",
    url: "http://103.175.73.12:8080/live/151/151_0.m3u8",
    category: "sports",
    language: "Hindi / English"
  },
  {
    name: "DD Sports HD (1080p) [Live]",
    tvgId: "DDSports.in@HD",
    logo: "https://dtil.tmsimg.com/assets/s158255_ld_h15_aa.png?lock=720x540",
    url: "https://cdn.pishow.tv/ott/live/1161/master.m3u8",
    category: "sports",
    language: "Hindi / English"
  },
  {
    name: "Cricket Gold (1080p) [Live]",
    tvgId: "CricketGold.au@SD",
    logo: "https://resources.cricket-australia.pulselive.com/cricket-australia/photo/2025/07/25/836eddae-4329-4542-ad17-dcd37e9d951a/Cricket-Gold-1920x1080_noBG.png",
    url: "https://streams2.sofast.tv/ptnr-yupptv/title-cricketgold/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/b2048bb8-1686-4432-aa50-647245383e0c/manifest.m3u8",
    category: "sports",
    language: "English"
  },
  {
    name: "ESPN HD (720p) [Live]",
    tvgId: "ESPN.us@HD",
    logo: "https://imgx.fubo.tv/station_logos/espn-hd_c.png",
    url: "http://85.237.89.160:9590/usa-s/ESPN-HD/index.m3u8",
    category: "sports",
    language: "English"
  },
  {
    name: "ESPN 2 HD (720p) [Live]",
    tvgId: "ESPN2.us@HD",
    logo: "https://i.imgur.com/00tsvjE.png",
    url: "http://85.237.89.160:9590/usa-s/ESPN-2-HD/index.m3u8",
    category: "sports",
    language: "English"
  },
  {
    name: "Eurosport 1 UK (720p) [Live]",
    tvgId: "Eurosport1.fr@UK",
    logo: "https://i.imgur.com/olQJgm7.png",
    url: "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_1_en/live.livx/playlist.m3u8",
    category: "sports",
    language: "English"
  },
  {
    name: "Eurosport 2 UK (540p) [Live]",
    tvgId: "Eurosport2.fr@UK",
    logo: "https://i.imgur.com/f56dHgR.png",
    url: "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_2_en/live.livx/playlist.m3u8",
    category: "sports",
    language: "English"
  },
  {
    name: "beIN Sports English 1 (576p) [Live]",
    tvgId: "beINSportsEnglish1.qa@SD",
    logo: "https://i.imgur.com/uqVwDrB.png",
    url: "http://27.124.71.27/beIN_Sports_1/index.m3u8",
    category: "sports",
    language: "English"
  },
  {
    name: "beIN Sports English 2 (576p) [Live]",
    tvgId: "beINSportsEnglish2.qa@SD",
    logo: "https://i.imgur.com/dWNbCyx.png",
    url: "http://27.124.71.27/beIN_Sports_2/index.m3u8",
    category: "sports",
    language: "English"
  },
  {
    name: "beIN SPORTS XTRA (1080p) [Live]",
    tvgId: "beINSPORTSXTRA.us@SD",
    logo: "https://i.ibb.co/HT49GPmB/XTRA-2.png",
    url: "https://bein-xtra-bein.amagi.tv/playlist.m3u8",
    category: "sports",
    language: "English"
  },
  {
    name: "FIFA+ (1080p) [Live]",
    tvgId: "FIFAPlus.uk@English",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/FIFA%2B_(2025).svg/960px-FIFA%2B_(2025).svg.png",
    url: "https://95cedebd.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/Vml6aW9fRklGQVBsdXNFbmdsaXNoX0hMUw/playlist.m3u8",
    category: "sports",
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

const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 64 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 64 });

// =========================================================
// EPG (Electronic Program Guide) Cache & XMLTV Parser
// =========================================================
const EPG_SOURCES = [
  'https://epgshare01.online/epgshare01/epg_ripper_IN4.xml.gz',
  'https://epgshare01.online/epgshare01/epg_ripper_IN1.xml.gz',
  'https://epg.pw/xmltv/epg_IN.xml'
];
const EPG_CACHE_TTL_MS = 30 * 60 * 1000;
let epgProgramsByChannel = new Map(); // normKey -> [{ startMs, stopMs, title, desc }]
let epgLogosByKey = new Map(); // normKey -> iconUrl
let epgLastFetch = 0;
let epgFetchPromise = null;

function normalizeEpgKey(str) {
  return (str || '')
    .replace(/\([^)]*\)|\[[^\]]*\]/g, '')
    .replace(/@[a-z0-9]+/gi, '')
    .replace(/\.(in|us|uk|ca|gb|au)$/i, '')
    .replace(/\b(hd|sd|fhd|uhd|4k|live|tv)\b/gi, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function parseXmltvDate(str) {
  // Format: YYYYMMDDHHmmss +0000
  const m = (str || '').match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-]\d{4})?/);
  if (!m) return 0;
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`;
  const tz = m[7] ? `${m[7].slice(0, 3)}:${m[7].slice(3)}` : 'Z';
  const ms = Date.parse(iso + tz);
  return Number.isNaN(ms) ? 0 : ms;
}

function decodeXmlEntities(str) {
  return (str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function fetchTextUrl(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { agent: httpsAgent, headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        fetchTextUrl(new URL(res.headers.location, url).href).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        try {
          const buf = Buffer.concat(chunks);
          const isGzip = url.endsWith('.gz') || (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b);
          const out = isGzip ? zlib.gunzipSync(buf).toString('utf8') : buf.toString('utf8');
          resolve(out);
        } catch (err) {
          reject(err);
        }
      });
    });
    req.setTimeout(15000, () => req.destroy(new Error('EPG timeout')));
    req.on('error', reject);
  });
}

async function refreshEpgCache() {
  if (epgFetchPromise) return epgFetchPromise;
  epgFetchPromise = (async () => {
    const nextMap = new Map();
    const now = Date.now();
    const minWindow = now - 6 * 3600 * 1000;
    const maxWindow = now + 24 * 3600 * 1000;

    for (const url of EPG_SOURCES) {
      try {
        const xml = await fetchTextUrl(url);
        const channelDisplayMap = new Map();
        const chRegex = /<channel\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/channel>/g;
        let chMatch;
        while ((chMatch = chRegex.exec(xml)) !== null) {
          const id = decodeXmlEntities(chMatch[1]);
          const body = chMatch[2];
          const dnMatch = body.match(/<display-name[^>]*>([\s\S]*?)<\/display-name>/);
          const disp = dnMatch ? decodeXmlEntities(dnMatch[1]).trim() : '';
          if (disp) channelDisplayMap.set(id, disp);
          const iconMatch = body.match(/<icon\s+src="([^"]+)"/);
          if (iconMatch && iconMatch[1].startsWith('http')) {
            const iconUrl = decodeXmlEntities(iconMatch[1]);
            for (const k of [normalizeEpgKey(id), id.toLowerCase().replace(/[^a-z0-9]/g, ''), disp ? normalizeEpgKey(disp) : '']) {
              if (k && !epgLogosByKey.has(k)) epgLogosByKey.set(k, iconUrl);
            }
          }
        }

        const progRegex = /<programme\s+([^>]+)>([\s\S]*?)<\/programme>/g;
        let match;
        while ((match = progRegex.exec(xml)) !== null) {
          const attrs = match[1];
          const startAttr = attrs.match(/start="([^"]+)"/);
          const stopAttr = attrs.match(/stop="([^"]+)"/);
          const chAttr = attrs.match(/channel="([^"]+)"/);
          if (!startAttr || !stopAttr || !chAttr) continue;

          const startMs = parseXmltvDate(startAttr[1]);
          const stopMs = parseXmltvDate(stopAttr[1]);
          if (!startMs || !stopMs || stopMs < minWindow || startMs > maxWindow) continue;

          const chId = decodeXmlEntities(chAttr[1]);
          const dispName = channelDisplayMap.get(chId) || '';
          const inner = match[2];
          const titleMatch = inner.match(/<title[^>]*>([\s\S]*?)<\/title>/);
          if (!titleMatch) continue;
          const title = decodeXmlEntities(titleMatch[1]).trim();
          const descMatch = inner.match(/<desc[^>]*>([\s\S]*?)<\/desc>/);
          const desc = descMatch ? decodeXmlEntities(descMatch[1]).trim() : '';

          const keys = new Set([
            normalizeEpgKey(chId),
            chId.toLowerCase().replace(/[^a-z0-9]/g, ''),
            dispName ? normalizeEpgKey(dispName) : '',
            dispName ? dispName.toLowerCase().replace(/[^a-z0-9]/g, '') : ''
          ]);
          for (const k of keys) {
            if (!k) continue;
            if (!nextMap.has(k)) nextMap.set(k, []);
            nextMap.get(k).push({ startMs, stopMs, title, desc });
          }
        }
      } catch (e) {
        console.warn('EPG fetch warning:', url, e.message);
      }
    }

    for (const [, list] of nextMap) {
      list.sort((a, b) => a.startMs - b.startMs);
    }
    if (nextMap.size > 0) {
      epgProgramsByChannel = nextMap;
      epgLastFetch = Date.now();
      console.log(`Loaded EPG schedules for ${nextMap.size} channel keys`);
    }
  })().finally(() => {
    epgFetchPromise = null;
  });
  return epgFetchPromise;
}

function getNowPlayingSnapshot() {
  const now = Date.now();
  const snapshot = {};
  for (const [key, list] of epgProgramsByChannel.entries()) {
    const idx = list.findIndex(p => p.startMs <= now && p.stopMs > now);
    if (idx !== -1) {
      const cur = list[idx];
      const next = list[idx + 1];
      const durationMin = Math.max(1, Math.round((cur.stopMs - cur.startMs) / 60000));
      const elapsedMin = Math.max(0, Math.round((now - cur.startMs) / 60000));
      const progressPct = Math.min(100, Math.max(0, Math.round(((now - cur.startMs) / (cur.stopMs - cur.startMs)) * 100)));
      snapshot[key] = {
        title: cur.title,
        desc: cur.desc,
        startMs: cur.startMs,
        stopMs: cur.stopMs,
        durationMin,
        elapsedMin,
        progressPct,
        nextTitle: next ? next.title : null,
        nextStartMs: next ? next.startMs : null
      };
    }
  }
  return snapshot;
}

function getUpcomingGuideSnapshot(hours = 6) {
  const now = Date.now();
  const endWindow = now + hours * 3600 * 1000;
  const guide = {};
  for (const [key, list] of epgProgramsByChannel.entries()) {
    const items = list.filter(p => p.stopMs > now && p.startMs <= endWindow).slice(0, 6);
    if (items.length) {
      guide[key] = items.map(p => ({
        title: p.title,
        desc: p.desc,
        startMs: p.startMs,
        stopMs: p.stopMs,
        durationMin: Math.max(1, Math.round((p.stopMs - p.startMs) / 60000)),
        isNow: p.startMs <= now && p.stopMs > now,
        progressPct: p.startMs <= now && p.stopMs > now
          ? Math.min(100, Math.max(0, Math.round(((now - p.startMs) / (p.stopMs - p.startMs)) * 100)))
          : 0
      }));
    }
  }
  return guide;
}

const EXTRA_CHANNEL_LOGOS = {
  etvcomedy: 'https://jiotvimages.cdn.jio.com/dare_images/images/ETV_Comedy.png',
  etvjosh: 'https://jiotvimages.cdn.jio.com/dare_images/images/ETV_Josh.png',
  etvnews: 'https://jiotvimages.cdn.jio.com/dare_images/images/ETV_News.png',
  etvmusic: 'https://etvcoin.s3.ap-south-1.amazonaws.com/uploads/channellogo1787822939Music-Logo-100x100-P.png',
  etvbeats: 'https://d3bd0tgyk368z1.cloudfront.net/etvimages/etvbeats/LG/Logowithtransparentbackground400%C3%97200.png',
  wowkidz: 'https://d229kpbsb5jevy.cloudfront.net/yupptvnew/content/common/channel/logos/mjvezt.png',
  wowkidztelugu: 'https://d229kpbsb5jevy.cloudfront.net/yupptvnew/content/common/channel/logos/mjvezt.png',
  wowkidzhindi: 'https://d229kpbsb5jevy.cloudfront.net/yupptvnew/content/common/channel/logos/mjvezt.png',
  ntvtelugu: 'https://dtil.tmsimg.com/assets/s154897_ld_h15_aa.png?lock=720x540',
  abnandhrajyoti: 'https://dtil.tmsimg.com/assets/s142517_ld_h15_aa.png?lock=720x540',
  teluguone: 'https://dvvlqr1rtlak3.cloudfront.net/TeluguOne/teluguone_logo_resized_400x200.png',
  bhakthitv: 'https://upload.wikimedia.org/wikipedia/en/6/61/Bhakthi_TV_logo.jpg'
};

function findChannelLogo(tvgId, name) {
  const keys = [
    tvgId ? tvgId.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') : '',
    normalizeEpgKey(tvgId || ''),
    normalizeEpgKey(name || ''),
    (name || '').replace(/\([^)]*\)|\[[^\]]*\]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
  ].filter(Boolean);
  for (const k of keys) {
    if (epgLogosByKey.has(k)) return epgLogosByKey.get(k);
    if (EXTRA_CHANNEL_LOGOS[k]) return EXTRA_CHANNEL_LOGOS[k];
  }
  return '';
}

// Pre-warm EPG cache in background on startup
refreshEpgCache().catch(() => {});

const ALLOW_PRIVATE_PROXY = process.env.ALLOW_PRIVATE_PROXY === 'true';
const proxyRateMap = new Map();

function isPrivateOrLocalIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  const lower = ip.toLowerCase();
  return lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80');
}

function checkProxyRateLimit(req) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  let entry = proxyRateMap.get(ip);
  if (!entry || now - entry.windowStart > 10000) {
    entry = { windowStart: now, count: 1 };
    proxyRateMap.set(ip, entry);
    if (proxyRateMap.size > 1000) proxyRateMap.clear();
    return true;
  }
  entry.count++;
  return entry.count <= 250;
}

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
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Unsupported protocol');
    }
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
    res.end('Invalid URL: ' + targetUrl);
    return;
  }

  if (!ALLOW_PRIVATE_PROXY) {
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.local') || (net.isIP(host) && isPrivateOrLocalIp(host))) {
      res.writeHead(403, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
      res.end('Blocked private/local proxy target');
      return;
    }
    dns.lookup(host, (dnsErr, address) => {
      if (!dnsErr && address && isPrivateOrLocalIp(address)) {
        res.writeHead(403, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
        res.end('Blocked private/local proxy target');
        return;
      }
      executeProxyRequest(parsed, targetUrl, req, res, redirectCount);
    });
    return;
  }
  executeProxyRequest(parsed, targetUrl, req, res, redirectCount);
}

function executeProxyRequest(parsed, targetUrl, req, res, redirectCount) {

  const client = parsed.protocol === 'https:' ? https : http;
  const options = {
    method: 'GET',
    agent: parsed.protocol === 'https:' ? httpsAgent : httpAgent,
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

        sendCompressed(req, res, 200, {
          'Content-Type': 'application/vnd.apple.mpegurl',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Cache-Control': 'no-cache'
        }, rewritten);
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
      let logo = '';
      const logoMatch = line.match(/tvg-logo="([^"]+)"/);
      if (logoMatch) logo = logoMatch[1];
      currentInfo = { name, tvgId, group, logo };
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
        logo: currentInfo.logo || '',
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
    if (!checkProxyRateLimit(req)) {
      res.writeHead(429, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
      res.end('Rate limit exceeded');
      return;
    }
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
        logo: c.logo || findChannelLogo(c.tvgId, c.name),
        url: c.url,
        languages: [{ code: 'tel', name: 'Telugu' }],
        categories: [c.category]
      }));
    } else if (type === 'wildlife') {
      result = CURATED_WILDLIFE.map(c => ({
        name: c.name,
        tvgId: c.tvgId,
        logo: c.logo || findChannelLogo(c.tvgId, c.name),
        url: c.url,
        languages: [{ code: 'eng', name: c.language }],
        categories: ['documentary', 'wildlife']
      }));
    } else if (type === 'kids') {
      result = CURATED_KIDS.map(c => ({
        name: c.name,
        tvgId: c.tvgId,
        logo: c.logo || findChannelLogo(c.tvgId, c.name),
        url: c.url,
        languages: [{ code: c.language.toLowerCase().substring(0, 3), name: c.language }],
        categories: ['kids']
      }));
    } else if (type === 'movies') {
      result = CURATED_MOVIES.map(c => ({
        name: c.name,
        tvgId: c.tvgId,
        logo: c.logo || findChannelLogo(c.tvgId, c.name),
        url: c.url,
        languages: [{ code: 'tel', name: c.language }],
        categories: ['movies']
      }));
    } else if (type === 'sports') {
      result = CURATED_SPORTS.map(c => ({
        name: c.name,
        tvgId: c.tvgId,
        logo: c.logo || findChannelLogo(c.tvgId, c.name),
        url: c.url,
        languages: [{ code: 'eng', name: c.language }],
        categories: ['sports']
      }));
    }
    sendCompressed(req, res, 200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' }, JSON.stringify(result));
    return;
  }

  // API: EPG Now Playing snapshot for all channels
  if (reqPath === '/api/epg/now') {
    if (Date.now() - epgLastFetch > EPG_CACHE_TTL_MS) {
      refreshEpgCache().catch(() => {});
    }
    const snapshot = getNowPlayingSnapshot();
    sendCompressed(req, res, 200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=30' }, JSON.stringify(snapshot));
    return;
  }

  // API: EPG Upcoming TV Guide (next 6 hours)
  if (reqPath === '/api/epg/guide') {
    if (Date.now() - epgLastFetch > EPG_CACHE_TTL_MS) {
      refreshEpgCache().catch(() => {});
    }
    const guide = getUpcomingGuideSnapshot(6);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(guide));
    return;
  }

  // API: list playlists
  if (reqPath === '/api/playlists') {
    const streamsDir = path.join(__dirname, '..', 'streams');
    const files = fs.existsSync(streamsDir) ? fs.readdirSync(streamsDir).filter(f => f.endsWith('.m3u')).sort() : [];
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(files));
    return;
  }

  // API: get enriched channels from a playlist
  if (reqPath === '/api/channels') {
    const playlist = path.basename(urlObj.searchParams.get('playlist') || 'in.m3u');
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
    sendCompressed(req, res, 200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, JSON.stringify(langs));
    return;
  }

  // API: list categories
  if (reqPath === '/api/categories') {
    sendCompressed(req, res, 200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, JSON.stringify(categoriesData));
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
    const isCompressible = ['.html', '.js', '.css', '.json', '.m3u', '.m3u8', '.svg'].includes(ext);
    if (isCompressible) {
      sendCompressed(req, res, 200, { 'Content-Type': contentType, 'Access-Control-Allow-Origin': '*' }, data);
    } else {
      res.writeHead(200, { 'Content-Type': contentType, 'Access-Control-Allow-Origin': '*' });
      res.end(data);
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log(`IPTV Server running at http://${HOST}:${PORT}`);
  console.log(`- Modern Player: http://localhost:${PORT}`);
  console.log(`- Backup/Classic UI: http://localhost:${PORT}/legacy`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const netInfo of nets[name] || []) {
      if (netInfo.family === 'IPv4' && !netInfo.internal) {
        console.log(`- LAN / Mobile (${name}): http://${netInfo.address}:${PORT}`);
        console.log(`- Android TV (TV Lite): http://${netInfo.address}:${PORT}/?tv=1`);
        console.log(`- TV Classic UI: http://${netInfo.address}:${PORT}/legacy`);
      }
    }
  }
});
