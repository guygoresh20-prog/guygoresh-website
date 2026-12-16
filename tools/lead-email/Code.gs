/**
 * guygoresh.com inquiry handler (Google Apps Script web app, Guy's own Google account).
 * Receives the website form, sends Guy a branded "lead card" email from his own Gmail.
 * No third-party service, no cost. Deploy: Execute as "Me", access "Anyone".
 */
var TO = 'guygoresh20@gmail.com';
var TZ = 'America/Los_Angeles';
var LOGO = 'https://cdn.jsdelivr.net/gh/guygoresh20-prog/guygoresh-website@9abb934fa6e90dbe94a2686f0eb571e5f796c3e2/img/email/wordmark-ivory.png';

function doPost(e) {
  var p = (e && e.parameter) || {};
  try {
    // Spam protection: honeypot field, and forms filled faster than 3 seconds.
    if (p._honey) return json_({ success: 'true' });
    var t = parseInt(p._t || '0', 10);
    if (t && Date.now() - t < 3000) return json_({ success: 'true' });
    if (!clean_(p.name) || (!clean_(p.phone) && !clean_(p.email))) {
      return json_({ success: 'false', message: 'missing fields' });
    }
    sendLeadCard_(p);
    return json_({ success: 'true' });
  } catch (err) {
    // Never lose a lead: fall back to a plain email with the raw fields.
    MailApp.sendEmail(TO, 'Website inquiry (fallback)', JSON.stringify(p, null, 2) + '\n\n' + err);
    return json_({ success: 'true' });
  }
}

function doGet() { return json_({ ok: true }); }

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- template (pure JS, also used for local previews) ---------- */

function clean_(s) { return String(s == null ? '' : s).trim().slice(0, 2000); }
function esc_(s) {
  return clean_(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
var DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function laParts_(d) {
  // Date parts in Los Angeles time without relying on Utilities (works in Node too).
  var f = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: '2-digit', weekday: 'long', hour12: true });
  var o = {}; f.formatToParts(d).forEach(function (x) { o[x.type] = x.value; });
  return o;
}

function buildEmail(p, now) {
  var name = esc_(p.name) || 'New inquiry';
  var phone = clean_(p.phone), email = clean_(p.email);
  var digits = phone.replace(/\D/g, '');
  if (digits.length === 10) digits = '1' + digits;

  // Wedding date
  var dateLine = '', dateShort = 'date not set', countdown = '';
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean_(p.wedding_date));
  if (m) {
    var wd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    dateLine = DAYS[wd.getUTCDay()] + ', ' + MONTHS[wd.getUTCMonth()] + ' ' + (+m[3]) + ', ' + m[1];
    dateShort = MONTHS[wd.getUTCMonth()].slice(0, 3) + ' ' + (+m[3]) + ', ' + m[1];
    var np = laParts_(now);
    var today = Date.UTC(+np.year, +np.month - 1, +np.day);
    var days = Math.round((wd - today) / 86400000);
    countdown = days > 1 ? days + ' days away' : days === 1 ? 'Tomorrow' : days === 0 ? 'Today' : 'Date has passed';
  }
  var city = esc_(p.city), venue = esc_(p.venue);
  var heardRaw = clean_(p.heard_from) + (clean_(p.heard_other) ? (clean_(p.heard_from) ? ': ' : '') + clean_(p.heard_other) : '');
  var heard = esc_(heardRaw);
  // Ad click (hidden fields from the landing URL). Empty for organic visits.
  var adRaw = [clean_(p.utm_source), clean_(p.utm_medium), clean_(p.utm_campaign)].filter(String).join(' / ') +
    (clean_(p.utm_term) ? ' · keyword "' + clean_(p.utm_term) + '"' : '') + (p.gclid ? ' · Google click ' + clean_(p.gclid) : '') + (p.gbraid ? ' · Google click (gbraid) ' + clean_(p.gbraid) : '') + (p.wbraid ? ' · Google click (wbraid) ' + clean_(p.wbraid) : '') + (p.msclkid ? ' · Microsoft click' : '') + (p.fbclid ? ' · Meta click' : '');
  adRaw = adRaw.replace(/^ · /, '');
  var ad = esc_(adRaw);
  var rp = laParts_(now);
  var received = rp.weekday + ', ' + MONTHS[+rp.month - 1].slice(0, 3) + ' ' + rp.day + ', ' + rp.hour + ':' + rp.minute + ' ' + rp.dayPeriod;

  var subject = 'New inquiry · ' + clean_(p.name) + ' · ' + dateShort + (clean_(p.city) ? ' · ' + clean_(p.city) : '');

  var C = { ink: '#121110', ivory: '#F5F1EA', paper: '#FBF9F5', champ: '#9C8456', stone: '#D9D1C3', soft: '#6B655C', bg: '#ECE7DE' };
  var serif = "'Cormorant Garamond', 'Times New Roman', Times, Georgia, serif";
  var sans = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif";
  var label = 'font-family:' + sans + ';font-size:10px;letter-spacing:2.4px;text-transform:uppercase;color:' + C.champ + ';';

  function cell(k, v) {
    if (!k) return '<td style="padding:14px 0;border-top:1px solid ' + C.stone + ';width:50%"></td>';
    return '<td valign="top" style="padding:14px 0;border-top:1px solid ' + C.stone + ';width:50%;padding-right:12px">' +
      '<div style="' + label + 'color:' + C.soft + '">' + k + '</div>' +
      '<div style="font-family:' + sans + ';font-size:15px;line-height:22px;color:' + C.ink + ';padding-top:4px">' + (v || '<span style="color:' + C.soft + '">—</span>') + '</div></td>';
  }
  function btn(href, text, solid) {
    return '<td width="25%" style="padding:4px;width:25%"><a href="' + href + '" style="display:block;text-align:center;font-family:' + sans +
      ';font-size:13px;letter-spacing:.6px;text-decoration:none;padding:13px 6px;border:1px solid ' + C.ink + ';' +
      (solid ? 'background:' + C.ink + ';color:' + C.ivory + ';' : 'background:transparent;color:' + C.ink + ';') + '">' + text + '</a></td>';
  }

  var replySubj = encodeURIComponent('Your wedding' + (dateLine ? ' on ' + dateShort : '') + ' · Guy Goresh');
  var buttons = [];
  if (phone) {
    buttons.push(btn('tel:+' + digits, 'Call', true));
    buttons.push(btn('sms:+' + digits, 'Text', false));
    buttons.push(btn('https://wa.me/' + digits, 'WhatsApp', false));
  }
  if (email) buttons.push(btn('mailto:' + encodeURIComponent(email) + '?subject=' + replySubj, 'Email', false));

  var notes = esc_(p.notes).replace(/\n/g, '<br>');

  var html =
'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>' +
'<body style="margin:0;padding:0;background:' + C.bg + '">' +
'<div style="display:none;max-height:0;overflow:hidden">' + esc_(dateLine || 'Date not set') + (city ? ' · ' + city : '') + (venue ? ' · ' + venue : '') + ' · ' + esc_(p.service) + '</div>' +
'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + C.bg + '"><tr><td align="center" style="padding:28px 12px">' +
'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:' + C.paper + ';border:1px solid ' + C.stone + '">' +
  // header
  '<tr><td align="center" style="background:' + C.ink + ';padding:30px 24px 24px">' +
    '<img src="' + LOGO + '" width="210" alt="GUY GORESH" style="display:block;width:210px;max-width:70%;height:auto;border:0;color:' + C.ivory + ';font-family:' + serif + ';font-size:20px;letter-spacing:6px">' +
    '<div style="' + label + 'padding-top:16px">New wedding inquiry</div>' +
  '</td></tr>' +
  // hero
  '<tr><td style="padding:34px 28px 8px">' +
    '<div style="font-family:' + serif + ';font-size:34px;line-height:40px;color:' + C.ink + ';font-weight:400">' + name + '</div>' +
    '<div style="font-family:' + serif + ';font-style:italic;font-size:20px;line-height:28px;color:' + C.ink + ';padding-top:10px">' +
      (dateLine ? esc_(dateLine) : 'Wedding date not set') + (city ? ' &nbsp;·&nbsp; ' + city : '') + '</div>' +
    (countdown ? '<div style="' + label + 'padding-top:12px">' + countdown + '</div>' : '') +
  '</td></tr>' +
  // details
  '<tr><td style="padding:22px 28px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
    '<tr>' + cell('Service', esc_(p.service)) + cell('Venue', venue) + '</tr>' +
    '<tr>' + cell('Phone', phone ? '<a href="tel:+' + digits + '" style="color:' + C.ink + ';text-decoration:none">' + esc_(phone) + '</a>' : '') +
             cell('Best time to call', esc_(p.call_time)) + '</tr>' +
    '<tr>' + cell('Email', email ? '<a href="mailto:' + esc_(email) + '" style="color:' + C.ink + ';text-decoration:none;word-break:break-all">' + esc_(email) + '</a>' : '') +
             cell('City', city) + '</tr>' +
    '<tr>' + cell('Heard about Guy', heard || '<span style="color:' + C.soft + '">Not answered</span>') + cell(ad ? 'Ad click' : '', ad) + '</tr>' +
  '</table></td></tr>' +
  // notes
  (notes ? '<tr><td style="padding:10px 28px 6px"><div style="background:' + C.ivory + ';border-left:2px solid ' + C.champ + ';padding:16px 18px">' +
    '<div style="' + label + 'color:' + C.soft + '">Their note</div>' +
    '<div style="font-family:' + serif + ';font-size:18px;line-height:26px;color:' + C.ink + ';padding-top:6px">' + notes + '</div></div></td></tr>' : '') +
  // actions
  (buttons.length ? '<tr><td style="padding:22px 24px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' + buttons.join('') + '</tr></table></td></tr>' : '') +
  '<tr><td style="padding:6px 28px 30px;font-family:' + sans + ';font-size:12px;line-height:18px;color:' + C.soft + '">Pricing is discussed by phone only. Reply to this email to answer them directly.</td></tr>' +
  // footer
  '<tr><td style="border-top:1px solid ' + C.stone + ';padding:16px 28px;font-family:' + sans + ';font-size:11px;letter-spacing:.4px;color:' + C.soft + '">Received ' + received + ' (Los Angeles) &nbsp;·&nbsp; via <a href="https://guygoresh.com" style="color:' + C.soft + ';text-decoration:none">guygoresh.com</a></td></tr>' +
'</table></td></tr></table></body></html>';

  var text = 'New wedding inquiry\n\n' + clean_(p.name) + '\n' + (dateLine || 'Date not set') + (clean_(p.city) ? ' · ' + clean_(p.city) : '') +
    '\n\nService: ' + clean_(p.service) + '\nVenue: ' + clean_(p.venue) + '\nPhone: ' + phone + '\nEmail: ' + email +
    '\nBest time to call: ' + clean_(p.call_time) + '\nHeard about Guy: ' + (heardRaw || 'Not answered') + (adRaw ? '\nAd click: ' + adRaw + ((clean_(p.landing_page) || clean_(p.page)) ? ' (landed on ' + (clean_(p.landing_page) || clean_(p.page)) + ')' : '') : '') + '\n\nNote: ' + clean_(p.notes) + '\n\nReceived ' + received + ' (Los Angeles) via guygoresh.com';

  var data = {
    logo: LOGO, name: clean_(p.name) || 'New inquiry',
    dateCity: (dateLine || 'Wedding date not set') + (clean_(p.city) ? '  \u00b7  ' + clean_(p.city) : ''),
    countdown: countdown,
    rows: [[['Service', clean_(p.service)], ['Venue', clean_(p.venue)]],
           [['Phone', phone], ['Best time to call', clean_(p.call_time)]],
           [['Email', email], ['City', clean_(p.city)]],
           [['Heard about Guy', heardRaw || 'Not answered'], [adRaw ? 'Ad click' : '', adRaw]]],
    note: clean_(p.notes),
    received: 'Received ' + received + ' (Los Angeles)  \u00b7  via guygoresh.com',
    links: { call: phone ? 'tel:+' + digits : '', text: phone ? 'sms:+' + digits : '', whatsapp: phone ? 'https://wa.me/' + digits : '',
             email: email ? 'mailto:' + encodeURIComponent(email) + '?subject=' + replySubj : '' },
    preheader: (dateLine || 'Date not set') + (clean_(p.city) ? ' \u00b7 ' + clean_(p.city) : '') + (clean_(p.venue) ? ' \u00b7 ' + clean_(p.venue) : '') + ' \u00b7 ' + clean_(p.service)
  };
  return { subject: subject, html: html, text: text, data: data };
}

/* ---------- image lead card (Gmail phone app safe: fonts + dark mode) ---------- */
// Glyph widths (1/1000 em, step 12) for ASCII 32..126: Times New Roman (Liberation metrics) and Inter.
var FW_ = {
  serif: "9@FNNie3@@NS9@9;NNNNNNNNNN;;SSSIq`\\\\`WR``@D`Wn``R`\\RW``s``W@;@KN@ININI@NN;;N;eNNNN@D;NN`NNIL5LQ",
  serifI: "9@GNNie6@@N\\9@9;NNNNNNNNNN@@\\\\\\NqWW\\`WW``@I\\Ri\\`W`WNR`WiWRRD;DGN@NNINI;NN;;I;`NNNNDD;NI\\IIDE;EQ",
  sans: ";<KYYvZ=BBN[<J<BYFWWZWXSXX<=[[[Ot][a`VUbb:T\\SocdYdZYZb]v]]XBBBKJ?SWTWUCWU88R8mUVWWCP?UShQSRH@H["
};
function tw_(s, kind, size) {
  var t = FW_[kind], w = 0;
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    w += (c >= 32 && c < 127) ? (t.charCodeAt(c - 32) - 36) * 12 : (c === 0x2009 ? 200 : 600);
  }
  return w / 1000 * size;
}
// Number of lines a paragraph wraps to (greedy, like Slides). Slightly conservative.
function lines_(s, kind, size, maxW) {
  var max = maxW * 0.985, n = 0;
  String(s).split('\n').forEach(function (para) {
    var words = para.split(' '), cur = 0, sp = tw_(' ', kind, size); n++;
    words.forEach(function (w) {
      var ww = tw_(w, kind, size);
      while (ww > max) { if (cur > 0) { n++; cur = 0; } ww -= max; n++; }
      if (cur === 0) cur = ww;
      else if (cur + sp + ww <= max) cur += sp + ww;
      else { n++; cur = ww; }
    });
  });
  return n;
}
function spaced_(s) { return s.toUpperCase().split('').join(' ').replace(/   /g, '     '); }

var CW = 380, CP = 28; // card width and side padding, in pt
var COL = { ink: '#121110', ivory: '#F5F1EA', paper: '#FBF9F5', champ: '#9C8456', stone: '#D9D1C3', soft: '#6B655C', bg: '#ECE7DE' };
var LOGO_W = 190, LOGO_H = 190 * 52 / 560;

// Returns {h, els}: absolute-positioned elements for the card (header .. note).
function cardLayout_(d) {
  var els = [], y, inner = CW - 2 * CP;
  function T(o) { els.push(Object.assign({ t: 'text', ls: 100, align: 'START' }, o)); }
  els.push({ t: 'rect', x: 0, y: 0, w: CW, h: 100, fill: COL.ink });
  els.push({ t: 'img', x: (CW - LOGO_W) / 2, y: 30, w: LOGO_W, h: LOGO_H, url: d.logo });
  T({ x: 0, y: 64, w: CW, h: 14, text: spaced_('New wedding inquiry'), font: 'Inter', size: 9.5, color: COL.champ, align: 'CENTER' });
  y = 134;
  var nl = lines_(d.name, 'serif', 32, inner);
  T({ x: CP, y: y, w: inner, h: nl * 38, text: d.name, font: 'Times New Roman', size: 32, color: COL.ink, ls: 103 });
  y += nl * 38 + 8;
  var dl = lines_(d.dateCity, 'serifI', 19, inner);
  T({ x: CP, y: y, w: inner, h: dl * 27, text: d.dateCity, font: 'Times New Roman', size: 19, italic: true, color: COL.ink, ls: 123 });
  y += dl * 27;
  if (d.countdown) {
    y += 10;
    T({ x: CP, y: y, w: inner, h: 14, text: spaced_(d.countdown), font: 'Inter', size: 9.5, color: COL.champ });
    y += 14;
  }
  y += 24;
  var colW = inner / 2, valW = colW - 12;
  d.rows.forEach(function (r) {
    els.push({ t: 'rect', x: CP, y: y, w: inner, h: 0.75, fill: COL.stone });
    y += 14;
    var h = 0;
    r.forEach(function (c, i) {
      if (!c[0]) return;
      var x = CP + i * colW;
      T({ x: x, y: y, w: valW, h: 14, text: spaced_(c[0]), font: 'Inter', size: 9.5, color: COL.soft });
      var v = c[1] || '—', n = lines_(v, 'sans', 14.5, valW);
      T({ x: x, y: y + 19, w: valW, h: n * 21, text: v, font: 'Inter', size: 14.5, color: c[1] ? COL.ink : COL.soft, ls: 120 });
      h = Math.max(h, 19 + n * 21);
    });
    y += h + 13;
  });
  if (d.note) {
    y += 10;
    var nw = inner - 36, nn = lines_(d.note, 'serif', 17, nw), bh = 16 + 18 + nn * 25 + 16;
    els.push({ t: 'rect', x: CP, y: y, w: inner, h: bh, fill: COL.ivory });
    els.push({ t: 'rect', x: CP, y: y, w: 2, h: bh, fill: COL.champ });
    T({ x: CP + 20, y: y + 16, w: nw, h: 14, text: spaced_('Their note'), font: 'Inter', size: 9.5, color: COL.soft });
    T({ x: CP + 20, y: y + 34, w: nw, h: nn * 25, text: d.note, font: 'Times New Roman', size: 17, color: COL.ink, ls: 128 });
    y += bh;
  }
  return { h: Math.ceil(y + 6), els: els };
}

// Footer: pricing line + received line.
function footLayout_(d) {
  var els = [], inner = CW - 2 * CP, y = 4;
  function T(o) { els.push(Object.assign({ t: 'text', ls: 100, align: 'START' }, o)); }
  var t1 = 'Pricing is discussed by phone only. Reply to this email to answer them directly.';
  var n1 = lines_(t1, 'sans', 11.5, inner);
  T({ x: CP, y: y, w: inner, h: n1 * 17, text: t1, font: 'Inter', size: 11.5, color: COL.soft, ls: 122 });
  y += n1 * 17 + 26;
  els.push({ t: 'rect', x: 0, y: y, w: CW, h: 0.75, fill: COL.stone });
  y += 15;
  var t2 = d.received;
  var n2 = lines_(t2, 'sans', 10.5, inner);
  T({ x: CP, y: y, w: inner, h: n2 * 16, text: t2, font: 'Inter', size: 10.5, color: COL.soft, ls: 126 });
  y += n2 * 16 + 15;
  return { h: Math.ceil(y), els: els };
}

/* ---------- sending ---------- */

var BASE_PPTX_ = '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';

var IMG = 'https://cdn.jsdelivr.net/gh/guygoresh20-prog/guygoresh-website@9abb934fa6e90dbe94a2686f0eb571e5f796c3e2/img/email/';

// Sends the lead card. Primary: the card is rendered as an image (Google Slides in Guy's own
// Drive, temp file deleted right after) so fonts and colours look identical in every Gmail app,
// including phones in dark mode. If rendering fails for any reason, the HTML card is sent instead.
function sendLeadCard_(p) {
  var mail = buildEmail(p, new Date());
  var opts = { htmlBody: mail.html, name: 'guygoresh.com' };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean_(p.email))) opts.replyTo = clean_(p.email);
  try {
    var blobs = renderPngs_([cardLayout_(mail.data), footLayout_(mail.data)]);
    opts.htmlBody = imageHtml_(mail.data);
    opts.inlineImages = { card: blobs[0], foot: blobs[1] };
  } catch (err) {
    console.error('image card failed, sending HTML card: ' + err);
  }
  MailApp.sendEmail(TO, mail.subject, mail.text, opts);
}

function imageHtml_(d) {
  var bg = 'background-color:' + COL.bg + ';background-image:linear-gradient(' + COL.bg + ',' + COL.bg + ');';
  var paper = 'background-color:' + COL.paper + ';background-image:linear-gradient(' + COL.paper + ',' + COL.paper + ');';
  var img = 'display:block;width:100%;height:auto;border:0;outline:none;';
  var alt = (d.name + ', ' + d.dateCity + ', ' + d.rows.map(function (r) { return r.map(function (c) { return c[0] + ': ' + (c[1] || '-'); }).join(', '); }).join(', ')).replace(/"/g, '&quot;').replace(/</g, '&lt;');
  var slots = [['call', 'Call', 'left', '28.16%'], ['text', 'Text', 'mid', '21.84%'], ['whatsapp', 'WhatsApp', 'mid', '21.84%'], ['email', 'Email', 'right', '28.16%']];
  var btns = slots.map(function (b) {
    var href = d.links[b[0]];
    var im = '<img src="' + IMG + (href ? 'btn-' + b[0] : 'btn-blank-' + b[2]) + '.png" alt="' + (href ? b[1] : '') + '" width="100%" style="' + img + '">';
    return '<td width="' + b[3] + '" style="width:' + b[3] + ';padding:0;' + paper + '">' + (href ? '<a href="' + href + '" style="text-decoration:none">' + im + '</a>' : im) + '</td>';
  }).join('');
  return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"></head>' +
    '<body style="margin:0;padding:0;' + bg + '">' +
    '<div style="display:none;max-height:0;overflow:hidden">' + esc_(d.preheader) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="' + bg + '"><tr><td align="center" style="padding:24px 10px;' + bg + '">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;border:1px solid ' + COL.stone + ';' + paper + '">' +
    '<tr><td colspan="4" style="padding:0"><img src="cid:card" alt="' + alt + '" width="460" style="' + img + '"></td></tr>' +
    '<tr>' + btns + '</tr>' +
    '<tr><td colspan="4" style="padding:0"><img src="cid:foot" alt="Pricing is discussed by phone only. Reply to this email to answer them directly." width="460" style="' + img + '"></td></tr>' +
    '</table></td></tr></table></body></html>';
}

function rgb_(hex) { var n = parseInt(hex.slice(1), 16); return { red: (n >> 16 & 255) / 255, green: (n >> 8 & 255) / 255, blue: (n & 255) / 255 }; }
function pt_(v) { return { magnitude: v, unit: 'PT' }; }
function box_(pageId, e, dx, dy, dw, dh) {
  return { pageObjectId: pageId, size: { width: pt_(e.w + dw), height: pt_(Math.max(e.h + dh, 1)) },
           transform: { scaleX: 1, scaleY: 1, translateX: e.x + dx, translateY: e.y + dy, unit: 'PT' } };
}
function elReqs_(pageId, els, prefix) {
  var R = [];
  els.forEach(function (e, i) {
    var id = prefix + i;
    if (e.t === 'rect') {
      R.push({ createShape: { objectId: id, shapeType: 'RECTANGLE', elementProperties: box_(pageId, e, 0, 0, 0, 0) } });
      R.push({ updateShapeProperties: { objectId: id, shapeProperties: { shapeBackgroundFill: { solidFill: { color: { rgbColor: rgb_(e.fill) } } }, outline: { propertyState: 'NOT_RENDERED' } }, fields: 'shapeBackgroundFill.solidFill.color,outline.propertyState' } });
    } else if (e.t === 'img') {
      R.push({ createImage: { objectId: id, url: e.url, elementProperties: box_(pageId, e, 0, 0, 0, 0) } });
    } else {
      // Slides text boxes have 7.2pt side and 3.6pt top/bottom insets: grow the box to compensate.
      R.push({ createShape: { objectId: id, shapeType: 'TEXT_BOX', elementProperties: box_(pageId, e, -7.2, -3.6, 14.4, 7.2) } });
      R.push({ insertText: { objectId: id, text: e.text } });
      R.push({ updateTextStyle: { objectId: id, textRange: { type: 'ALL' }, style: { weightedFontFamily: { fontFamily: e.font, weight: 400 }, fontSize: pt_(e.size), foregroundColor: { opaqueColor: { rgbColor: rgb_(e.color) } }, italic: !!e.italic }, fields: 'weightedFontFamily,fontSize,foregroundColor,italic' } });
      var rtl = /^[^A-Za-z]*[֐-׿]/.test(e.text);
      R.push({ updateParagraphStyle: { objectId: id, textRange: { type: 'ALL' }, style: { alignment: e.align, lineSpacing: e.ls, spaceAbove: pt_(0), spaceBelow: pt_(0), direction: rtl ? 'RIGHT_TO_LEFT' : 'LEFT_TO_RIGHT' }, fields: 'alignment,lineSpacing,spaceAbove,spaceBelow,direction' } });
      R.push({ updateShapeProperties: { objectId: id, shapeProperties: { contentAlignment: 'TOP', autofit: { autofitType: 'NONE' } }, fields: 'contentAlignment,autofit.autofitType' } });
    }
  });
  return R;
}

// Renders each layout as a PNG via temporary Google Slides files (created and deleted by this script only).
function renderPngs_(layouts) {
  var H = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  var base = 'https://slides.googleapis.com/v1/presentations';
  function req(url, method, body) {
    var o = { url: url, method: method || 'get', headers: H, muteHttpExceptions: true };
    if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
    return o;
  }
  function ok(r, what) { if (r.getResponseCode() !== 200) throw new Error(what + ' ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 300)); return JSON.parse(r.getContentText()); }
  // Slides API ignores pageSize on create, so each card starts as a tiny .pptx with the exact page size,
  // converted to Google Slides on upload (the file is owned by this script and deleted below).
  var pres = UrlFetchApp.fetchAll(layouts.map(function (L, i) {
    var files = Utilities.unzip(Utilities.newBlob(Utilities.base64Decode(BASE_PPTX_), 'application/zip', 'base.zip')).map(function (b) {
      if (b.getName() !== 'ppt/presentation.xml') return b;
      var x = b.getDataAsString().replace(/<p:sldSz[^>]*\/>/, '<p:sldSz cx="' + Math.round(CW * 12700) + '" cy="' + Math.round(L.h * 12700) + '"/>');
      return Utilities.newBlob(x, 'application/xml', 'ppt/presentation.xml');
    });
    var pptx = Utilities.zip(files, 'card.pptx').getBytes();
    var bd = 'leadcard' + Date.now() + i;
    var head = '--' + bd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify({ name: 'temp lead card (auto-deleted)', mimeType: 'application/vnd.google-apps.presentation' }) +
      '\r\n--' + bd + '\r\nContent-Type: application/vnd.openxmlformats-officedocument.presentationml.presentation\r\n\r\n';
    var body = Utilities.newBlob(head).getBytes().concat(pptx).concat(Utilities.newBlob('\r\n--' + bd + '--').getBytes());
    return { url: 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', method: 'post', headers: H,
             contentType: 'multipart/related; boundary=' + bd, payload: body, muteHttpExceptions: true };
  })).map(function (r) { return ok(r, 'upload').id; });
  try {
    pres = UrlFetchApp.fetchAll(pres.map(function (id) { return req(base + '/' + id + '?fields=presentationId,slides(objectId,pageElements(objectId))'); }))
      .map(function (r) { return ok(r, 'open'); });
    UrlFetchApp.fetchAll(pres.map(function (P, i) {
      var s = P.slides[0], R = [];
      (s.pageElements || []).forEach(function (pe) { R.push({ deleteObject: { objectId: pe.objectId } }); });
      R.push({ updatePageProperties: { objectId: s.objectId, pageProperties: { pageBackgroundFill: { solidFill: { color: { rgbColor: rgb_(COL.paper) } } } }, fields: 'pageBackgroundFill.solidFill.color' } });
      return req(base + '/' + P.presentationId + ':batchUpdate', 'post', { requests: R.concat(elReqs_(s.objectId, layouts[i].els, 'el_' + i + '_')) });
    })).forEach(function (r) { ok(r, 'update'); });
    var urls = UrlFetchApp.fetchAll(pres.map(function (P) {
      return req(base + '/' + P.presentationId + '/pages/' + P.slides[0].objectId + '/thumbnail?thumbnailProperties.mimeType=PNG&thumbnailProperties.thumbnailSize=LARGE');
    })).map(function (r) { return ok(r, 'thumbnail').contentUrl; });
    return UrlFetchApp.fetchAll(urls.map(function (u) { return { url: u, muteHttpExceptions: true }; })).map(function (r, i) {
      if (r.getResponseCode() !== 200) throw new Error('image ' + r.getResponseCode());
      return r.getBlob().setName(i ? 'details.png' : 'inquiry.png');
    });
  } finally {
    UrlFetchApp.fetchAll(pres.map(function (P) { return req('https://www.googleapis.com/drive/v3/files/' + (P.presentationId || P), 'delete'); }));
  }
}

if (typeof module !== 'undefined') module.exports = { buildEmail: buildEmail, cardLayout_: cardLayout_, footLayout_: footLayout_, imageHtml_: imageHtml_ };

// Manual test: run once from the editor to preview the lead card in Gmail.
function sendTestLeadCard() {
  sendLeadCard_({heard_from:'Instagram', name:'TEST - Sarah & Daniel (sample)', phone:'(310) 555-0142', email:'guygoresh20@gmail.com', wedding_date:'2027-06-20', city:'Beverly Hills', venue:'TEST venue', service:'Chuppah + 30-minute performance', call_time:'Weekday evening', notes:'TEST lead card from the editor. Not a real client.'});
}
