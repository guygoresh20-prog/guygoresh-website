/* Ad-click tracking: keep the first landing parameters (gclid, utm) for the browser tab session,
   so the inquiry form on the homepage can tell paid and organic leads apart. No personal data here. */
(function(){var K=['utm_source','utm_medium','utm_campaign','gclid','msclkid','fbclid'],st={};
try{st=JSON.parse(sessionStorage.getItem('gg_trk')||'{}')}catch(e){}
var q=new URLSearchParams(location.search);
if(K.some(function(k){return q.get(k)})&&!K.some(function(k){return st[k]})){K.forEach(function(k){var v=q.get(k);if(v)st[k]=v.slice(0,200)});st.landing_page=location.pathname.slice(0,200);
try{sessionStorage.setItem('gg_trk',JSON.stringify(st))}catch(e){}}})();
