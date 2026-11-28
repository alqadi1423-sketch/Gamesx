'use strict';
/* thinking and guessing: guess the word, guess the number, matchsticks, code breaker, do not say 31 */

/* ---------- equal rounds ----------
   The races to one secret (treasure, guess the number, code breaker, guess the word) go in rounds, so the seat order decides
   nothing: every player still in has one turn a round, the moves of a round show what they found together when the round
   ends (nobody in the round plays on another's find), the game is decided only then, and the first player moves on one seat
   every round. d.er = {r: the round, st: its first seat, k: per seat this round's move (null: not yet, 'x': the time ran out)}.
   A move stays with its player until the round ends: the others see only that he has moved ('h'), so moving later tells nothing */
const erOf=d=>d.er||{r:1,st:d.turn,k:d.pl.map(()=>null)};
// the next seat still to move this round, going round from the seat after t (-1: the round is done)
function erNext(d,er,t){const n=d.pl.length;for(let j=1;j<=n;j++){const s=(t+j)%n;if(d.out[s]!=='1'&&er.k[s]==null)return s;}return -1;}
// a move is kept for the round's end; once everyone still in has moved the game settles the round (G.erSettle)
function erMove(G,d,t,mv,extra){const e=erOf(d),er={...e,k:e.k.map((x,s)=>s===t?mv:x)},x={...d,...(extra||{}),er},nx=erNext(x,er,t);
  return nx>=0?{...x,turn:nx}:erClose(G,x);}
function erClose(G,x){const y=G.erSettle(x);if(y.win!=null)return y;const st=nextSeat(y,y.er.st);return {...y,er:{r:y.er.r+1,st,k:y.pl.map(()=>null)},turn:st};}
// a seat that leaves: the turn goes to the next one still to move, or the round ends; a player whose time runs out passes this round
const erSkip=(G,nd,d)=>{if(nd.win!=null||!d.er&&!nd.er)return nd;const er=erOf(nd);if(nd.turn===d.turn&&nd.out[nd.turn]!=='1'&&er.k[nd.turn]==null)return nd;
  const nx=erNext(nd,er,d.turn);return nx>=0?{...nd,er,turn:nx}:erClose(G,{...nd,er});};
const erTime=(G,d,last)=>erMove(G,d,d.turn,'x',{last:`${nm(d,d.turn)} خلص وقته`+(last||'')});
// this round's move of a seat (null when none)
const erMv=(d,s)=>{const k=erOf(d).k[s];return k==null||k==='x'||k==='h'?null:k;};
// what seat `seat` may see of the round: its own move, and of the others only that they moved
const erHide=(d,seat)=>d.win!=null||!d.er?d:{...d,er:{...d.er,k:d.er.k.map((k,s)=>s===seat||k==null?k:'h')}};
// the round's own row under the status (core gameParts leaves it out: the strip's marks show who has moved): the round, and one
// chip per player still in, in seat order like the players bar, filled with a tick once they have moved. Names fit up to three
// players; with more the colours (the same as the bar) tell who is who, and the row's label reads them all out.
// sub: the status already has its quiet line (the last move); when not, that line says how the round goes
const erLine=(d,sub=!!d.last)=>{const e=erOf(d),n=d.pl.length,mv=s=>e.k[s]!=null,on=d.pl.map((_,s)=>s).filter(s=>d.out[s]!=='1'),who=on.filter(mv).map(s=>nm(d,s));
  const chips=on.map(s=>`<span class="st-erp${mv(s)?' on':''}" style="--c:${col(d,s)}"><i></i>${n<=3?`<b>${nm(d,s)}</b>`:''}</span>`).join('');
  return (sub?'':'<small>كل واحد يلعب مرة، والنتيجة آخر الجولة</small><br>')+
    `<div class="st-er" role="note" aria-label="الجولة ${e.r}، ${who.length?'لعبوا: '+who.join('، '):'ما أحد لعب بعد'}"><span>الجولة ${e.r}</span>${chips}</div>`;};

/* ---------- guess the word ---------- */
const WORDS={
  'حيوان':['جمل','حصان','غزال','ثعلب','نمر','فيل','خروف','قنفذ','تمساح','دلفين','صقر','نسر','حمار','قرد','ثور','سنجاب','طاووس','كلب','قط','دب','فهد','ضبع','وشق','ماعز','حوت','قرش','سمك','بطريق','نعام','ضفدع','عقرب','ثعبان','حمام','عصفور','بلبل','غراب','هدهد','نحل','نمل','جراد','كنغر','باندا','كوالا','حلزون','خفاش',
    'غوريلا','شمبانزي','وعل','مها','جاموس','بغل','كركدن','نورس','بوم','لقلق','بجع','ضب','ورل','يربوع','حبار','تيس','كبش','عجل','ديك','دجاج','نمس','غرير','قندس','عنكبوت','ذباب','بعوض','صرصور','سنونو','كناري','حسون','شاهين','عقاب','فلامنجو','قعود','مهر'],
  'فاكهة أو خضار':['برتقال','تفاح','موز','عنب','رمان','بطيخ','خيار','طماطم','جزر','بصل','ليمون','مشمش','تمر','كيوي','توت','تين','خوخ','مانجو','شمام','كرز','بطاطس','باذنجان','فلفل','كوسا','ثوم','خس','ملفوف','قرنبيط','فجل','بقدونس','نعناع','سبانخ','فطر','زيتون','برقوق','يوسفي','ليم',
    'بابايا','ليتشي','نبق','قرع','لفت','شمندر','كراث','كرفس','جرجير','بروكلي','هليون','فاصوليا','لوبيا','بلح','رطب','نارنج','دراق'],
  'دولة':['مصر','اليمن','عمان','قطر','الكويت','البحرين','السودان','لبنان','سوريا','تونس','المغرب','العراق','اليابان','الصين','فرنسا','تركيا','البرازيل','كندا','روسيا','ليبيا','موريتانيا','الصومال','باكستان','ماليزيا','تايلاند','الفلبين','المكسيك','تشيلي','كولومبيا','بيرو','البرتغال','هولندا','بلجيكا','سويسرا','النمسا','السويد','النرويج','فنلندا','الدنمارك','بولندا','اليونان','كوريا','فيتنام','نيبال','كينيا','نيجيريا','غانا','السنغال','الهند',
    'فلسطين','بريطانيا','كوبا','فنزويلا','بنما','جامايكا','كرواتيا','صربيا','رومانيا','بلغاريا','المجر','التشيك','قبرص','مالطا','جورجيا','كازاخستان','طاجيكستان','تركمانستان','منغوليا','بنغلاديش','سريلانكا','ميانمار','كمبوديا','نيوزيلندا','تنزانيا','رواندا','زامبيا','زيمبابوي','موزمبيق','مدغشقر','الكاميرون','مالي','النيجر','تشاد','جيبوتي','غينيا','الكونغو','ناميبيا','بوليفيا','هندوراس','غواتيمالا','كوستاريكا','هايتي','بروناي'],
  'مدينة':['الرياض','الدمام','دبي','بغداد','دمشق','بيروت','تبوك','نجران','الخبر','ينبع','جازان','سكاكا','عرعر','الجبيل','القطيف','الخرج','رابغ','العلا','الرباط','مسقط','الخرطوم','طرابلس','لندن','باريس','روما','مدريد','برلين','موسكو','طوكيو','بكين','سيول','دلهي','نيويورك','تورنتو','سيدني','حلب','الموصل','حمص','صيدا',
    'الهفوف','الزلفي','الدوادمي','الوجه','ضبا','صبيا','طريف','القريات','الخفجي','عجمان','عدن','تعز','القدس','نابلس','الخليل','يافا','حيفا','عكا','طرطوس','صفاقس','القيروان','فاس','مراكش','وهران','نواكشوط','مقديشو','كراتشي','لاهور','مومباي','شنغهاي','بانكوك','جاكرتا','مانيلا','ميلانو','بروكسل','جنيف','فيينا','براغ','وارسو','هلسنكي','دبلن','شيكاغو','واشنطن','بوسطن','ميامي','هيوستن','مونتريال','فانكوفر','ليما','بوغوتا','كاراكاس','هافانا','نيروبي','لاغوس','داكار','ملبورن','طشقند','كابل','كاتماندو','هانوي','النجف','كركوك','بنغازي','مكناس','تطوان','تلمسان','صحار'],
  'شيء في البيت':['كرسي','مفتاح','قلم','كتاب','شباك','فنجان','حاسوب','سرير','مكتب','صحن','دفتر','تلفون','فرن','مكيف','تلفزيون','كنب','دولاب','خلاط','ترمس','سكين','مقص','سجاد','شاحن','ريموت','سخان','كوب','باب','درج','سلم','مطبخ','مجلس','صالون','مفرش','صابون','شامبو','مشط','جوال','راديو',
    'لحاف','قدر','كاس','مصباح','معجون','ميكروويف','جرس','قفل','شمعدان','بخور','برواز','منبه','مسمار','حوض','صنبور','دش','بانيو','فريزر','كمبيوتر','حصير','مرطبان','طبق','منخل','هاون','سطل'],
  'مهنة':['طبيب','مهندس','معلم','طيار','نجار','خباز','طباخ','حلاق','ممرض','صيدلي','مزارع','صياد','رسام','مصور','مذيع','سواق','سباك','مبرمج','محاسب','قاضي','جندي','شرطي','حارس','مترجم','صحفي','محامي','دكتور','مدرس','ميكانيكي',
    'حداد','خياط','فلاح','راعي','بحار','غواص','ممثل','خطاط','نحات','كاتب','شاعر','تاجر','موظف','مدير','مصمم','مخرج','مقاول','حطاب','جزار','بقال','حلواني','نادل','ضابط','مضيف','باحث','خطيب','مدرب','مرشد','سفير','وزير','بواب','فني','جراح','بيطري'],
  'رياضة':['جري','تنس','جودو','كاراتيه','غوص','تزلج','بولينج','غولف','هوكي','بيسبول','رجبي','سنوكر','بلياردو','تايكوندو','كريكيت','جمباز','تجديف','بادل','شطرنج'],
  'أكلة':['مندي','مظبي','جريش','مرقوق','مطازيز','قرصان','هريس','حنيني','معصوب','مطبق','سمبوسك','لقيمات','كليجا','فلافل','شاورما','فتوش','منسف','كشري','برياني','بيتزا','برجر','سليق','مضغوط','كباب','بلاليط','تميس','متبل','محشي','قطايف','معمول','دونات'],
  'في جسم الإنسان':['عين','فم','لسان','شعر','وجه','خد','جبين','حاجب','رموش','كتف','ذراع','كوع','معصم','كف','ظفر','صدر','بطن','ظهر','كعب','قلب','كبد','دماغ','عظم','جلد','ضرس','جفن','ساق','فخذ','عضلات','طحال','بنكرياس'],
  'وسيلة نقل':['قطار','باص','قارب','مركب','صاروخ','مترو','تاكسي','ونيت','جيب','هليكوبتر','منطاد','زورق','يخت','ترام','سكوتر','مكوك','حنطور','تلفريك','بلدوزر','موتوسيكل'],
  'لون':['برتقالي','بنفسجي','وردي','بني','رمادي','كحلي','فيروزي','ذهبي','فضي','زهري','عنابي','سماوي','زيتي','بيج','نيلي','ليلكي','خمري','كريمي','فستقي','نحاسي','رصاصي','عسلي','قرمزي','زعفراني','تركوازي'],
  'من الطبيعة':['جبل','نهر','بحر','وادي','شلال','بركان','كهف','رمل','نخل','غيم','مطر','برق','رعد','ثلج','قمر','شمس','نجم','ضباب','زلزال','كثبان','سهل','نبع','محيط','خليج','مرجان','صخر','غبار','نسيم','شروق','غروب','سراب','نيزك','كوكب']
};
const ALPHA='ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
GAMES.word={name:'خمّن الكلمة',cat:'mind',lbc:'#3E7C59',
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#58A777"/>${[0,1,2,3].map(k=>`<rect x="${10+k*21}" y="34" width="17" height="24" rx="4" fill="#fff"/><rect x="${10+k*21}" y="58" width="17" height="4" fill="#2D4763"/>`).join('')}<text x="39" y="53" font-size="17" font-weight="800" fill="#2D4763" text-anchor="middle">م</text><text x="81" y="53" font-size="17" font-weight="800" fill="#2D4763" text-anchor="middle">ج</text></svg>`,
  init:n=>{const cats=Object.keys(WORDS);const cat=cats[rnd(cats.length)];const list=WORDS[cat];return {cat,w:list[rnd(list.length)],g:'',pts:Array(n).fill(0),last:''};},
  // online, the other players see only the letters already found (the host checks each guess and each try at the whole word)
  mask:(d,seat)=>d.win!=null?d:erHide({...d,w:[...d.w].map(ch=>d.g.includes(ch)?ch:'·').join('')},seat),
  status:(d,ctx)=>(d.last?`<small>${d.last}</small><br>`:'')+turnTxt(d,ctx)+(d.win!=null?'':'<br>'+erLine(d)),
  // equal rounds: one letter (or one try at the whole word) a round; the letters show, and the points come, when the round ends
  onSkip:(nd,d)=>erSkip(GAMES.word,nd,d),
  onTimeout:d=>erTime(GAMES.word,d),
  erSettle(x){const e=x.er,n=x.pl.length,W=[...x.w],hid=W.filter(ch=>!x.g.includes(ch)).length,pts=[...x.pts],sol=[],res=[];let g=x.g;
    for(let j=0;j<n;j++){const s=(e.st+j)%n,m=erMv(x,s);if(typeof m!=='string')continue;
      if(m[0]==='L'){const ch=m.slice(2),k=W.filter(c=>c===ch).length;pts[s]+=k;if(!g.includes(ch))g+=ch;res.push(`${nm(x,s)} «${ch}» ${k?'×'+k:'✗'}`);}
      else if(wdNorm(x.w)===wdNorm(m.slice(2))){pts[s]+=hid+3;sol.push(s);res.push(`${nm(x,s)} حلّها 🎯 +${hid+3}`);}
      else{pts[s]=Math.max(0,pts[s]-2);res.push(`${nm(x,s)} حاول يحلها وغلط −2`);}}
    // at the end the most points win; a tie at the top shares the win (the round's moves were made side by side)
    const done=sol.length>0||W.every(c=>g.includes(c)),mx=Math.max(...pts.map((p,s)=>x.out[s]==='1'?-1:p)),top=x.pl.map((_,s)=>x.out[s]!=='1'&&pts[s]===mx?s:-1).filter(s=>s>=0);
    return {...x,g,pts,...(sol.length?{sol:sol[0]}:{}),win:done?(top.length?top[0]:'d'):null,...(done&&top.length>1?{wins:top}:{}),last:`الجولة ${e.r}: ${res.join('، ')||'ما أحد لعب'}${sol.length?`، والكلمة «${x.w}»`:''}`};},
  winExtra:d=>`الكلمة: ${d.w}`,
  // a tile turns over when its letter is found (a new node, so the flip plays once); at the end the missed letters show greyed,
  // or gold when someone solved the whole word
  render(d,ctx){const end=d.win!=null,W=[...d.w],sol=d.sol!=null&&d.sol>=0;
    const hid=W.filter(ch=>!d.g.includes(ch)).length;
    let s=`<div class="gm-root gm-word"><p class="wcat"><span>التصنيف</span><b>${d.cat}</b></p><div class="wordbox" style="--n:${W.length}">${W.map(ch=>{const o=d.g.includes(ch),sh=o||end;return `<div class="wl ${o?'on':sh?(sol?'sol':'miss'):''}" data-k="${sh?'o':''}">${sh?ch:''}</div>`;}).join('')}</div>
    <div class="kb">${[...ALPHA].map((ch,i)=>{const u=d.g.includes(ch),pk=!end&&erMv(d,ctx.v)==='L:'+ch?ctx.v:-1;return `<button class="key ${u?(d.w.includes(ch)?'hit':'miss'):pk>=0?'pend':''}" data-ga="k" data-i="${i}" ${pk>=0?`style="--c:${col(d,pk)}"`:''} ${ctx.my&&!u?'':'disabled'}>${ch}</button>`;}).join('')}</div>`;
    // solving: type the whole word. Right gives a point for every letter hidden at the round's start plus 3 and ends the game, wrong costs 2
    if(ctx.my&&!end&&hid>1)s+=`<div class="wsolve"><input class="field" data-draft="wsol" data-enter="sol" maxlength="16" value="${escH((S.draft||{}).wsol||'')}" placeholder="تعرف الكلمة؟ اكتبها" autocomplete="off" enterkeyhint="done"><button class="btn red" data-ga="sol">حلّها (+${hid+3})</button></div>`;
    return s+'</div>';},
  click(a,i,d,ctx){
    if(!ctx.my||d.win!=null)return;const t=d.turn;
    if(a==='sol'){const raw=String((S.draft||{}).wsol||'').trim().slice(0,16),x=wdNorm(raw);if(!x)return;if(S.draft)delete S.draft.wsol;
      act(erMove(GAMES.word,d,t,'W:'+raw,{last:`${nm(d,t)} حاول يحل الكلمة، والنتيجة آخر الجولة`}));return;}
    const ch=ALPHA[i];if(!ch||d.g.includes(ch))return;
    act(erMove(GAMES.word,d,t,'L:'+ch,{last:`${nm(d,t)} اختار «${ch}»، والنتيجة آخر الجولة`}));
  }
};
// a typed word as the game compares it: no vowel marks or spaces, plain alif, ة as ه, ى as ي, and «ال» at the start optional
const wdNorm=s=>String(s||'').replace(/[\u064B-\u0652\u0640\s]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/^ال/,'');
// the words of this category that fit the board as a player sees it: same length, found letters in place, no tried letter elsewhere
function wordFits(d){const W=[...d.w],pat=W.map(ch=>d.g.includes(ch)?ch:null);
  return (WORDS[d.cat]||[]).filter(c=>{const C=[...c];return C.length===W.length&&C.every((ch,k)=>pat[k]?ch===pat[k]:!d.g.includes(ch));});}
// letters by how common they are in Arabic words
const WFREQ='اليمنوتبرعهدسقكحفجشصطخثزغضذظ';
GAMES.word.bot=(d,s,lv)=>{const left=[...WFREQ].filter(c=>!d.g.includes(c));const fit=wordFits(d);
  const hid=[...d.w].filter(ch=>!d.g.includes(ch)).length,shown=1-hid/[...d.w].length;
  // solve once the list leaves one word: the hard bot at once, the others when most of it shows
  if(fit.length===1&&hid>1&&(lv===3||(lv===2&&shown>=.4)||(lv===1&&shown>=.7&&Math.random()<.5))){S.draft.wsol=fit[0];return botDo(d,s,'sol',0);}
  if(lv===1&&hid>1&&shown>=.6&&fit.length>1&&Math.random()<.15){S.draft.wsol=pickR(fit);return botDo(d,s,'sol',0);}
  let c;
  if(lvRand(lv))c=pickR(left);
  else if(lv===1||!fit.length)c=left[Math.random()<.7?0:rnd(Math.min(4,left.length))];
  // the letter found in the most words that still fit (each word counted once)
  else{const sc={};for(const w of fit)for(const ch of new Set(w))if(!d.g.includes(ch))sc[ch]=(sc[ch]||0)+1;
    const by=left.filter(ch=>sc[ch]).sort((x,y)=>sc[y]-sc[x]);c=by.length?(lv===2&&by.length>1&&Math.random()<.35?by[1]:by[0]):left[0];}
  return botDo(d,s,'k',ALPHA.indexOf(c));};

/* ---------- guess the number ---------- */
// vr 0 classic (whoever hits the secret wins), 1 «القنبلة» (whoever says it is out, a new bomb hides in 1 to 30, the last one left wins)
let NUMV=0;const numTop=d=>d.vr?30:100;
// the range as a ruler 1..top (1 on the right, like the number board): the window still open is lit, its two ends written under it,
// and every guess so far (d.gh: [seat, number, round]) stands over its place as an arrow in the guesser's colour; the latest round's
// arrows are solid, the older ones faded. Arrows too close to fit side by side go up a lane. At the end the secret shows as a gold pin
function numRuler(d,end){const T=numTop(d),L=d.lo,H=d.hi,gh=d.gh||[],lr=gh.reduce((m,g)=>Math.max(m,g[2]),0),x=v=>(v-.5)/T*100;
  const gap=T*.075,lane=[];let ar='';
  for(const [s,v,r] of [...gh].sort((a,b)=>a[1]-b[1])){let k=lane.findIndex(e=>v-e>=gap);if(k<0){k=lane.length<2?lane.length:lane.indexOf(Math.min(...lane));}lane[k]=v;
    ar+=`<span class="nar${r===lr?' on':''}" style="--c:${col(d,s)};right:${x(v)}%;--ln:${k}"><b class="ltr">${v}</b></span>`;}
  const tk=[];for(let v=T<100?5:10;v<T;v+=T<100?5:10)tk.push(v);
  return `<div class="nrul" style="--nl:${Math.max(1,Math.min(2,lane.length))}"><div class="narr">${ar}</div>
    <div class="nline">${tk.map(v=>`<u style="right:${v/T*100}%"></u>`).join('')}<i style="right:${(L-1)/T*100}%;width:${(H-L+1)/T*100}%"></i>${end&&!d.vr&&typeof d.sec==='number'?`<em style="right:${x(d.sec)}%"></em>`:''}</div>
    <div class="nlab">${L===1||L>T*.08?'<small class="ltr" style="right:0">1</small>':''}${H===T||H<T*.92?`<small class="ltr" style="right:100%">${T}</small>`:''}${L>1&&H<T&&H-L<T*.08?`<b class="ltr" style="right:${x((L+H)/2)}%">${L===H?L:`${L}–${H}`}</b>`:`${L>1?`<b class="ltr" style="right:${x(L)}%">${L}</b>`:''}${H<T&&H>L?`<b class="ltr" style="right:${x(H)}%">${H}</b>`:''}`}</div></div>`;}
GAMES.num={name:'خمّن الرقم',cat:'mind',lbc:'#6B4FA0',
  icon:iconE('#8C6CC4','🔢'),
  init:n=>({sec:1+rnd(NUMV?30:100),lo:1,hi:NUMV?30:100,vr:NUMV,nb:0,ps:'0'.repeat(n),last:''}),
  hide:{all:['sec']},mask:(d,seat)=>d.win!=null?d:erHide({...d,sec:maskVal(d.sec)},seat),
  status:(d,ctx)=>(d.last?`<small>${d.last}</small><br>`:'')+turnTxt(d,ctx)+(d.vr||d.win!=null?`<br><small>${d.vr?'💣 القنبلة':'الرقم السري'} بين ${d.lo} و ${d.hi}${d.vr?' • اللي يقولها يطلع':''}</small>`:
    // equal rounds: the range is the bar on the board, so the line keeps only the round's row
    '<br>'+erLine(d)),
  // classic: equal rounds (erMove); the bomb keeps its own turns
  onSkip:(nd,d)=>nd.vr?nd:erSkip(GAMES.num,nd,d),
  onTimeout:d=>d.vr?{...d,turn:nextSeat(d,d.turn)}:erTime(GAMES.num,d),
  // the round's guesses against the secret: a hit wins (two hits share the win), else the window closes in from every side
  erSettle(x){const sec=x.sec,g=x.pl.map((_,s)=>erMv(x,s)),hit=g.map((v,s)=>v===sec?s:-1).filter(s=>s>=0);
    const res=x.pl.map((_,s)=>g[s]==null?'':`${nm(x,s)} ${g[s]}${g[s]===sec?' 🎯':g[s]<sec?' ▲':' ▼'}`).filter(Boolean).join('، ');
    const gh=[...(x.gh||[]),...g.map((v,s)=>v==null?null:[s,v,x.er.r]).filter(Boolean)];
    if(hit.length)return {...x,gh,win:hit[0],...(hit.length>1?{wins:hit}:{}),rr:g,last:`${hit.map(s=>nm(x,s)).join(' و')} صاب الرقم! (${res})`};
    let lo=x.lo,hi=x.hi;for(const v of g){if(v==null)continue;if(v<sec)lo=Math.max(lo,v+1);else hi=Math.min(hi,v-1);}
    return {...x,lo,hi,rr:g,gh,last:`الجولة ${x.er.r}: ${res||'ما أحد خمّن'}`};},
  winExtra:d=>d.vr?'آخر واحد سلم من القنابل':`الرقم كان ${d.sec}`,
  // the window still open is drawn as a bar; the two numbers just outside it were guesses, so they keep a mark
  // the last guess pops in as a big arrow (keyed by the window, so it plays once); a bomb that went off shakes the board in
  render(d,ctx){const end=d.win!=null,L=d.lo,H=d.hi,T=numTop(d),fresh=!d.last&&!d.nb;
    const lg=/(\d+)، (?:الرقم|القنبلة) (أكبر|أصغر)/.exec(d.last||''),boom=/^💥/.test(d.last||'');
    let s=`<div class="gm-root gm-num ${d.vr?'nbomb':''}">`;
    if(fresh)s+=`<div class="segs numv">${[['0','🎯 كلاسيكية'],['1','💣 القنبلة']].map(([v,t])=>`<button class="seg ${+v===(d.vr||0)?'on':''}" data-ga="vr" data-i="${v}" ${ctx.my?'':'disabled'}>${t}</button>`).join('')}</div>`;
    s+=numRuler(d,end);
    const pend=d.vr?[]:d.pl.map((_,s)=>s===ctx.v?erMv(d,s):null),rr=!d.vr&&Array.isArray(d.rr);
    s+=rr?'':lg?`<p class="nhint ${lg[2]==='أكبر'?'up':'dn'}" data-k="h${L}-${H}"><b class="ltr">${lg[1]}</b><span>${lg[2]==='أكبر'?'▲ أكبر':'▼ أصغر'}</span></p>`:boom?`<p class="nhint nboom" data-k="b${d.nb}">💥 <span>انفجرت!</span></p>`:'';
    s+=`<div class="ngrid ${T<100?'g30':''} ${boom?'nboom':''}" data-k="g${d.nb||0}">`;
    for(let n=1;n<=T;n++){const ok=n>=L&&n<=H,pk=pend.indexOf(n);const c=end&&n===d.sec&&!d.vr?'sec':pk>=0?'pend':ok?'':n===L-1?'out gs up':n===H+1?'out gs dn':'out';
      s+=`<button class="nc ${c}" data-ga="m" data-i="${n}" ${pk>=0?`style="--c:${col(d,pk)}"`:''} ${ctx.my&&ok?'':'disabled'}>${n}</button>`;}
    s+='</div>';
    // the bomb: one pass per player for every bomb
    if(d.vr&&ctx.my&&!end){const used=(d.ps||'')[d.turn]==='1';s+=`<div class="acts"><button class="btn navy" data-ga="pass" ${used?'disabled':''}>⏭ ${used?'استخدمت التمريرة':'مرّر الدور (مرة لكل قنبلة)'}</button></div>`;}
    return s+'</div>';},
  click(a,n,d,ctx){
    if(!ctx.my)return;const t=d.turn;
    if(a==='vr'){if(d.last||d.nb)return;NUMV=n?1:0;const T=NUMV?30:100;act({...d,vr:NUMV,lo:1,hi:T,sec:1+rnd(T),gh:[]});return;}
    if(a==='pass'){const ps=d.ps||'0'.repeat(d.pl.length);if(!d.vr||ps[t]==='1')return;act({...d,ps:setAt(ps,t,'1'),turn:nextSeat(d,t),last:`${nm(d,t)} مرّر ⏭`});return;}
    if(!Number.isInteger(n)||n<d.lo||n>d.hi)return;
    if(!d.vr){act(erMove(GAMES.num,d,t,n,{last:`${nm(d,t)} قال ${n}، والنتيجة آخر الجولة`}));return;}
    if(n===d.sec){
      // the bomb: whoever says it is out, and a fresh one hides for the rest
      const out=setAt(d.out,t,'1'),al=aliveSeats(d,out);const nd={...d,out,nb:(d.nb||0)+1,last:`💥 ${nm(d,t)} قال ${n} وانفجرت القنبلة!`};
      if(al.length<=1){act({...nd,win:al.length?al[0]:'d'});return;}
      act({...nd,lo:1,hi:30,sec:1+rnd(30),gh:[],ps:'0'.repeat(d.pl.length),turn:nextSeat(d,t,out)});return;}
    const big=n<d.sec;act({...d,gh:[...(d.gh||[]),[t,n,(d.gh||[]).length+1]],lo:big?n+1:d.lo,hi:big?d.hi:n-1,turn:nextSeat(d,t),last:`${nm(d,t)} قال ${n}، ${d.vr?'القنبلة':'الرقم'} ${big?'أكبر':'أصغر'}`});
  }
};

/* ---------- matchsticks ---------- */
// vr 0 classic (who takes the last stick wins), 1 «آخر عود يخسر» (who takes it is out and the piles are laid again for the rest),
// 2 «ثلاثة بالكثير» (one to three sticks a turn, the last one wins)
let NIMV=0;const NIMVN=['🏆 كلاسيكية','🔥 آخر عود يخسر','✋ ثلاثة بالكثير'];
GAMES.nim={name:'أعواد الكبريت',cat:'mind',lbc:'#9C4A2F',
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#C9673F"/>${[0,1,2,3,4].map(k=>`<rect x="${20+k*13}" y="22" width="7" height="56" rx="3.5" fill="#E8C38E" transform="rotate(${(k-2)*5} 50 50)"/><rect x="${19+k*13}" y="18" width="9" height="13" rx="4.5" fill="#E8574E" transform="rotate(${(k-2)*5} 50 50)"/>`).join('')}</svg>`,
  init:n=>{const k=Math.min(3+Math.floor(n/2),7);const p=Array(k).fill(0).map(()=>3+rnd(5));return {p,p0:[...p],vr:NIMV,last:''};},
  status:(d,ctx)=>(d.last?`<small>${d.last}</small><br>`:'')+turnTxt(d,ctx)+(d.vr===1?'<br><small>اللي ياخذ آخر عود يطلع</small>':d.vr===2?'<br><small>تاخذ من عود إلى 3 من كومة وحدة</small>':''),
  // client side only (S.nimH, never in d): the piles as they were before the last move, so the sticks just taken
  // show as burnt ghosts, and the most each pile held, so earlier removals leave faint outlines
  render(d,ctx){let h=S.nimH;if(!h||h.gid!==d.gid)h=S.nimH={gid:d.gid,p:d.p.join(),lp:[...d.p],mx:[...d.p]};
    if(h.p!==d.p.join()){h.lp=h.p.split(',').map(Number);h.p=d.p.join();h.mx=h.mx.map((m,i)=>Math.max(m,d.p[i]||0));}
    const fresh=!d.last,lim=d.vr===2?3:99;
    const segs=fresh?`<div class="segs nimv">${NIMVN.map((t,v)=>`<button class="seg ${v===(d.vr||0)?'on':''}" data-ga="vr" data-i="${v}" ${ctx.my?'':'disabled'}>${t}</button>`).join('')}</div>`:'';
    return `<div class="gm-root gm-nim ${d.vr===1?'mis':''}">${segs}<div class="piles">${d.p.map((n,pi)=>{const tk=Math.max(0,(h.lp[pi]||0)-n),gone=Math.max(0,(h.mx[pi]||0)-n-tk);
      return `<div class="pilecard ${n?'':'empty'} ${tk?'lm':''}"><span class="pn">${pi+1}</span><div class="sticks">${Array(n).fill(0).map((_,j)=>`<button class="match ${n-j>lim?'far':''}" data-ga="m" data-i="${pi*100+j}" ${ctx.my&&n-j<=lim?'':'disabled'} aria-label="خذ ${n-j}"></button>`).join('')}${'<i class="mg tk"></i>'.repeat(tk)}${'<i class="mg"></i>'.repeat(gone)}${n||tk||gone?'':'<span class="note">فاضية</span>'}</div><b class="pc2">${n}</b></div>`;}).join('')}</div></div>`;},
  click(a,i,d,ctx){
    if(!ctx.my||!Number.isInteger(i))return;
    if(a==='vr'){if(d.last||i<0||i>2)return;NIMV=i;act({...d,vr:i});return;}
    const pi=Math.floor(i/100),j=i%100;if(!(pi>=0&&pi<d.p.length)||j>=d.p[pi])return;const t=d.turn;const take=d.p[pi]-j;if(d.vr===2&&take>3)return;const p=[...d.p];p[pi]=j;
    const empty=p.every(x=>x===0);
    // the last stick burns whoever takes it: out, and the piles are laid out as they started for the others
    if(empty&&d.vr===1){const out=setAt(d.out,t,'1'),al=aliveSeats(d,out);
      if(al.length<=1){act({...d,p,out,win:al.length?al[0]:'d',last:`🔥 ${nm(d,t)} أخذ آخر عود وخسر`});return;}
      act({...d,p:[...(d.p0||d.p.map(()=>5))],out,turn:nextSeat(d,t,out),last:`🔥 ${nm(d,t)} أخذ آخر عود وطلع، والأكوام رجعت`});return;}
    act({...d,p,win:empty?t:null,turn:nextSeat(d,t),last:`${nm(d,t)} أخذ ${take} من الكومة ${pi+1}`});
  }
};

/* ---------- code breaker ---------- */
const MMC=['#E5483F','#3D8FD8','#3FAE5C','#F0B429','#9C7BD6','#F2874B'];
const mmScore=(code,g)=>{let b=0,w=0;const cc={},gc={};for(let k=0;k<4;k++){if(code[k]===g[k])b++;else{cc[code[k]]=(cc[code[k]]||0)+1;gc[g[k]]=(gc[g[k]]||0)+1;}}for(const k in gc)w+=Math.min(gc[k],cc[k]||0);return [b,w];};
// each try keeps its own feedback, so it shows while the code itself stays hidden
const mmFb=(d,x)=>x.b!=null?[x.b,x.w]:mmScore(d.code,x.g);
const pegs=(g)=>[...g].map(c=>`<span class="peg" style="--pc:${MMC[+c]}"></span>`).join('');
GAMES.mm={name:'كسر الشفرة',cat:'mind',lbc:'#2D4763',
  icon:`<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#3F5D80"/>${[0,1,2].map(r=>[0,1,2,3].map(c=>`<circle cx="${20+c*17}" cy="${28+r*22}" r="7" fill="${MMC[(r*2+c*3)%6]}" stroke="#fff" stroke-width="2"/>`).join('')+`<circle cx="88" cy="${24+r*22}" r="3" fill="#fff"/><circle cx="88" cy="${33+r*22}" r="3" fill="#1d2f44"/>`).join('')}</svg>`,
  init:()=>({code:Array(4).fill(0).map(()=>rnd(6)).join(''),h:[],last:''}),
  hide:{all:['code']},net:{local:['add','clr']},mask:(d,seat)=>d.win!=null?d:erHide({...d,code:maskVal(d.code)},seat),
  status:(d,ctx)=>{const x=d.h[d.h.length-1];let t='';if(x){const [b,w]=mmFb(d,x);t=`<small>${nm(d,x.s)}: ${b} بمكانها و${w} بغير مكانها</small><br>`;}return t+turnTxt(d,ctx)+(d.win!=null?'':'<br>'+erLine(d,!!x));},
  // equal rounds: a try shows its pins when the round ends; whoever breaks the code in that round wins (two share it)
  onSkip:(nd,d)=>erSkip(GAMES.mm,nd,d),
  onTimeout:d=>erTime(GAMES.mm,d),
  erSettle(x){const e=x.er,n=x.pl.length,h=[...x.h],won=[];
    for(let j=0;j<n;j++){const s=(e.st+j)%n,g=erMv(x,s);if(typeof g!=='string')continue;const [b,w]=mmScore(x.code,g);h.push({s,g,b,w});if(b===4)won.push(s);}
    return {...x,h:h.slice(-30),...(won.length?{win:won[0],...(won.length>1?{wins:won}:{})}:{})};},
  winExtra:()=>'الشفرة ظاهرة تحت',
  // one board: the hidden code on top, then every try with its pins, the row being filled, and empty rows to come.
  // rows carry data-k so a new try is a new node (it pops in) and an empty hole turning into a peg pops too
  render(d,ctx){S.mm=S.mm||[];const end=d.win!=null,hole='<i class="hole"></i>';
    const fb=(b,w)=>`<span class="fb">${Array(4).fill(0).map((_,k)=>`<i class="${k<b?'b':k<b+w?'w':''}"></i>`).join('')}</span>`;
    let s=`<div class="gm-root gm-mm"><div class="mmb">`;
    s+=`<div class="mmr code ${end?'open':''}"><span class="fbl">الشفرة</span><span class="pegs">${end?pegs(d.code):'<i class="hole q">؟</i>'.repeat(4)}</span><span class="lock">${end?'🔓':'🔒'}</span></div><div class="mmh" id="mmh">`;
    s+=d.h.map((x,i)=>{const [b,w]=mmFb(d,x);return `<div class="mmr ${b===4?'win':''}" data-k="h${i}"><b class="n">${i+1}</b><i class="who" style="--c:${col(d,x.s)}"></i><span class="pegs">${pegs(x.g)}</span>${fb(b,w)}</div>`;}).join('');
    // this round's tries wait for their pins
    let pc=0;if(!end){const e=erOf(d),n=d.pl.length;for(let j=0;j<n;j++){const q=(e.st+j)%n,g=q===ctx.v?erMv(d,q):null;if(typeof g==='string'&&++pc)s+=`<div class="mmr pend" data-k="p${e.r}-${q}"><b class="n">…</b><i class="who" style="--c:${col(d,q)}"></i><span class="pegs">${pegs(g)}</span><span class="mmwait">⏳</span></div>`;}}
    if(ctx.my)s+=`<div class="mmr cur" data-k="cur" style="--c:${col(d,d.turn)}"><b class="n">${d.h.length+pc+1}</b><i class="who"></i><span class="pegs">${[0,1,2,3].map(k=>S.mm[k]!=null?`<span class="peg" style="--pc:${MMC[S.mm[k]]}"></span>`:hole).join('')}</span>${fb(0,0)}</div>`;
    if(!end)for(let i=d.h.length+pc+(ctx.my?1:0);i<5;i++)s+=`<div class="mmr ghost" data-k="g"><b class="n">${i+1}</b><i class="who"></i><span class="pegs">${hole.repeat(4)}</span>${fb(0,0)}</div>`;
    s+=`</div></div><div class="mmleg"><span><i class="b"></i>بمكانها</span><span><i class="w"></i>بغير مكانها</span></div>`;
    if(ctx.my)s+=`<div class="mmpal">${MMC.map((c,k)=>`<button class="peg pbig" style="--pc:${c}" data-ga="add" data-i="${k}" ${S.mm.length>=4?'disabled':''} aria-label="لون"></button>`).join('')}</div>
      <div class="acts"><button class="btn navy" data-ga="clr" ${S.mm.length?'':'disabled'}>مسح</button><button class="btn red" data-ga="go" ${S.mm.length===4?'':'disabled'}>جرّب</button></div>`;
    return s+'</div>';},
  // keep the row being played (or the newest try) in view when the list scrolls
  after(d){const el=document.getElementById('mmh');if(!el)return;const k=d.gid+':'+d.h.length+':'+(d.win!=null);if(el._k===k)return;el._k=k;
    const r=el.querySelector('.cur')||el.querySelector('.mmr:not(.ghost):last-child')||el.lastElementChild;if(r)el.scrollTop=Math.max(0,r.offsetTop+r.offsetHeight-el.clientHeight+4);},
  click(a,i,d,ctx){
    if(!ctx.my)return;S.mm=S.mm||[];
    if(a==='add'){if(S.mm.length<4)S.mm.push(i);render();return;}
    if(a==='clr'){S.mm=[];render();return;}
    if(S.mm.length!==4)return;const g=S.mm.join('');S.mm=[];const t=d.turn;
    act(erMove(GAMES.mm,d,t,g,{last:`${nm(d,t)} جرّب، والنتيجة آخر الجولة`}));
  }
};

/* ---------- do not say 31 ---------- */
// vr 1 «لا تكرر»: you may not add the step the player before you added (unless nothing else fits)
let C31V=0;
const c31Steps=d=>{const all=[1,2,3].filter(k=>d.n+k<=d.tgt);if(!d.vr||!d.lk)return all;const f=all.filter(k=>k!==d.lk);return f.length?f:all;};
// the count as a drawn path 1..tgt that snakes row by row from the start (the first column is on the right): the numbers said so far
// are walked, the count now is the token, the next numbers the player on turn may say are ringed in his colour, the target is the losing square
function c31Path(d,ok){const T=d.tgt,C=T>36?7:6,R=Math.ceil(T/C),at=i=>{const r=Math.floor(i/C),c=r%2?C-1-i%C:i%C;return [r,c];};
  const reach=ok.map(k=>d.n+k),pts=[];let cells='';
  for(let v=1;v<=T;v++){const [r,c]=at(v-1);pts.push(`${C-c-.5},${r+.5}`);
    const cl=v===T?'lose':v===d.n?'now':v<d.n?'past':reach.includes(v)?'next':'';
    cells+=`<i class="${cl}" style="grid-area:${r+1}/${c+1}"${v===d.n?` data-k="${v}"`:''}>${v===T?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a8 8 0 0 0-8 8c0 2.6 1.3 4.6 3 5.8V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3.2c1.7-1.2 3-3.2 3-5.8a8 8 0 0 0-8-8Z" fill="currentColor"/><circle cx="9" cy="11.5" r="2" fill="var(--cb)"/><circle cx="15" cy="11.5" r="2" fill="var(--cb)"/><path d="M10 21v-2.5M14 21v-2.5" stroke="var(--cb)" stroke-width="1.4"/></svg>':''}<b class="ltr">${v}</b></i>`;}
  const walked=pts.slice(0,Math.max(0,d.n));
  return `<div class="cpath" style="--cc:${C};--cr:${R}"><div class="cgrid"><svg class="cline" viewBox="0 0 ${C} ${R}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.join(' ')}"/>${walked.length>1?`<polyline class="w" points="${walked.join(' ')}"/>`:''}</svg>${cells}</div></div>`;}
GAMES.c31={name:'لا تقول 31',cat:'mind',lbc:'#C0392B',
  icon:iconE('#E35D4F','31','rgba(255,255,255,.25)').replace('font-size="40"','font-size="34" font-weight="800" fill="#fff"'),
  init:n=>({n:0,tgt:n>4?41:31,vr:C31V,lk:0,last:''}),
  status:(d,ctx)=>(d.last?`<small>${d.last}</small><br>`:'')+turnTxt(d,ctx)+(d.vr?'<br><small>ممنوع تزيد نفس الرقم اللي زاده اللي قبلك</small>':''),
  // a counter in the colour of the player on turn; each step shows the number it would say, the losing one in red
  render(d,ctx){const ok=c31Steps(d),fresh=!d.last;
    return `<div class="gm-root gm-c31" style="--c:${col(d,d.turn)}">${fresh?`<div class="segs c31v">${[['0','🔢 كلاسيكية'],['1','🚫 لا تكرر']].map(([v,t])=>`<button class="seg ${+v===(d.vr||0)?'on':''}" data-ga="vr" data-i="${v}" ${ctx.my?'':'disabled'}>${t}</button>`).join('')}</div>`:''}${c31Path(d,ok)}${d.tgt!==31?`<p class="lbl">اللي يقول ${d.tgt} يخسر</p>`:''}
    <div class="csteps">${[1,2,3].map(k=>{const ban=d.n+k<=d.tgt&&!ok.includes(k);return `<button class="cstep ${d.n+k===d.tgt?'lose':''} ${ban?'ban':''}" data-ga="m" data-i="${k}" ${ctx.my&&ok.includes(k)?'':'disabled'}><b class="ltr">+${k}</b><small class="ltr">${ban?'🚫':d.n+k<=d.tgt?d.n+k:'—'}</small></button>`;}).join('')}</div></div>`;},
  click(a,k,d,ctx){
    if(!ctx.my)return;
    if(a==='vr'){if(d.last)return;C31V=k?1:0;act({...d,vr:C31V,lk:0});return;}
    if(!c31Steps(d).includes(k))return;const t=d.turn,n=d.n+k;
    if(n<d.tgt){act({...d,n,lk:k,turn:nextSeat(d,t),last:`${nm(d,t)} قال ${n}`});return;}
    const out=setAt(d.out,t,'1');const al=aliveSeats(d,out);
    act({...d,n:0,lk:0,out,win:al.length===1?al[0]:null,turn:nextSeat(d,t,out),last:`💥 ${nm(d,t)} وصل ${d.tgt} وطلع، والعدّ يبدأ من جديد`});
  }
};


/* ---------- bots of this file ---------- */
// guess the number: with m numbers left, V[m][j] is the chance that the player j places after the guesser wins, and B[m] the
// guesses (counted from the low end) that give the guesser the best chance. Halving is not best: with 3 left, an end number wins 2 in 3
// In «القنبلة» V[m][j] is the chance that player j is the one who says the bomb, and the guesser keeps its own chance lowest
// (with 3 left the middle loses only 1 in 3, with 5 left every guess loses 3 in 5 for two players, so the hard bot steers to those)
const numPlans={};
function numPlan(N,bomb){const key=N+(bomb?'b':'');if(numPlans[key])return numPlans[key];const V=[Array(N).fill(0)],B=[[]];
  for(let m=1;m<=100;m++){let best=bomb?2:-1,bk=[],bv=null;
    for(let k=1;k<=m;k++){const v=Array(N).fill(0);v[0]=1/m;
      for(const x of [k-1,m-k])if(x)for(let j=0;j<N;j++)v[(j+1)%N]+=x/m*V[x][j];
      const g=bomb?-v[0]:v[0],b=bomb?-best:best;
      if(g>b+1e-9){best=v[0];bk=[k];bv=v;}else if(g>b-1e-9)bk.push(k);}
    V.push(bv);B.push(bk);}
  return numPlans[key]={V,B};}
GAMES.num.bot=(d,s,lv)=>{const m=d.hi-d.lo+1;let n;
  // classic, in equal rounds: the round's guesses stay hidden till its end, so every number still open hits as often
  // and a level cannot do better than another; each bot just guesses inside the window
  if(!d.vr)return botDo(d,s,'m',d.lo+rnd(m));
  // the pass: kept for a window that is bad to guess in (one number left is the bomb itself)
  if(d.vr&&(d.ps||'')[s]!=='1'){const L=numPlan(Math.max(2,aliveSeats(d).length),true).V[m][0];
    if(m===1&&lv>1||(lv===3&&L>.45&&m<=3)||(lv===1&&Math.random()<.12))return botDo(d,s,'pass',0);}
  if(lv===3||(lv===2&&d.vr&&m<=6&&Math.random()<.6)){const P=numPlan(Math.max(2,aliveSeats(d).length),!!d.vr);n=d.lo+pickR(P.B[m])-1;}
  else if(lvRand(lv))n=d.lo+rnd(m);
  // the bomb: the others nibble at the ends, an easy one anywhere
  else if(d.vr)n=lv===2?(Math.random()<.5?d.lo:d.hi)+(Math.random()<.3?(Math.random()<.5?1:-1):0):d.lo+rnd(m);
  else if(lv===2)n=Math.round((d.lo+d.hi)/2+(Math.random()-.5)*m*.2);
  else n=d.lo+Math.floor((m-1)*(0.25+Math.random()*.5));
  return botDo(d,s,'m',Math.max(d.lo,Math.min(d.hi,n)));};

// matchsticks: who wins from a set of piles when every player plays for themselves, worked out once for every position
// (the piles sorted, so a few thousand positions). The answer is counted from the player to move: 0 means the mover wins.
// With two players this is exactly the XOR rule of nim
// «آخر عود يخسر» (vr 1) keeps the same table but counts who is left with the last stick: the mover wants anyone but itself.
// «ثلاثة بالكثير» (vr 2) only looks at moves of one to three sticks
const nimMemo={};
const nimGood=(w,vr)=>vr===1?w!==0:w===0;
function nimWho(P,N,vr){vr=vr||0;const q=P.filter(v=>v).sort((a,b)=>a-b);if(!q.length)return 0;const k=vr+':'+N+':'+q.join();if(k in nimMemo)return nimMemo[k];
  let r=-1;for(let i=0;i<q.length;i++){if(i&&q[i]===q[i-1])continue;let hit=false;for(let j=vr===2?Math.max(0,q[i]-3):0;j<q[i];j++){const t=[...q];t[i]=j;
    const w=t.every(v=>!v)?0:(1+nimWho(t,N,vr))%N;if(nimGood(w,vr)){r=w;hit=true;break;}if(r<0)r=w;}if(hit)break;}
  return nimMemo[k]=r;}
GAMES.nim.bot=(d,s,lv)=>{const P=d.p,N=Math.max(2,aliveSeats(d).length),vr=d.vr||0,ne=P.map((v,k)=>v?k:-1).filter(k=>k>=0);
  const go=(pi,j)=>botDo(d,s,'m',pi*100+j);const lo=pi=>vr===2?Math.max(0,P[pi]-3):0;
  if(ne.length===1&&vr!==1&&P[ne[0]]<=(vr===2?3:99)&&(lv>1||Math.random()<.6))return go(ne[0],0);
  if(lv===1&&Math.random()<.65){const pi=pickR(ne);return go(pi,lo(pi)+rnd(P[pi]-lo(pi)));}
  const moves=[];for(const pi of ne)for(let j=lo(pi);j<P[pi];j++){const q=[...P];q[pi]=j;
    moves.push({pi,j,w:q.every(v=>!v)?0:(1+nimWho(q,N,vr))%N,one:q.filter(v=>v).length===1,take:P[pi]-j,last:q.every(v=>!v)});}
  const strong=lv===3||(lv===2&&Math.random()<.6);
  if(strong){const w=moves.filter(m=>nimGood(m.w,vr));if(w.length){const m=pickR(w);return go(m.pi,m.j);}}
  // «آخر عود يخسر»: never take the last stick while anything else is possible
  if(vr===1){const safe=moves.filter(m=>!m.last);if(safe.length&&lv>1||safe.length&&Math.random()<.8){const m=pickR(safe);return go(m.pi,m.j);}}
  // nothing wins for sure: do not hand over a single pile, and take little so the others have room to slip
  const ok=moves.filter(m=>!m.one),pool=ok.length?ok:moves,mn=Math.min(...pool.map(m=>m.take));
  const m=lv>1?pickR(pool.filter(m=>m.take===mn)):pickR(pool);return go(m.pi,m.j);};

// code breaker: the bots read only the pins on the board. The hard one plays the guess that leaves the fewest codes in the
// worst case (Knuth's rule), the medium one any code that fits every try, the easy one checks only the last try or two
const MMALL=[...Array(1296).keys()].map(i=>[i%6,Math.floor(i/6)%6,Math.floor(i/36)%6,Math.floor(i/216)%6].join(''));
function mmKey(a,b){let bl=0,w=0;const ca=[0,0,0,0,0,0],cb=[0,0,0,0,0,0];
  for(let k=0;k<4;k++){const x=a.charCodeAt(k)-48,y=b.charCodeAt(k)-48;if(x===y)bl++;else{ca[x]++;cb[y]++;}}
  for(let c=0;c<6;c++)w+=Math.min(ca[c],cb[c]);return bl*5+w;}
const mmFits=(d,tries)=>MMALL.filter(g=>tries.every(x=>{const [b,w]=mmFb(d,x);return mmKey(g,x.g)===b*5+w;}));
GAMES.mm.bot=(d,s,lv)=>{let g;
  if(!d.h.length){const a=rnd(6),b=(a+1+rnd(5))%6;g=lv===1?MMALL[rnd(1296)]:`${a}${a}${b}${b}`;}
  else if(lvRand(lv))g=MMALL[rnd(1296)];
  else if(lv===1){const c=mmFits(d,d.h.slice(-1-rnd(2)));g=c.length?pickR(c):MMALL[rnd(1296)];}
  else{const c=mmFits(d,d.h);
    if(!c.length)g=MMALL[rnd(1296)];
    else if(lv===2||c.length<=2)g=pickR(c);
    else{const pool=c.length>300?c:MMALL,inC=new Set(c);let best=1e9,bs=[];
      for(const q of pool){const cnt=new Array(25).fill(0);let mx=0;for(const x of c){const k=mmKey(q,x);if(++cnt[k]>mx)mx=cnt[k];}
        const v=mx*2-(inC.has(q)?1:0);if(v<best){best=v;bs=[q];}else if(v===best)bs.push(q);}
      g=pickR(bs);}}
  S.mm=[...g].map(Number);return botDo(d,s,'go',0);};

// do not say 31: from each count, the steps after which the player saying them is not the one forced to say the target
// (worked back from the target, each player avoiding it in turn). Two players: say tgt-1, tgt-5, … the classic winning line
// «لا تكرر» adds the last step to the position (count, step just added), so the table is worked back over both
const c31Plans={};
function c31Plan(tgt,N,vr){const k0=tgt+':'+N+':'+(vr?1:0);if(c31Plans[k0])return c31Plans[k0];const out={},ok={};
  for(let c=tgt-1;c>=0;c--)for(let lk=0;lk<=(vr?3:0);lk++){const st=c31Steps({n:c,tgt,vr,lk});const res=st.map(k=>[k,c+k===tgt?0:(1+out[(c+k)+':'+(vr?k:0)])%N]);
    const safe=res.filter(r=>r[1]!==0);ok[c+':'+lk]=safe.map(r=>r[0]);out[c+':'+lk]=(safe.length?safe[0]:res[0])[1];}
  return c31Plans[k0]=ok;}
GAMES.c31.bot=(d,s,lv)=>{const all=c31Steps(d),notT=all.filter(k=>d.n+k<d.tgt);
  const plan=c31Plan(d.tgt,Math.max(2,aliveSeats(d).length),d.vr)[d.n+':'+(d.vr?d.lk||0:0)]||[];let k;
  if(lv===3||(lv===2&&Math.random()<.6))k=plan.length?pickR(plan):(notT.includes(1)?1:all[0]);
  else k=notT.length&&Math.random()<(lv===1?.8:.95)?pickR(notT):pickR(all);
  return botDo(d,s,'m',k);};
