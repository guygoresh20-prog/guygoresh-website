/* Call request: the couple picks a day and an hour for Guy's call inside the inquiry form.
   Weekdays, 11 AM to 5 PM Los Angeles time (Guy: no calls before 11 AM Pacific).
   Both choices are optional; the result goes into the hidden call_time field, which the lead card email already shows. */
(function(){
 var box=document.querySelector('[data-call]');if(!box)return;
 var day=box.querySelector('[data-call-day]'),hour=box.querySelector('[data-call-hour]'),note=box.querySelector('[data-call-note]');
 var out=box.querySelector('input[name="call_time"]'),TZ='America/Los_Angeles',FIRST=11,LAST=17,DAYS=15,base=note.textContent;
 var D=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 function la(t){var o={};new Intl.DateTimeFormat('en-US',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric'}).formatToParts(t).forEach(function(p){o[p.type]=+p.value;});return o;}
 function h12(h){return (h%12||12)+':00 '+(h<12?'AM':'PM');}
 function opt(sel,v,t){var o=document.createElement('option');o.value=v;o.textContent=t;sel.appendChild(o);}
 function iso(d){return d.toISOString().slice(0,10);}
 var now=la(new Date()),d=new Date(Date.UTC(now.year,now.month-1,now.day)),today=iso(d),n=0;
 if(now.hour>=LAST)d.setUTCDate(d.getUTCDate()+1);
 while(n<DAYS){var w=d.getUTCDay();if(w>0&&w<6){opt(day,iso(d),D[w]+', '+M[d.getUTCMonth()]+' '+d.getUTCDate());n++;}d.setUTCDate(d.getUTCDate()+1);}
 function hours(){var keep=hour.value;while(hour.options.length>1)hour.remove(1);
  for(var h=FIRST;h<=LAST;h++)if(day.value!==today||h>la(new Date()).hour)opt(hour,h,h12(h));
  hour.value=keep;if(hour.selectedIndex<0)hour.selectedIndex=0;}
 /* the same moment on the visitor's own clock, shown only when it differs from Los Angeles */
 function local(){if(!day.value||!hour.value)return '';
  var p=day.value.split('-'),h=+hour.value,t=new Date(Date.UTC(+p[0],p[1]-1,+p[2],h+8));
  if(la(t).hour!==h)t=new Date(t-36e5);
  if(t.getHours()===h&&t.getDate()===+p[2])return '';
  return ' That is '+t.toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'})+' where you are.';}
 function sync(){var a=day.value?day.options[day.selectedIndex].text:'',b=hour.value?h12(+hour.value)+' PT':'';b=b.replace(/ /g,'\u00a0'); /* keep "2:00 PM PT" on one line in the lead card */
  out.value=a||b?(a||'Any weekday')+', '+(b||'any time'):'';note.textContent=base+local();}
 function passed(){if(!day.value)return false;var n=la(new Date()),t=iso(new Date(Date.UTC(n.year,n.month-1,n.day)));
  return day.value<t||(day.value===t&&n.hour>=(hour.value?+hour.value:LAST));}
 function change(){day.setCustomValidity('');hours();sync();}
 day.addEventListener('change',change);hour.addEventListener('change',change);
 /* page left open: ask again if the chosen time has passed (runs before the form's own submit check) */
 document.addEventListener('submit',function(){day.setCustomValidity(passed()?'This time has passed. Please choose another.':'');},true);
 hours();sync();
})();
