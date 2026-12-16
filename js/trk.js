/* Ad-click tracking: keep the latest ad-click parameters (gclid/gbraid/wbraid, utm) for 90 days (last click wins, like Google) in this browser,
   so the inquiry form on the homepage can tell paid and organic leads apart. No personal data here. */
(function(){var K=['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','gbraid','wbraid','msclkid','fbclid'],st={};
try{st=JSON.parse(localStorage.getItem('gg_trk')||sessionStorage.getItem('gg_trk')||'{}');if(st.t&&Date.now()-st.t>7776e6)st={}}catch(e){}
var q=new URLSearchParams(location.search);
if(K.some(function(k){return q.get(k)})){st={};K.forEach(function(k){var v=q.get(k);if(v)st[k]=v.slice(0,200)});st.landing_page=location.pathname.slice(0,200);st.t=Date.now();
try{localStorage.setItem('gg_trk',JSON.stringify(st))}catch(e){}}})();
