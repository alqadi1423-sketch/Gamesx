'use strict';
/* =====================================================================================================
   The game's own keyboard (لوحة مفاتيح اللعبة). The owner: «سوي لوحة مفاتيح خاصه باللعبه ما تفتح لوحة مفاتيح أجهزه
   اللاعبين»: the phone's keyboard opening over a game shrinks the screen the game fits in. So no text field inside a game
   is an <input>: it is a box (gkBox) that shows what was typed (S.draft[key]), and these keys (gkb) type into it.
   - A key only changes this phone's draft and draws the screen again: it is a shell action (data-a, core.js shellAct),
     never a game move, so online it sends nothing, and the race time of a typed guess still runs from when the word showed
     to the send tap (fair.js).
   - Several boxes on one screen (the categories sheet): the keys type into the box marked on (gkOn), tapping a box marks it.
   - A computer's keyboard types on it too (letters, digits, Backspace, Enter = the game's send button).
   Chat, the player's name and the room code are not in a game: they keep the phone's keyboard.
   ===================================================================================================== */
const GK_AR=['ضصثقفغعهخحج','شسيبلاتنمكط','ءئؤرذدزظوةى'];
const GK_SYM=['1234567890','؟،.!:-()'];
const GK_NUM=['12345','67890'];
// the box: k the draft key; o {ph placeholder, max letters, on (the keys type here; default true), cls (the game's own look
// of its field), ltr (numbers), multi (a sentence: wraps instead of sliding), v (what shows while nothing was typed here yet,
// such as a sheet kept by the host: typing goes on from it)}
function gkBox(k,o={}){const v=String((S.draft||{})[k]??o.v??''),on=o.on!==false;
  return `<div class="gk-box ${on?'on':''} ${v?'':'ph'} ${o.multi?'multi':''} ${o.cls?'gk-own '+o.cls:''}" role="textbox" aria-label="${escH(o.ph||'اكتب')}" data-a="gkf" data-gk="${escH(k)}" data-max="${o.max||30}"${o.v!=null&&(S.draft||{})[k]==null?` data-v="${escH(o.v)}"`:''}${o.ltr?' dir="ltr"':''}><span class="gk-t"><bdi>${v?escH(v):escH(o.ph||'')}</bdi></span>${on?'<i class="gk-car"></i>':''}</div>`;}
// which of these boxes the keys type into: the one tapped last, else the first
const gkCur=keys=>keys.includes(S.gkOn)?S.gkOn:keys[0];
// the keys: o {ok: the game action of the send button (Enter taps it), space, sym (a key to digits and marks),
// num ('int' | 'dec': a number pad, 'dec' with minus and point), hide (a key that puts the keyboard away: S.gkOn=null)}
function gkb(o={}){const num=!!o.num,sym=!num&&o.sym&&S.gkSym;const rows=num?GK_NUM:sym?GK_SYM:GK_AR;
  const key=c=>`<button class="gk" data-a="gk" data-c="${c}">${c}</button>`;
  const del=`<button class="gk gk-w gk-del" data-a="gk" data-c="del" aria-label="امسح">⌫</button>`;
  // every letter key is the same width: the rubber sits in the row under the letters, not at the end of the third row
  // (there it squeezed that row's keys to 24 px on a phone)
  let h=rows.map(r=>`<div>${[...r].map(key).join('')}</div>`).join('');
  let low='';
  if(num)low=(o.num==='dec'?key('-')+key('.'):'')+del;
  else{if(o.sym)low+=`<button class="gk gk-w gk-alt" data-a="gkm" aria-label="${sym?'الحروف':'الأرقام والعلامات'}">${sym?'أ ب ت':'١٢٣ ؟'}</button>`;
    if(o.space)low+=`<button class="gk gk-spc" data-a="gk" data-c=" ">مسافة</button>`;
    if(o.hide)low+=`<button class="gk gk-w gk-hide" data-a="gkx">إخفاء</button>`;
    low+=del;}
  if(low)h+=`<div class="gk-low">${low}</div>`;
  const set=num?'0123456789'+(o.num==='dec'?'-.':''):GK_AR.join('')+(o.sym?GK_SYM.join(''):'')+(o.space?' ':'');
  return `<div class="gkb ${num?'gkb-num':''}" ${o.ok?`data-ok="${o.ok}"`:''} data-set="${escH(set)}">${h}</div>`;}
// the box the keys type into now
function gkTarget(){return app.querySelector('.gk-box.on')||app.querySelector('.gk-box');}
// one key: a letter, a space (never first, never two), or delete. The game hears it like typing (G.onDraft)
function gkType(c){const b=gkTarget();if(!b)return;const k=b.dataset.gk,max=+b.dataset.max||30;S.draft=S.draft||{};let w=String(S.draft[k]??b.dataset.v??'');
  if(c==='del')w=[...w].slice(0,-1).join('');
  else if(c===' '){if(!w||/ $/.test(w)||[...w].length>=max)return;w+=' ';}
  else{if([...w].length>=max)return;w+=c;}
  S.draft[k]=w;const G=S.st.g&&GAMES[S.st.g];if(G&&G.onDraft)try{G.onDraft(k,w);}catch(e){console.error(e);}render();}
// the shell actions of the keyboard (core.js shellAct)
function gkAct(t){const a=t.dataset.a;
  if(a==='gk'){gkType(t.dataset.c);return;}
  if(a==='gkf'){S.gkOn=t.dataset.gk;render();return;}
  if(a==='gkm'){S.gkSym=!S.gkSym;render();return;}
  if(a==='gkx'){S.gkOn=null;render();}}
// a computer's keyboard types on the on-screen one
document.addEventListener('keydown',e=>{try{if(e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
  const kb=app.querySelector('.gkb');if(!kb||app.querySelector('.cover')||S.modal)return;
  if(e.key==='Enter'){const b=kb.dataset.ok&&app.querySelector(`[data-ga="${kb.dataset.ok}"]`);if(b&&!b.disabled){e.preventDefault();b.click();}return;}
  let c=null;if(e.key==='Backspace')c='del';
  else if(e.key&&[...e.key].length===1){c=e.key.replace(/[أإآ]/g,'ا').replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace('?','؟').replace(',','،');if(!(kb.dataset.set||'').includes(c))c=null;}
  if(c==null)return;e.preventDefault();gkType(c);}catch(x){}});
