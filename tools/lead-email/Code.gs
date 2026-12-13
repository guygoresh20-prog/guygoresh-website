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
    var mail = buildEmail(p, new Date());
    var opts = { htmlBody: mail.html, name: 'guygoresh.com' };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean_(p.email))) opts.replyTo = clean_(p.email);
    MailApp.sendEmail(TO, mail.subject, mail.text, opts);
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
  var rp = laParts_(now);
  var received = rp.weekday + ', ' + MONTHS[+rp.month - 1].slice(0, 3) + ' ' + rp.day + ', ' + rp.hour + ':' + rp.minute + ' ' + rp.dayPeriod;

  var subject = 'New inquiry · ' + clean_(p.name) + ' · ' + dateShort + (clean_(p.city) ? ' · ' + clean_(p.city) : '');

  var C = { ink: '#121110', ivory: '#F5F1EA', paper: '#FBF9F5', champ: '#9C8456', stone: '#D9D1C3', soft: '#6B655C', bg: '#ECE7DE' };
  var serif = "'Cormorant Garamond', 'Times New Roman', Times, Georgia, serif";
  var sans = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif";
  var label = 'font-family:' + sans + ';font-size:10px;letter-spacing:2.4px;text-transform:uppercase;color:' + C.champ + ';';

  function cell(k, v) {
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
    '\nBest time to call: ' + clean_(p.call_time) + '\n\nNote: ' + clean_(p.notes) + '\n\nReceived ' + received + ' (Los Angeles) via guygoresh.com';

  return { subject: subject, html: html, text: text };
}

if (typeof module !== 'undefined') module.exports = { buildEmail: buildEmail };

// Manual test: run once from the editor to preview the lead card in Gmail.
function sendTestLeadCard() {
  var p = {name:'TEST - Sarah & Daniel (sample)', phone:'(310) 555-0142', email:'guygoresh20@gmail.com', wedding_date:'2027-06-20', city:'Beverly Hills', venue:'TEST venue', service:'Chuppah + 30-minute performance', call_time:'Weekday evening', notes:'TEST lead card from the editor. Not a real client.'};
  var m = buildEmail(p, new Date());
  MailApp.sendEmail(TO, m.subject, m.text, {htmlBody: m.html, name: 'guygoresh.com'});
}
