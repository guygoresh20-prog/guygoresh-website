/**
 * guygoresh.com inquiry handler (Google Apps Script web app, Guy's own Google account).
 * Receives the website form, sends Guy a branded "lead card" email from his own Gmail.
 * No third-party service, no cost. Deploy: Execute as "Me", access "Anyone".
 */
var TO = 'guygoresh20@gmail.com';
var TZ = 'America/Los_Angeles';
var LOGO = 'https://cdn.jsdelivr.net/gh/guygoresh20-prog/guygoresh-website@main/img/email/wordmark-ivory.png';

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
    '<tr>' + cell('Heard about Guy', heard || '<span style="color:' + C.soft + '">Not answered</span>') + cell('', '') + '</tr>' +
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
    '\nBest time to call: ' + clean_(p.call_time) + '\nHeard about Guy: ' + (heardRaw || 'Not answered') + '\n\nNote: ' + clean_(p.notes) + '\n\nReceived ' + received + ' (Los Angeles) via guygoresh.com';

  var data = {
    logo: LOGO, name: clean_(p.name) || 'New inquiry',
    dateCity: (dateLine || 'Wedding date not set') + (clean_(p.city) ? '  \u00b7  ' + clean_(p.city) : ''),
    countdown: countdown,
    rows: [[['Service', clean_(p.service)], ['Venue', clean_(p.venue)]],
           [['Phone', phone], ['Best time to call', clean_(p.call_time)]],
           [['Email', email], ['City', clean_(p.city)]],
           [['Heard about Guy', heardRaw || 'Not answered'], ['', '']]],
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

var IMG = 'https://cdn.jsdelivr.net/gh/guygoresh20-prog/guygoresh-website@main/img/email/';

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
  var pres = UrlFetchApp.fetchAll(layouts.map(function (L, i) {
    return req(base, 'post', { title: 'temp lead card (auto-deleted)', pageSize: { width: pt_(CW), height: pt_(L.h) } });
  })).map(function (r) { return ok(r, 'create'); });
  try {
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
    UrlFetchApp.fetchAll(pres.map(function (P) { return req('https://www.googleapis.com/drive/v3/files/' + P.presentationId, 'delete'); }));
  }
}

if (typeof module !== 'undefined') module.exports = { buildEmail: buildEmail, cardLayout_: cardLayout_, footLayout_: footLayout_, imageHtml_: imageHtml_ };

// Manual test: run once from the editor to preview the lead card in Gmail.
function sendTestLeadCard() {
  sendLeadCard_({heard_from:'Instagram', name:'TEST - Sarah & Daniel (sample)', phone:'(310) 555-0142', email:'guygoresh20@gmail.com', wedding_date:'2027-06-20', city:'Beverly Hills', venue:'TEST venue', service:'Chuppah + 30-minute performance', call_time:'Weekday evening', notes:'TEST lead card from the editor. Not a real client.'});
}
