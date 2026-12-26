'use strict';
/* =====================================================================================================
   SCN: «عدّة المشاهد»: the drawn scenes of the games, in the look of the street games (docs/art-kit.md): navy outline
   (KH.OL), flat fills, Najdi mud walls, the kids. A day scene with the light theme, a night one with the dark theme.
   A game keeps its own map: SCN only draws, and turns a finger's move into the same press its button makes.

   The rules every scene keeps (the owner: a flag must not look painted on the ground; the drawing must give real measure):
     1. One view a scene: 'top' (the ground seen from above, what stands on it drawn upright, as in the hide map) or
        'front' (from eye level: the ground runs back to a horizon, what is farther is smaller and higher).
     2. Real sizes: a piece takes k, the pixels a centimetre has where it stands, and draws its real size (SCN.CM).
        Only a ball and its hole are drawn larger than life, so they can be seen and played.
     3. One light, from the upper left: whatever stands has a base on the ground and a shadow thrown to the lower right, as
        long as it is tall (SCN.cast). What lies flat has none; what is sunk (a hole, sand, water) has a dark inner edge.
     4. Nothing stands on a playing surface unless the game's own map has it there.

     SCN.bg(fam,id,w,h,draw,fit) a still scene as the CSS background of an <svg>; draw(P,night) gives the SVG inside.
                                 fam: one per game (a new id of a family replaces the old one). Gives the class name.
                                 fit 'cover': for an <svg> that slices its viewBox (preserveAspectRatio … slice);
                                 'foot': for one that keeps its shape at the bottom of its box (xMidYMax meet)
     SCN.kid(o)                  KH.kid(o) for inside a still scene (the picture itself, not a <use> of the page's)
     SCN.kidAt(x,y,k,o,view)     a kid of real height standing at x,y with its shadow (for a still scene)
     SCN.kidS(k)  SCN.kidSh(x,y,s,view)   the scale of a real kid, and a kid's shadow alone (for a kid drawn by the page)
     SCN.cast(d,x,y,s,view)      the shadow of an upright outline d (base at 0,0, up is -y)
     SCN.pic(key,vb,make)        a drawing made once a page; gives its id, for <use href="#id">
     SCN.wallF/palmF/railF/jarF  front-view pieces of real size; SCN.mud/flagT/cupT/turf/sand/water  top-view pieces
     SCN.horse(k,o)              the horse and its rider: k 0..7 gallop, 8 take-off, 9 over, 10 landing, 11 stand
     SCN.grab(el,{down,move,up}) a finger on a scene, in the scene's own units
     SCN.go(ga,i,tx)             the game's real button, kept for the keyboard and screen readers; SCN.fire(ga,i) presses it
     SCN.mover[name]=(el,v)      moves a scene's own piece instead of a needle (n-sport2.js r2Spin)
   ===================================================================================================== */
const SCN=(()=>{
  const OL=KH.OL,A=KH.art,o=(w=2.4)=>` stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const PAL={
    day:{sky:'#8FD3F5',sky2:'#D9F1FB',wall:'#E3B778',wall2:'#C9975A',roof:'#F0CC93',gr:'#6CC36F',gr2:'#61B765',grd:'#4E9F57',sand:'#F3D9A0',sand2:'#E2BE7C',earth:'#E8C48C',earth2:'#D9AF72',win:'#5C3A22',lane:'#EDBE7F',lane2:'#E0AC69',dark:'#7A5232',sea:'#4DB3DB',sea2:'#8AD3EC',sea3:'#2F8FBC',palm:'#3B9467'},
    night:{sky:'#1B2A4E',sky2:'#3A4C7E',wall:'#A9804F',wall2:'#87623A',roof:'#C39A64',gr:'#3E8F5A',gr2:'#378451',grd:'#2A6B43',sand:'#D9B878',sand2:'#BF9A5C',earth:'#8E6B45',earth2:'#7D5C39',win:'#FFD27A',lane:'#D9A468',lane2:'#CB9355',dark:'#4A3222',sea:'#23608C',sea2:'#3F86B0',sea3:'#184A70',palm:'#2C7151'}};
  const T=(x,y,s,c,r=0)=>`<g transform="translate(${x} ${y})${r?` rotate(${r})`:''} scale(${s})">${c}</g>`;
  const uri=s=>encodeURIComponent(s).replace(/'/g,'%27').replace(/\(/g,'%28').replace(/\)/g,'%29');

  /* ---------- measure and shadow ---------- */
  // real sizes in centimetres
  const CM={kid:125,wall:250,house:330,door:205,palm:620,jar:70,rail:115,flag:90,pin:38,target:122,post:180};
  // the shadow a centimetre of height throws, by view (to the lower right)
  const SHV={top:[.45,.25],front:[.6,.1]},SHC='#0B1522';
  const cast=(d,x,y,s=1,v='top',op=.24)=>`<path d="${d}" transform="translate(${f1(x)} ${f1(y)}) matrix(${s} 0 ${f3(-SHV[v][0]*s)} ${f3(-SHV[v][1]*s)} 0 0)" fill="${SHC}" opacity="${op}"/>`;
  const f1=n=>Math.round(n*10)/10,f3=n=>Math.round(n*1000)/1000;
  // a kid's outline in the kid's own units (ground at 0, about 58 tall)
  const KID_D='M-9 0C-11-12-10-26-7-33A13 13 0 1 1 7-33C10-26 11-12 9 0z';
  const kidS=k=>CM.kid*k/58,kidSh=(x,y,s,v='top')=>cast(KID_D,x,y,s,v);

  /* ---------- pieces seen from the front (k: pixels a centimetre) ---------- */
  // a mud wall w wide standing on the ground line by: stepped teeth, a band of triangles, windows [x] and doors [x,colour]
  function wallF(x,by,w,k,P,{h=CM.wall,win=[],door=[],band=true}={}){const H=h*k,y=by-H,n=Math.max(2,Math.round(w/(62*k))),q=w/n,a=11*k,b=13*k,lw=Math.max(1.2,Math.min(2.6,k*2.2));
    let t=`M${f1(x)} ${f1(by)}V${f1(y)}`;for(let i=0;i<n;i++)t+=`h${f1(q*.22)}v${f1(-a)}h${f1(q*.16)}v${f1(-b)}h${f1(q*.24)}v${f1(b)}h${f1(q*.16)}v${f1(a)}h${f1(q*.22)}`;
    let s=`<path d="${t}V${f1(by)}z" fill="${P.wall}"${o(lw)}/><path d="M${f1(x+lw)} ${f1(y+9*k)}h${f1(w-2*lw)}" stroke="${P.roof}" stroke-width="${f1(12*k)}"/>`;
    if(band&&k>.2){const tw=22*k,st=44*k;for(let i=x+st/2;i<x+w-tw;i+=st)s+=`<path d="M${f1(i)} ${f1(y+48*k)}l${f1(tw/2)} ${f1(-24*k)} ${f1(tw/2)} ${f1(24*k)}z" fill="${P.wall2}"/>`;}
    s+=`<path d="M${f1(x+lw)} ${f1(by-9*k)}h${f1(w-2*lw)}" stroke="${P.wall2}" stroke-width="${f1(18*k)}"/>`;
    for(const a0 of win){const ww=52*k,wh=78*k,wy=by-190*k;s+=`<rect x="${f1(x+a0-ww/2)}" y="${f1(wy)}" width="${f1(ww)}" height="${f1(wh)}" rx="${f1(8*k)}" fill="${P.win}"${o(lw*.85)}/><path d="M${f1(x+a0)} ${f1(wy)}v${f1(wh)}M${f1(x+a0-ww/2)} ${f1(wy+wh/2)}h${f1(ww)}" stroke="${OL}" stroke-width="${f1(lw*.6)}"/>`;}
    for(const [a0,c] of door){const dw=96*k,dh=CM.door*k;s+=`<path d="M${f1(x+a0-dw/2)} ${f1(by)}v${f1(-dh+dw/2)}a${f1(dw/2)} ${f1(dw/2)} 0 0 1 ${f1(dw)} 0V${f1(by)}z" fill="${c}"${o(lw)}/><path d="M${f1(x+a0)} ${f1(by)}v${f1(-dh)}" stroke="${OL}" stroke-width="${f1(lw*.6)}" opacity=".6"/>`;}
    return s;}
  // the dark line where something heavy meets the ground
  const foot=(x,by,w,k)=>`<path d="M${f1(x)} ${f1(by+3*k)}h${f1(w)}" stroke="${SHC}" stroke-opacity=".2" stroke-width="${f1(Math.max(3,14*k))}" stroke-linecap="round"/>`;
  // a date palm from the side, standing at x on the ground line by
  function palmF(x,by,k,P,{h=CM.palm,lean=1}={}){const H=h*k,tw=34*k,tx=x+lean*H*.07,ty=by-H*.8,L=H*.36,lw=Math.max(1.2,Math.min(2.6,k*2.4));
    const trunk=`M${f1(x-tw/2)} ${f1(by)}Q${f1(x-tw/2+lean*H*.02)} ${f1(by-H*.45)} ${f1(tx-tw*.36)} ${f1(ty)}h${f1(tw*.72)}Q${f1(x+tw/2+lean*H*.02)} ${f1(by-H*.45)} ${f1(x+tw/2)} ${f1(by)}z`;
    let s=cast(`M${f1(-tw/2)} 0V${f1(-H*.8)}h${f1(tw)}V0zM${f1(-L)} ${f1(-H*.74)}a${f1(L)} ${f1(L*.6)} 0 1 1 ${f1(2*L)} 0a${f1(L)} ${f1(L*.6)} 0 1 1 ${f1(-2*L)} 0`,x,by,1,'front',.2)+`<path d="${trunk}" fill="#A67845"${o(lw)}/>`;
    for(let i=1;i<7;i++){const u=i/7,yy=by-H*.8*u,xx=x+lean*H*.07*u*u;s+=`<path d="M${f1(xx-tw*.42)} ${f1(yy)}q${f1(tw*.42)} ${f1(tw*.3)} ${f1(tw*.84)} 0" fill="none" stroke="#7B5530" stroke-width="${f1(lw*.8)}" stroke-linecap="round"/>`;}
    const fr=(a,m,l)=>`<path transform="translate(${f1(tx)} ${f1(ty)}) rotate(${a}) scale(${m} 1)" d="M0 0C${f1(l*.3)} ${f1(-l*.34)} ${f1(l*.75)} ${f1(-l*.3)} ${f1(l)} ${f1(l*.14)}C${f1(l*.7)} ${f1(-l*.1)} ${f1(l*.35)} ${f1(-l*.08)} 0 ${f1(l*.07)}z" fill="${P.palm}"${o(lw)}/>`;
    for(const [a,m,l] of [[-8,1,1],[-8,-1,1],[-38,1,.95],[-38,-1,.95],[-68,1,.8],[-68,-1,.8],[22,1,.85],[22,-1,.85]])s+=fr(a,m,L*l);
    return s+`<circle cx="${f1(tx)}" cy="${f1(ty)}" r="${f1(tw*.55)}" fill="#C98A2B"${o(lw)}/>`;}
  // a rail fence between two points of the ground line
  function railF(x0,x1,by,k,c='#fff'){const H=CM.rail*k,n=Math.max(2,Math.round((x1-x0)/(170*k))),q=(x1-x0)/n,pw=Math.max(2.4,9*k),lw=Math.max(1,Math.min(2.2,k*2.4));let s='';
    for(const u of [.38,.86])s+=`<rect x="${f1(x0)}" y="${f1(by-H*u-pw*.4)}" width="${f1(x1-x0)}" height="${f1(pw*.8)}" rx="${f1(pw*.3)}" fill="${c}"${o(lw)}/>`;
    for(let i=0;i<=n;i++)s+=`<rect x="${f1(x0+i*q-pw/2)}" y="${f1(by-H)}" width="${f1(pw)}" height="${f1(H)}" rx="${f1(pw*.3)}" fill="${c}"${o(lw)}/>`;return s;}
  const jarF=(x,by,k)=>{const sc=CM.jar*k/21;return cast('M-10 0q-8-16 0-20h20q8 4 0 20z',x,by,sc,'front')+T(f1(x),f1(by-18*sc),f3(sc),A.jar(0,0).replace(/<ellipse[^>]*opacity="\.3"\/>/,''));};
  const kidAt=(x,y,k,p={},v='front')=>kidSh(x,y,kidS(k),v)+kid({...p,x,y,s:f3(kidS(k))});
  const cloud=(x,y,k)=>T(x,y,k,`<path d="M-34 10a12 12 0 0 1 6-23a18 18 0 0 1 33-5a14 14 0 0 1 25 12a9 9 0 0 1 0 16z" fill="#fff"${o(2.4/k)}/>`);
  const sky=(w,h,P,{sun=true,clouds=true}={})=>`<defs><linearGradient id="sk" x2="0" y2="1"><stop stop-color="${P.sky}"/><stop offset="1" stop-color="${P.sky2}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#sk)"/>`+(P===PAL.day?(sun?T(w*.8,52,1,`<circle r="20" fill="#FFD968"${o()}/>`):'')+(clouds?cloud(w*.2,48,1)+cloud(w*.55,30,.7):''):A.moon(w*.82,48)+[...Array(26)].map((_,i)=>`<circle cx="${(i*97)%w}" cy="${(i*41)%Math.round(h*.6)}" r="${1+i%3*.4}" fill="#fff" opacity="${(.4+i%4*.15).toFixed(2)}"/>`).join(''));
  const ground=(w,y,h,c,c2,n=40)=>`<rect y="${y}" width="${w}" height="${h}" fill="${c}"/>`+[...Array(n)].map((_,k)=>`<ellipse cx="${(k*157)%w}" cy="${f1(y+10+(k*67)%Math.max(1,h-14))}" rx="8" ry="3" fill="${c2}"/>`).join('');
  const tuft=(x,y,P)=>`<path d="M${x} ${y}l-3-8M${x} ${y}l1-10M${x} ${y}l5-7" stroke="${P.grd}" stroke-width="2" stroke-linecap="round" opacity=".55"/>`;
  const lights=(x0,y0,x1,y1,sag,n)=>A.lights(x0,y0,x1,y1,sag,n,0);
  // the wind on a flag: w is its force (its sign the way it blows), the cloth is longer and straighter the stronger it is.
  // The pole stands at 0,0 and is h tall; u is the thickness of its lines
  const windFlag=(w,h=64,u=1)=>{const k=Math.min(3,Math.ceil(Math.abs(w)/1.7)),L=[.2,.42,.56,.7][k]*h,d=[.4,.3,.15,.03][k]*h,sd=w<0?-1:1,ch=h*.4;
    return `<path d="M0 0v${-h}" stroke="${OL}" stroke-width="${4.4*u}" stroke-linecap="round"/><path d="M0 0v${-h}" stroke="#fff" stroke-width="${2.2*u}" stroke-linecap="round"/><path transform="translate(0 ${-h}) scale(${sd} 1)" d="M${1.5*u} ${1.5*u}q${f1(L*.3)} ${f1(-ch*.2)} ${f1(L*.55)} ${f1(d*.4)}T${f1(L)} ${f1(d+ch*.1)}l${f1(-L*.12)} ${f1(ch*.28)} ${f1(L*.08)} ${f1(ch*.3)}q${f1(-L*.3)} ${f1(ch*.12)} ${f1(-L*.5)} ${f1(d*.2-ch*.12)}T${1.5*u} ${f1(ch)}z" fill="#EC6158" stroke="${OL}" stroke-width="${1.9*u}" stroke-linejoin="round"/><circle cy="${-h}" r="${2.8*u}" fill="#F6C445" stroke="${OL}" stroke-width="${1.6*u}"/>`;};

  /* ---------- pieces seen from above (k: pixels a centimetre on the ground) ---------- */
  // a mud wall: the box x,y,w,h is its footprint; f of it is the south face in sight, and it throws the shadow of a wall up high
  const mud=(x,y,w,h,P,f=12,up=12)=>{const [sx,sy]=SHV.top,q=h-f;return `<path d="M${x} ${y+h}l${f1(sx*up)} ${f1(sy*up)}h${w}v${-h}l${f1(-sx*up)} ${f1(-sy*up)}z" fill="${SHC}" opacity=".24"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${P.wall2}"${o()}/>${q>0?`<rect x="${x}" y="${y}" width="${w}" height="${q}" rx="3" fill="${P.roof}"${o()}/>`:''}`+(f>7?[...Array(Math.max(0,Math.floor((w-10)/18)))].map((_,k)=>`<path d="M${x+10+k*18} ${y+h-3}l5-${f-5} 5 ${f-5}z" fill="${P.wall}" opacity=".9"/>`).join(''):'')+(w>q?`<path d="M${x+8} ${f1(y+q/2)}h${w-16}" stroke="${P.wall}" stroke-width="3" stroke-dasharray="7 7" stroke-linecap="round"/>`:`<path d="M${f1(x+w/2)} ${y+8}v${q-14}" stroke="${P.wall}" stroke-width="3" stroke-dasharray="7 7" stroke-linecap="round"/>`);};
  function turf(x,y,w,h,P,band=40,n=34){let s=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${P.gr}"/>`;for(let k=0;k*band<h;k+=2)s+=`<rect x="${x}" y="${y+k*band}" width="${w}" height="${Math.min(band,h-k*band)}" fill="${P.gr2}"/>`;for(let k=0;k<n;k++)s+=tuft(x+16+(k*137)%(w-30),y+20+(k*211)%(h-30),P);return s;}
  const blob=(cx,cy,a,b)=>`M${f1(cx-a)} ${f1(cy)}q-2 ${f1(-b)} ${f1(a*.7)} ${f1(-b)}q${f1(a*.5)} -7 ${f1(a*.8)} 1q${f1(a*.55)} 3 ${f1(a*.5)} ${f1(b)}q2 ${f1(b*.9)} ${f1(-a*.7)} ${f1(b)}q${f1(-a*.5)} 6 ${f1(-a*.8)} -1q${f1(-a*.55)} -2 ${f1(-a*.5)} ${f1(-b)}z`;
  // sand lies a little under the grass: the edge nearest the light is in shade
  const sand=(x,y,w,h,P)=>{const a=w/2,b=h/2,cx=x+a,cy=y+b;return `<path d="${blob(cx,cy,a,b)}" fill="${P.sand}"${o()}/><path d="M${f1(cx-a+5)} ${f1(cy+2)}q-1 ${f1(-b+5)} ${f1(a*.7-3)} ${f1(-b+4)}q${f1(a*.45)} -6 ${f1(a*.7)} 0" fill="none" stroke="${P.sand2}" stroke-width="5" stroke-linecap="round"/>`+[...Array(9)].map((_,k)=>`<circle cx="${f1(cx-a*.6+k*a*.15)}" cy="${f1(cy+b*.1+(k*7)%Math.max(1,Math.round(b*.6)))}" r="1.6" fill="${P.sand2}"/>`).join('');};
  const waves=(x,y,w,h,P,step=26)=>{let s='';for(let j=0,r=0;j<h-8;j+=step,r++)for(let i=r%2?22:4;i<w-22;i+=46)s+=`<path d="M${x+i} ${y+j+12}q6-6 12 0t12 0" fill="none" stroke="${P.sea2}" stroke-width="2.6" stroke-linecap="round"/>`;return s;};
  const water=(x,y,w,h,P)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${P.sea}"${o()}/><path d="M${x+5} ${y+h-6}V${y+9}q0-4 4-4H${x+w-6}" fill="none" stroke="${P.sea3}" stroke-width="5" stroke-linecap="round"/>`+waves(x,y+4,w,h-4,P,20);
  // the hole and its flag: the pole stands in the hole, the cloth and the pole throw their shadow on the grass
  const cupT=(x,y,r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f1(r*.86)}" fill="#0E2A18"${o()}/><path d="M${f1(x-r*.78)} ${f1(y+r*.2)}a${f1(r*.8)} ${f1(r*.62)} 0 0 0 ${f1(r*1.56)} 0" fill="none" stroke="#3F7A52" stroke-width="2.4" stroke-linecap="round"/>`;
  function flagT(x,y,k,c='#EC6158'){const H=CM.flag*k,cw=H*.62,ch=H*.36,cl=`M1.5 ${f1(-H)}q${f1(cw*.3)} ${f1(-ch*.25)} ${f1(cw*.52)} 0t${f1(cw*.48)} ${f1(ch*.04)}l${f1(-cw*.15)} ${f1(ch*.48)} ${f1(cw*.13)} ${f1(ch*.48)}q${f1(-cw*.26)} ${f1(ch*.22)} ${f1(-cw*.48)} 0t${f1(-cw*.5)} ${f1(ch*.04)}z`;
    return cast(`M-1.8 0V${f1(-H)}h3.6V0z${cl}`,x,y,1,'top',.3)+`<path d="M${x} ${y}v${f1(-H)}" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M${x} ${y}v${f1(-H)}" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path transform="translate(${x} ${y})" d="${cl}" fill="${c}"${o()}/><circle cx="${x}" cy="${f1(y-H)}" r="4" fill="#F6C445"${o(2)}/>`;}

  /* ---------- still scenes, and drawings made once ---------- */
  const FAM={};
  function bg(fam,id,w,h,draw,fit){const cls='sc-'+fam;try{if(FAM[fam]&&FAM[fam].id===id&&FAM[fam].el.isConnected)return cls;
      // (stretched to its <svg> by default; a scene that keeps its shape needs a size of its own to have one)
      const one=n=>`url("data:image/svg+xml,${uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${fit?`width="${w}" height="${h}"`:'preserveAspectRatio="none"'}>${A.defs()}${A.defs2()}${draw(PAL[n?'night':'day'],n)}</svg>`)}")`;
      const el=FAM[fam]?FAM[fam].el:document.createElement('style');const at=fit==='foot'?'center bottom/contain':'center/'+(fit||'100% 100%');el.textContent=`.${cls}{background:${one(false)} ${at} no-repeat}@media (prefers-color-scheme:dark){.${cls}{background-image:${one(true)}}}`;
      if(!el.isConnected)document.head.appendChild(el);FAM[fam]={id,el};}catch(e){}return cls;}
  const kid=p=>{const u=KH.kid(p),m=u.match(/href="#([^"]+)" transform="([^"]+)"/),el=m&&document.getElementById(m[1]);return el?`<g transform="${m[2]}">${el.outerHTML.replace(/ id="[^"]*"/,'')}</g>`:'';};
  const PIC=new Map();let box=null;
  function pic(key,vb,make){let p=PIC.get(key);if(!p){p={id:'sc-p'+PIC.size,vb,h:make()};PIC.set(key,p);}
    try{if(!box||!box.isConnected){const d=document.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';d.innerHTML='<svg width="0" height="0"><defs></defs></svg>';document.body.appendChild(d);box=d;}
      if(!document.getElementById(p.id)){const [x,y,w,h]=vb,t=document.createElementNS('http://www.w3.org/2000/svg','svg');t.innerHTML=`<image id="${p.id}" x="${x}" y="${y}" width="${w}" height="${h}" href="data:image/svg+xml,${uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${w}" height="${h}">${p.h}</svg>`)}"/>`;box.firstChild.firstChild.appendChild(t.firstChild);}}catch(e){}
    return p.id;}

  /* ---------- the horse, drawn like the kids: every part twice, a wide navy pass under a colour pass ---------- */
  const HB=[-190,-190,390,300],RAD=Math.PI/180;
  function horseMk(k,{coat='#B5703A',coat2='#8F5429',mane='#4A2C1A',shirt='#EC6158',skin='#F2C29B',ride=true}={}){
    const ti=Math.PI*2*k/8,f=(p,a,c)=>a*Math.sin(ti+p)+c,b=(p,c)=>-(18+34*Math.max(0,Math.cos(ti+p+c)));let Lg,nk=0;
    if(k<8){Lg=[[f(0,36,6),b(0,.5)],[f(.7,36,6),b(.7,.5)],[f(2.9,34,-4),b(2.9,.3)],[f(3.6,34,-4),b(3.6,.3)]];nk=5*Math.sin(ti+.6);}
    else [Lg,nk]={8:[[[62,-95],[54,-100],[-24,-8],[-32,-6]],-6],9:[[[66,-112],[58,-118],[-52,-22],[-60,-26]],8],10:[[[34,-4],[22,-6],[8,-62],[0,-66]],4],11:[[[6,-4],[-4,-4],[4,-10],[-6,-8]],-3]}[k];
    const M=4,R=(x,z)=>{const a=nk*RAD;return [14+(x-14)*Math.cos(a)-(z-4)*Math.sin(a),4+(x-14)*Math.sin(a)+(z-4)*Math.cos(a)];};
    const cap=(p,q,c,g)=>{const [x0,z0,r0]=p,[x1,z1,r1]=q,d=Math.hypot(x1-x0,z1-z0)||1,nx=(z1-z0)/d,nz=-(x1-x0)/d,a=r0+g,e=r1+g,P=(x,z)=>`${(x*M).toFixed(1)} ${(-z*M).toFixed(1)}`;return `<path d="M${P(x0+nx*a,z0+nz*a)}L${P(x1+nx*e,z1+nz*e)}L${P(x1-nx*e,z1-nz*e)}L${P(x0-nx*a,z0-nz*a)}z" fill="${c}"/><circle cx="${(x0*M).toFixed(1)}" cy="${(-z0*M).toFixed(1)}" r="${(a*M).toFixed(1)}" fill="${c}"/><circle cx="${(x1*M).toFixed(1)}" cy="${(-z1*M).toFixed(1)}" r="${(e*M).toFixed(1)}" fill="${c}"/>`;};
    const chain=(pts,c,g)=>pts.slice(1).map((p,i)=>cap(pts[i],p,c,g)).join(''),both=(L,c,g=.85)=>L.map(p=>chain(p,OL,g)).join('')+L.map(p=>chain(p,c,0)).join('');
    const leg=(x,z,[a,bb],fo)=>{const [l1,l2]=fo?[9.5,8.5]:[10,9],A1=a*RAD,B1=(a+bb)*RAD,kx=x+l1*Math.sin(A1),kz=z-l1*Math.cos(A1),fx=kx+l2*Math.sin(B1),fz=kz-l2*Math.cos(B1);return {p:[[x,z,fo?4.4:5.6],[kx,kz,2.5],[fx,fz,1.9]],h:[[fx+.6*Math.sin(B1),fz-.6*Math.cos(B1),1.9],[fx+2.6*Math.sin(B1+.5),fz-2.6*Math.cos(B1+.5),2.4]]};};
    const L=[leg(13,-3,Lg[0],1),leg(11,-3,Lg[1],1),leg(-12,-1,Lg[2],0),leg(-14,-1,Lg[3],0)],fl=k===11?0:1,wv=k<8?Math.sin(ti):.5,hoof='#2B2320';
    let s=both([L[1].p,L[3].p],coat2)+both([L[1].h,L[3].h],hoof)+both([[[-18,3,1.9],[-24,5+wv,2.9],[-31-3*fl,1+4*fl+wv*2,2.7],[-36-5*fl,-6+9*fl+wv*3,1]]],mane);
    const nq=[[15,4,7],[20,11,5.6],[25,18,4.8]].map(([x,z,q])=>[...R(x,z),q]),hd=[[26,19.5,5],[31,16.5,4],[35.5,13,3.1]].map(([x,z,q])=>[...R(x,z),q]),bd=[[-10,0,9.3],[2,.3,8.6],[12,1,8.6]],ear=[[...R(23.6,22),1.8],[...R(25,28),.5]];
    const mn=[[[...R(24.8,24),2.6],[...R(20,17.5),3.2],[...R(14.5,9.5),2.6]],...[0,1,2,3].map(i=>{const [x,z]=R(24-i*3,23.5-i*4.6);return [[x,z,2.2],[x-6-3*fl,z+(1.5*fl-2)+wv,.9]];})];
    s+=both(mn,mane)+both([ear,L[0].p,L[2].p,bd,nq,hd],coat)+both([L[0].h,L[2].h],hoof)+cap([-10,-5.6,2.6],[8,-5.8,2.4],coat2,0);
    const P=(x,z)=>R(x,z).map((v,i)=>+(v*M*(i?-1:1)).toFixed(1)),[ex,ey]=P(29,20),[nx,ny]=P(36.8,13.6),[mx,my]=P(33.6,10.9);
    s+=`<path d="M${P(30.6,18.6)}L${P(34,15.6)}" stroke="#fff" stroke-width="13" stroke-linecap="round"/><circle cx="${ex}" cy="${ey}" r="5.4" fill="#22140C"/><circle cx="${ex+1.8}" cy="${ey-2}" r="1.7" fill="#fff"/><path d="M${ex-8} ${ey-9}q8-6 15-1" fill="none" stroke="${mane}" stroke-width="4" stroke-linecap="round"/><circle cx="${nx}" cy="${ny}" r="2.8" fill="#4A2C1A"/><path d="M${mx} ${my}q8 1 14-4" fill="none" stroke="#4A2C1A" stroke-width="3" stroke-linecap="round"/><path d="M${P(27,22.8)}L${P(30,12.8)}M${P(33.4,18.4)}L${P(31.4,11)}" stroke="#D94F46" stroke-width="5" stroke-linecap="round"/>`;
    s+=`<path d="M-34 -36q30 -12 62 0l4 38q-34 12-70 0z" fill="${shirt}"${o(3.6)}/><path d="M-36 -6l9 10 9-10 9 10 9-10 9 10 9-10 9 9" fill="none" stroke="#F6C445" stroke-width="4" stroke-linejoin="round"/>`;
    if(!ride)return s;
    // the rider, leaning with the jump, in the player's colour
    const lim=(pts,w,c)=>{const d='M'+pts.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L');return `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w*2+7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w*2}" stroke-linecap="round" stroke-linejoin="round"/>`;};
    const ln=k===8||k===9?16:k===11?0:8,q=(x,y)=>{const a=ln*RAD;return [x*Math.cos(a)-y*Math.sin(a),-34+x*Math.sin(a)+y*Math.cos(a)];},rein=P(31,13),sh=q(2,-32),hand=[sh[0]+44,sh[1]+19],hh=q(6,-68).map(v=>v.toFixed(1));
    s+=`<g transform="translate(0 -34) rotate(${ln})">${lim([[0,0],[0,-34]],17,'#fff')}</g><path d="M${hand.map(v=>v.toFixed(1))}Q${((hand[0]+rein[0])/2).toFixed(1)} ${((hand[1]+rein[1])/2+14).toFixed(1)} ${rein}" fill="none" stroke="${OL}" stroke-width="3"/>`;
    s+=lim([[2,-30],[26,-16],[14,14]],13,'#3F6FB5')+lim([[14,14],[22,20]],10,'#fff')+lim([sh,[sh[0]+22,sh[1]+20],hand],10,shirt)+`<circle cx="${(hand[0]+3).toFixed(1)}" cy="${hand[1].toFixed(1)}" r="8" fill="${skin}"${o(3.4)}/>`;
    return s+`<g transform="translate(${hh}) rotate(${ln*.4})"><circle r="25" fill="${skin}"${o(3.6)}/><path d="M-26-3a26 26 0 0 1 50-9l-1 3q-24-6-49 6z" fill="${shirt}"${o(3.6)}/><path d="M12-15q20-3 27 6q-13 4-26 1z" fill="${shirt}"${o(3.6)}/><circle cx="7" cy="3" r="2.9" fill="#22374F"/><circle cx="18" cy="3" r="2.9" fill="#22374F"/><path d="M2-4q4-3 8-1M15-5q4-2 7 1" fill="none" stroke="#22374F" stroke-width="2.6" stroke-linecap="round"/><path d="M6 11q7 7 13 0" fill="${k===11?'none':'#8E2F2A'}" stroke="#22374F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-12" cy="5" r="5" fill="${skin}" stroke="#22374F" stroke-width="2.4"/></g>`;}
  // gives the picture's id; the hooves stand 92 units under its middle
  const horse=(k,p={})=>pic('h|'+k+'|'+(p.coat||'')+'|'+(p.shirt||'')+'|'+(p.skin||'')+'|'+(p.ride===false?0:1),HB,()=>horseMk(k,p));

  /* ---------- a finger on a scene ---------- */
  const at=(el,e)=>{const g=el.querySelector('g.std')||el,m=g.getScreenCTM();if(!m)return null;const p=el.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(m.inverse());return {x:q.x,y:q.y,t:performance.now()};};
  // the handlers are read fresh from el._h, so a new render (same element) only swaps them
  function grab(el,h){el._h=h;if(el._sc)return;el._sc=1;let id=null;
    const run=(k,e)=>{const q=at(el,e),f=el._h&&el._h[k];if(q&&f)f(q,e);};
    // (a press on a button drawn inside the scene is the button's, not a gesture)
    el.addEventListener('pointerdown',e=>{if(id!=null||e.button>0||!el._h||S.holdRender||(e.target.closest&&e.target.closest('[data-ga],[data-a]')))return;id=e.pointerId;try{el.setPointerCapture(id);}catch(_){}e.preventDefault();run('down',e);});
    el.addEventListener('pointermove',e=>{if(e.pointerId===id)run('move',e);});
    el.addEventListener('pointerup',e=>{if(e.pointerId!==id)return;id=null;run('up',e);});
    el.addEventListener('pointercancel',e=>{if(e.pointerId!==id)return;id=null;run('off',e);});}
  // the button itself: out of sight, still there for the keyboard, a screen reader and the bots
  const go=(ga,i,tx,key)=>`<button class="sc-go" data-ga="${ga}" data-i="${i}"${key?` data-mkb="${key}"`:''}>${tx}</button>`;
  function fire(ga,i){const b=app.querySelector(`.sc-go[data-ga="${ga}"]`);if(!b||b.disabled)return false;if(i!=null)b.dataset.i=String(Math.round(i));b.click();return true;}
  return {PAL,CM,SHV,o,T,bg,kid,kidAt,kidS,kidSh,cast,foot,pic,wallF,palmF,railF,jarF,windFlag,sky,cloud,mud,turf,tuft,sand,water,waves,lights,cupT,flagT,ground,horse,HB,grab,go,fire,mover:{}};
})();
