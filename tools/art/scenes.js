// Scenes for the drawn games in the approved identity («عيال الحارة»): navy outline, flat fills, Najdi walls, the kids.
// Runs inside the app's page (KH). Units: 4 px = 1 unit of the prototype's game map.
window.HSCN=(()=>{
const OL=KH.OL,A=KH.art,o=(w=2.4)=>` stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const PAL={day:{sky:'#8FD3F5',sky2:'#D9F1FB',wall:'#E3B778',wall2:'#C9975A',roof:'#F0CC93',gr:'#6CC36F',gr2:'#61B765',grd:'#4E9F57',sand:'#F3D9A0',sand2:'#E2BE7C',earth:'#E8C48C',earth2:'#D9AF72',win:'#5C3A22',lane:'#EDBE7F',lane2:'#E0AC69',dark:'#7A5232',hill:'#F0D3A0',cloud:1},
 night:{sky:'#1B2A4E',sky2:'#3A4C7E',wall:'#A9804F',wall2:'#87623A',roof:'#C39A64',gr:'#3E8F5A',gr2:'#378451',grd:'#2A6B43',sand:'#D9B878',sand2:'#BF9A5C',earth:'#8E6B45',earth2:'#7D5C39',win:'#FFD27A',lane:'#D9A468',lane2:'#CB9355',dark:'#4A3222',hill:'#4C5C86',cloud:0}};
const T=(x,y,s,c,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${c}</g>`;
// a Najdi wall seen from the front: stepped teeth on top, a band of triangles, windows
function wall(x,y,w,h,P,{win=[],door=[],tooth=26,band=true}={}){let t=`M${x} ${y+h}V${y}`;const n=Math.round(w/tooth),q=w/n;for(let i=0;i<n;i++){const a=x+i*q;t+=`h${q*.22}v-7h${q*.16}v-8h${q*.24}v8h${q*.16}v7h${q*.22}`;}
  t+=`V${y+h}z`;let s=`<path d="${t}" fill="${P.wall}"${o()}/><path d="M${x+1.5} ${y+7}h${w-3}" stroke="${P.roof}" stroke-width="7"/>`;
  if(band)for(let i=0;i<n*2;i++)s+=`<path d="M${x+(i+.5)*q/2-4.5} ${y+24}l4.5-8 4.5 8z" fill="${P.wall2}"/>`;
  s+=`<path d="M${x+1.5} ${y+h-6}h${w-3}" stroke="${P.wall2}" stroke-width="10"/>`;
  for(const [a,b,k=1] of win)s+=`<rect x="${x+a-8*k}" y="${y+b}" width="${16*k}" height="${22*k}" rx="${3*k}" fill="${P.win}"${o(2)}/><path d="M${x+a} ${y+b}v${22*k}M${x+a-8*k} ${y+b+11*k}h${16*k}" stroke="${OL}" stroke-width="1.4"/>`;
  for(const [a,b,c] of door)s+=`<path d="M${x+a-14} ${y+h}v-38q14-14 28 0v38z" fill="${c}"${o(2.2)}/><path d="M${x+a} ${y+h}v-44M${x+a-10} ${y+h-30}h20M${x+a-10} ${y+h-14}h20" stroke="${OL}" stroke-width="1.3" opacity=".6"/>`;return s;}
const sky=(w,h,P,id)=>`<defs><linearGradient id="sk${id}" x2="0" y2="1"><stop stop-color="${P.sky}"/><stop offset="1" stop-color="${P.sky2}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#sk${id})"/>`+(P.cloud?(id==='aday'?'':T(w*.8,52,1,`<circle r="20" fill="#FFD968"${o()}/>`))+[[.2,48,1],[.55,30,.7]].map(([a,y,k])=>T(w*a,y,k,`<path d="M-34 10a12 12 0 0 1 6-23a18 18 0 0 1 33-5a14 14 0 0 1 25 12a9 9 0 0 1 0 16z" fill="#fff"${o(2.4/k)}/>`)).join(''):A.moon(w*.82,48)+[...Array(26)].map((_,i)=>`<circle cx="${(i*97)%w}" cy="${(i*41)%Math.round(h*.4)}" r="${1+i%3*.4}" fill="#fff" opacity="${.4+i%4*.15}"/>`).join(''));
const kid=(who,x,y,s,q={})=>KH.kid({who,x,y,s,...q});
const heads=(L)=>L.map(([w,x,y,s,m])=>KH.kid({who:w,pose:'peek',x,y,s,mood:m||'k'})).join('');
const HO=[{t:[72,112],c:[24,24],w:[[0,64,62,6]],s:[[66,28,26,13]]},{t:[50,114],c:[50,20],w:[[32,58,36,6]],s:[[8,74,20,16]]},{t:[20,112],c:[78,26],w:[[46,40,6,54]],s:[[62,60,26,14]]}];
function golf(i,m){const P=PAL[m],h=HO[i],u=v=>v*4,X=v=>u(v)+24,W=448,H=568;let s=`<rect width="${W}" height="${H}" fill="${P.earth}"/>`;
  // turf
  s+=`<rect x="24" y="24" width="400" height="520" fill="${P.gr}"/>`;for(let k=0;k<13;k+=2)s+=`<rect x="24" y="${24+k*40}" width="400" height="40" fill="${P.gr2}"/>`;
  for(let k=0;k<34;k++){const x=40+(k*137)%370,y=44+(k*211)%480;s+=`<path d="M${x} ${y}l-3-8M${x} ${y}l1-10M${x} ${y}l5-7" stroke="${P.grd}" stroke-width="2" stroke-linecap="round" opacity=".55"/>`;}
  for(const [x,y,w,q] of h.s){const cx=X(x+w/2),cy=X(y+q/2),a=u(w)/2,b=u(q)/2;s+=`<path d="M${cx-a} ${cy}q${-2} ${-b} ${a*.7} ${-b}q${a*.5} ${-7} ${a*.8} 1q${a*.55} 3 ${a*.5} ${b}q2 ${b*.9} ${-a*.7} ${b}q${-a*.5} 6 ${-a*.8} -1q${-a*.55} -2 ${-a*.5} ${-b}z" fill="${P.sand}"${o()}/><path d="M${cx-a*.7} ${cy+3}q${a*.7} 12 ${a*1.4} 0" fill="none" stroke="${P.sand2}" stroke-width="3" stroke-linecap="round"/>`+[...Array(9)].map((_,k)=>`<circle cx="${cx-a*.7+k*a*.17}" cy="${cy-b*.4+(k*7)%Math.round(b)}" r="1.6" fill="${P.sand2}"/>`).join('');}
  s+=`<rect x="${X(h.t[0]-7)}" y="${X(h.t[1]-4.5)}" width="56" height="36" rx="7" fill="${P.grd}"${o(2)}/>`;
  // mud walls: a light top, a darker south face, like the houses of the hide map
  const mud=(x,y,w,q,f=14)=>`<rect x="${x+5}" y="${y+f+4}" width="${w}" height="${q}" rx="3" fill="#0B1E12" opacity=".25"/><rect x="${x}" y="${y}" width="${w}" height="${q+f}" rx="3" fill="${P.wall2}"${o()}/><rect x="${x}" y="${y}" width="${w}" height="${q}" rx="3" fill="${P.roof}"${o()}/>`+[...Array(Math.max(0,Math.floor((w-10)/18)))].map((_,k)=>`<path d="M${x+10+k*18} ${y+q+f-3}l5-8 5 8z" fill="${P.wall}" opacity=".9"/>`).join('')+(w>q?`<path d="M${x+8} ${y+q/2}h${w-16}" stroke="${P.wall}" stroke-width="3" stroke-dasharray="7 7" stroke-linecap="round"/>`:`<path d="M${x+w/2} ${y+8}v${q-14}" stroke="${P.wall}" stroke-width="3" stroke-dasharray="7 7" stroke-linecap="round"/>`);
  s+=mud(-6,-6,460,24,12);s+=mud(-6,10,24,552,0)+mud(430,10,24,552,0);
  for(const [x,y,w,q] of h.w)s+=mud(X(x)-(x?0:6),X(y),u(w)+(x?0:6),u(q)-(w>q?10:8),w>q?12:10);
  const cx=X(h.c[0]),cy=X(h.c[1]);s+=`<ellipse cx="${cx}" cy="${cy}" rx="13" ry="11" fill="#10301B"${o()}/><path d="M${cx} ${cy}v-74" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M${cx} ${cy}v-74" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M${cx+2} ${cy-74}q14-7 24 0t22 1l-7 13 6 13q-12 6-22 0t-23 1z" fill="#EC6158"${o()}/>`;
  s+=mud(-6,544,460,34,0);
  const pr=[[A.palm(0,0,1,0),412,46,1.25],[A.jar(0,0),36,528,1.1]];if(i!==1)pr[0][1]=36,pr[0][2]=i?46:520,pr[1][1]=410,pr[1][2]=i?524:40;if(!i){pr[0][1]=40;pr[0][2]=470;}
  s+=pr.map(([c,x,y,k])=>T(x,y,k,c)).join('');if(m==='night')s+=A.lights(14,14,434,14,26,13,0);return [W,H,s];}
// bowling in the lane between the houses
const PY=y=>1/(1+y*.13),SX=(x,y)=>(50+x*40*PY(y))*4,SY=y=>(136-(1-PY(y))/(1-PY(12))*122)*4;
function bowl(m){const P=PAL[m],W=400,H=568;let s=sky(W,150,P,'b'+m);
  s+=wall(-10,46,150,120,P,{win:[[60,34],[112,34]]})+wall(260,46,150,120,P,{win:[[38,34],[90,34]]})+wall(118,22,164,130,P,{win:[[30,30,.8],[134,30,.8]],tooth:27});
  s+=`<rect y="112" width="${W}" height="${H}" fill="${P.earth}"/>`;for(let k=0;k<30;k++)s+=`<ellipse cx="${(k*151)%W}" cy="${150+(k*83)%410}" rx="7" ry="3" fill="${P.earth2}"/>`;
  const q=(a,b,y0,y1,f,e='')=>`<path d="M${SX(a,y0)} ${SY(y0)}L${SX(a,y1)} ${SY(y1)}L${SX(b,y1)} ${SY(y1)}L${SX(b,y0)} ${SY(y0)}z" fill="${f}"${e}/>`;
  // the pit: an arched gate in the wall
  s+=`<path d="M136 74q64-52 128 0v26h-128z" fill="#2A1A12"${o()}/>`;
  s+=q(-1.36,1.36,-.6,12.6,P.wall2,o())+q(-1.24,1.24,-.6,12.6,'#5B4030',o(2))+q(-1,1,-.6,12.6,P.lane,o());
  for(let k=0;k<10;k++)if(k%2)s+=q(-1+k*.2,-.8+k*.2,-.6,12.6,P.lane2);
  for(const [a,b] of [[-.62,3],[.4,6],[-.2,8.4],[.75,1.9]])s+=q(a,a+.18,b,b+.04,P.dark);
  s+=q(-1,1,1.24,1.36,'#EC6158');for(let k=-3;k<4;k++){const x=k*.26,y=4-Math.abs(k)*.2;s+=`<path d="M${SX(x-.06,y)} ${SY(y)}L${SX(x+.06,y)} ${SY(y)}L${SX(x,y+.45)} ${SY(y+.45)}z" fill="#EC6158"${o(1.6)}/>`;}
  s+=q(-1,1,-.6,12.6,'none',o());
  // the kids cheer along the lane, smaller as they are farther
  for(const [w,x,y,po,mo] of [[1,-1.85,8.2,'stand','k'],[4,1.9,7.4,'cheer','g'],[2,-1.82,4.2,'cheer','g'],[5,1.84,3.6,'wave','g']])s+=kid(w,SX(x,y),SY(y)+4,3.2*PY(y),{pose:po,mood:mo});
  s+=A.lights(-6,34,406,34,46,15,0);return [W,H,s];}
function arch(m){const P=PAL[m],W=400,H=520;let s=sky(W,330,P,'a'+m);
  s+=T(56,268,3,A.palm(0,0,1,0))+T(352,262,2.6,A.palm(0,0,1,0));
  s+=heads([[2,96,238,1.35,'g'],[5,304,238,1.35,'k']])+wall(-10,250,420,120,P,{win:[[44,38],[376,38]],tooth:28});
  s+=`<path d="M0 366q200-16 400 0v160H0z" fill="${P.gr}"${o()}/>`;for(let k=0;k<26;k++){const x=(k*139)%400,y=386+(k*59)%130;s+=`<path d="M${x} ${y}l-4-9M${x} ${y}l1-11M${x} ${y}l6-8" stroke="${P.grd}" stroke-width="2.4" stroke-linecap="round"/>`;}
  const lg=(a,b,c,d)=>`<path d="M${a} ${b}L${c} ${d}" stroke="${OL}" stroke-width="17" stroke-linecap="round"/><path d="M${a} ${b}L${c} ${d}" stroke="#A86F3C" stroke-width="12" stroke-linecap="round"/><path d="M${a-2} ${b}L${c-2} ${d}" stroke="#C98F56" stroke-width="3" stroke-linecap="round"/>`;
  s+=`<ellipse cx="200" cy="452" rx="112" ry="13" fill="#0B1E12" opacity=".28"/>`+lg(120,448,166,300)+lg(280,448,234,300)+lg(150,398,250,398);
  s+=`<circle cx="200" cy="200" r="162" fill="#E5BE6E"${o(3)}/>`;for(let k=0;k<40;k++){const a=k*Math.PI/20;s+=`<path d="M${200+Math.cos(a)*147} ${200+Math.sin(a)*147}L${200+Math.cos(a+.05)*158} ${200+Math.sin(a+.05)*158}" stroke="#B98A3E" stroke-width="3.4" stroke-linecap="round"/>`;}
  const RC=['#fff','#fff','#2D4763','#2D4763','#4AB1E8','#4AB1E8','#EC6158','#EC6158','#F6C445','#F6C445'];for(let k=0;k<10;k++)s+=`<circle cx="200" cy="200" r="${144-k*14.4}" fill="${RC[k]}"${k%2?` stroke="${OL}" stroke-width="1" stroke-opacity=".35"`:o(k?2:2.6)}/>`;
  if(m==='night')s+=A.lights(-6,20,406,20,30,14,0);return [W,H,s];}
function jump(m){const P=PAL[m],W=600,H=680;let s=sky(W,420,P,'j'+m);
  s+=T(60,300,3.2,A.palm(0,0,1,0))+T(548,300,3,A.palm(0,0,1,0));
  s+=wall(150,196,300,150,P,{win:[[60,40,1.2],[150,40,1.2],[240,40,1.2]],tooth:30});
  s+=heads([0,1,2,3,4,5,6,7].map((w,k)=>[w,40+k*75,284+(k%2)*4,1.7,k%3?'g':'k']))+wall(-10,302,620,84,P,{tooth:31});
  s+=`<rect x="-6" y="372" width="612" height="320" fill="${P.sand}"${o()}/>`;for(let k=0;k<40;k++)s+=`<ellipse cx="${(k*157)%600}" cy="${396+(k*67)%280}" rx="9" ry="3" fill="${P.sand2}"/>`;
  s+=`<path d="M0 552h600" stroke="${P.sand2}" stroke-width="5" stroke-dasharray="26 18" stroke-linecap="round"/>`;
  const FX=368;for(const x of [FX-20,FX+20])s+=`<rect x="${x-7}" y="330" width="14" height="222" rx="5" fill="#fff"${o(3)}/><circle cx="${x}" cy="326" r="10" fill="#F6C445"${o(3)}/><rect x="${x-19}" y="544" width="38" height="13" rx="5" fill="#fff"${o(3)}/>`;
  if(m==='night')s+=A.lights(-6,26,606,26,50,18,0);return [W,H,s];}
/* sprites */
const S=(w,h,c)=>[w,h,c];
const pin=()=>`<path d="M-11 0C-25-32-9-54-8-66C-13-88 13-88 8-66C9-54 25-32 11 0z" fill="#fff"${o(3)}/><path d="M-8.6-62h17.2l1.2 6h-19.6z" fill="#EC6158"/><path d="M-11 0C-25-32-9-54-8-66C-13-88 13-88 8-66C9-54 25-32 11 0z" fill="none"${o(3)}/><path d="M-11-22q-1-14 5-24" fill="none" stroke="#C9D5E2" stroke-width="3.4" stroke-linecap="round"/>`;
const pins=()=>{let s='';for(let k=0;k<9;k++){const a=(k-1)*45;s+=T(100+k*200,150,1.35,(k?`<ellipse cx="0" cy="-2" rx="30" ry="7" fill="#1B0E05" opacity=".28"/>`+T(0,-13,1,T(0,0,1,`<g transform="translate(0 40)">${pin()}</g>`,a+180)):`<ellipse rx="17" ry="6" fill="#1B0E05" opacity=".3"/>`+pin()));}return S(1800,200,s);};
const balls=()=>{let s='';for(let k=0;k<12;k++){const a=k*30-20;const H=[[-.22,.0],[.22,.0],[0,.42]].map(([x,d])=>{const p=(a+d*57)*Math.PI/180,v=Math.sin(p),z=Math.cos(p);return z>.12?`<ellipse cx="${x*84}" cy="${-v*84*.94}" rx="9" ry="${9*z}" fill="${OL}"/>`:'';}).join('');s+=T(110+k*220,110,1,`<circle r="94" fill="#EC6158"${o(9)}/><path d="M-86-28a90 90 0 0 0 128 104a94 94 0 0 1-128-104z" fill="#C9453D"/>${H}<path d="M-56-50q14-22 40-28" fill="none" stroke="#FFB9B3" stroke-width="13" stroke-linecap="round"/><circle r="94" fill="none"${o(9)}/>`);}return S(2640,220,s);};
const arrow=()=>S(200,200,`<path d="M100 100L58 164" stroke="${OL}" stroke-width="17" stroke-linecap="round"/><path d="M100 100L58 164" stroke="#E9B872" stroke-width="9" stroke-linecap="round"/><path d="M72 142l-26 4-10 22 14 14 22-8 8-22z" fill="#EC6158"${o(7)}/><path d="M74 146L46 176" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>`);
const bow=k=>{const p=k/3,e=70+p*46,n=104+p*96,L=52+p*14,R=748-p*14;const c=`M${L} ${e+34}C${L+130} ${e-18} 320 ${26-p*4} 400 ${26-p*4}S${R-130} ${e-18} ${R} ${e+34}`;return `<path d="M${L} ${e+34}L400 ${n}L${R} ${e+34}" fill="none" stroke="${OL}" stroke-width="9" stroke-linejoin="round"/><path d="M${L} ${e+34}L400 ${n}L${R} ${e+34}" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="${c}" fill="none" stroke="${OL}" stroke-width="35" stroke-linecap="round"/><path d="${c}" fill="none" stroke="#B0713A" stroke-width="24" stroke-linecap="round"/><path d="${c}" fill="none" stroke="#D79C5F" stroke-width="6" stroke-linecap="round" transform="translate(0 -5)"/><rect x="356" y="6" width="88" height="40" rx="12" fill="#2F9E8F"${o(6)}/><path d="M400 ${n}V-30" stroke="${OL}" stroke-width="19" stroke-linecap="round"/><path d="M400 ${n}V-30" stroke="#E9B872" stroke-width="10" stroke-linecap="round"/><path d="M400 -62l17 40h-34z" fill="#DCE6F0"${o(6)}/><path d="M400 ${n-6}l-24 10v-44l24-22 24 22v44z" fill="#EC6158"${o(6)}/>`;};
const bows=()=>S(3200,400,[0,1,2,3].map(k=>`<g transform="translate(${k*800} 90)">${bow(k)}</g>`).join(''));
const flags=()=>{let s='';for(let k=1;k<4;k++){const L=[62,82,104][k-1],d=[44,22,4][k-1];s+=T((k-1)*200+36,30,1,`<path d="M0 0v160" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M0 0v160" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M5 6q${L*.3}-12 ${L*.55} ${d*.4}T${L+14} ${d+10}l-12 18 8 20q-${L*.3} 8-${L*.5}-${8-d*.2}T5 66z" fill="#EC6158"${o(6)}/><circle r="9" fill="#F6C445"${o(5)}/>`);}return S(600,200,s);};
const pole=()=>S(260,60,`<rect x="8" y="10" width="244" height="38" rx="19" fill="#fff"${o(7)}/><path d="M56 13.5h48v31h-48zM156 13.5h48v31h-48z" fill="#EC6158"/><rect x="8" y="10" width="244" height="38" rx="19" fill="none"${o(7)}/>`);
/* the horse, drawn like the kids: every part twice, a wide navy pass under a colour pass, so the parts melt into one body */
function horse(k){const ti=Math.PI*2*k/8,f=(p,a,c)=>a*Math.sin(ti+p)+c,b=(p,c)=>-(18+34*Math.max(0,Math.cos(ti+p+c)));let Lg,nk=0;
  if(k<8)Lg=[[f(0,36,6),b(0,.5)],[f(.7,36,6),b(.7,.5)],[f(2.9,34,-4),b(2.9,.3)],[f(3.6,34,-4),b(3.6,.3)]],nk=5*Math.sin(ti+.6);else[Lg,nk]={8:[[[62,-95],[54,-100],[-24,-8],[-32,-6]],-6],9:[[[66,-112],[58,-118],[-52,-22],[-60,-26]],8],10:[[[34,-4],[22,-6],[8,-62],[0,-66]],4],11:[[[6,-4],[-4,-4],[4,-10],[-6,-8]],-3]}[k];
  const M=4,r=Math.PI/180,R=(x,z)=>{const a=nk*r;return [14+(x-14)*Math.cos(a)-(z-4)*Math.sin(a),4+(x-14)*Math.sin(a)+(z-4)*Math.cos(a)];};
  const cap=(p,q,c,g)=>{const [x0,z0,r0]=p,[x1,z1,r1]=q,d=Math.hypot(x1-x0,z1-z0)||1,nx=(z1-z0)/d,nz=-(x1-x0)/d,a=r0+g,e=r1+g,P=(x,z)=>`${(x*M).toFixed(1)} ${(-z*M).toFixed(1)}`;return `<path d="M${P(x0+nx*a,z0+nz*a)}L${P(x1+nx*e,z1+nz*e)}L${P(x1-nx*e,z1-nz*e)}L${P(x0-nx*a,z0-nz*a)}z" fill="${c}"/><circle cx="${x0*M}" cy="${-z0*M}" r="${a*M}" fill="${c}"/><circle cx="${x1*M}" cy="${-z1*M}" r="${e*M}" fill="${c}"/>`;};
  const chain=(pts,c,g)=>pts.slice(1).map((p,i)=>cap(pts[i],p,c,g)).join('');const both=(L,c,g=.85)=>L.map(p=>chain(p,OL,g)).join('')+L.map(p=>chain(p,c,0)).join('');
  const leg=(x,z,[a,bb],fo)=>{const [l1,l2]=fo?[9.5,8.5]:[10,9],A1=a*r,B1=(a+bb)*r,kx=x+l1*Math.sin(A1),kz=z-l1*Math.cos(A1),fx=kx+l2*Math.sin(B1),fz=kz-l2*Math.cos(B1);return {p:[[x,z,fo?4.4:5.6],[kx,kz,2.5],[fx,fz,1.9]],h:[[fx+.6*Math.sin(B1),fz-.6*Math.cos(B1),1.9],[fx+2.6*Math.sin(B1+.5),fz-2.6*Math.cos(B1+.5),2.4]]};};
  const L=[leg(13,-3,Lg[0],1),leg(11,-3,Lg[1],1),leg(-12,-1,Lg[2],0),leg(-14,-1,Lg[3],0)],br='#B5703A',dk='#8F5429',mn='#4A2C1A',fl=k===11?0:1,wv=k<8?Math.sin(ti):.5;
  let s=`<g transform="translate(320 300)">`;
  s+=both([L[1].p,L[3].p],dk)+both([L[1].h,L[3].h],'#2B2320');
  s+=both([[[-18,3,1.9],[-24,5+wv,2.9],[-31-3*fl,1+4*fl+wv*2,2.7],[-36-5*fl,-6+9*fl+wv*3,1]]],mn);
  const nq=[[15,4,7],[20,11,5.6],[25,18,4.8]].map(([x,z,q])=>[...R(x,z),q]),hd=[[26,19.5,5],[31,16.5,4],[35.5,13,3.1]].map(([x,z,q])=>[...R(x,z),q]),bd=[[-10,0,9.3],[2,.3,8.6],[12,1,8.6]];
  const ear=[[...R(23.6,22),1.8],[...R(25,28),.5]];
  s+=chain([[...R(24.8,24),2.6],[...R(20,17.5),3.2],[...R(14.5,9.5),2.6]],OL,.85)+[0,1,2,3].map(i=>{const [x,z]=R(24-i*3,23.5-i*4.6);return chain([[x,z,2.2],[x-6-3*fl,z+(1.5*fl-2)+wv,.9]],OL,.85);}).join('')+chain([[...R(24.8,24),2.6],[...R(20,17.5),3.2],[...R(14.5,9.5),2.6]],mn,0)+[0,1,2,3].map(i=>{const [x,z]=R(24-i*3,23.5-i*4.6);return chain([[x,z,2.2],[x-6-3*fl,z+(1.5*fl-2)+wv,.9]],mn,0);}).join('');
  s+=both([ear,L[0].p,L[2].p,bd,nq,hd],br)+both([L[0].h,L[2].h],'#2B2320');
  s+=cap([-10,-5.6,2.6],[8,-5.8,2.4],'#9E5F2F',0);const P=(x,z)=>R(x,z).map((v,i)=>v*M*(i?-1:1));
  const [ex,ey]=P(29,20),[nx,ny]=P(36.8,13.6),[mx,my]=P(33.6,10.9),[b1,b2]=P(25.8,15.2);
  const w=(a,b2,c2,d)=>{const p=P(a,b2),q=P(c2,d);return `<path d="M${p}L${q}" stroke="#fff" stroke-width="13" stroke-linecap="round"/>`;};
  s+=w(30.6,18.6,34,15.6)+`<circle cx="${ex}" cy="${ey}" r="5.4" fill="#22140C"/><circle cx="${ex+1.8}" cy="${ey-2}" r="1.7" fill="#fff"/><path d="M${ex-8} ${ey-9}q8-6 15-1" fill="none" stroke="${mn}" stroke-width="4" stroke-linecap="round"/><circle cx="${nx}" cy="${ny}" r="2.8" fill="#4A2C1A"/><path d="M${mx} ${my}q8 1 14-4" fill="none" stroke="#4A2C1A" stroke-width="3" stroke-linecap="round"/>`;
  // bridle, saddle cloth with Najdi triangles
  const h1=P(30,12.8),h2=P(27,22.8),h3=P(33.4,18.4),h4=P(31.4,11);s+=`<path d="M${h2}L${h1}M${h3}L${h4}" stroke="#D94F46" stroke-width="5" stroke-linecap="round"/>`;
  s+=`<path d="M-34 -36q30 -12 62 0l4 38q-34 12-70 0z" fill="#EC6158"${o(3.6)}/><path d="M-36 -6l9 10 9-10 9 10 9-10 9 10 9-10 9 9" fill="none" stroke="#F6C445" stroke-width="4" stroke-linejoin="round"/>`;
  // the rider: حمود, red cap and all, leaning with the jump
  const ln=(k===8||k===9?16:k===11?0:8);s+=`<g transform="translate(0 -34) rotate(${ln})">${cap2([[0,0],[0,-34]],17,'#fff')}</g>`;
  const c2=(pts,w1,c)=>cap2(pts,w1,c),qx=(x,y)=>{const a=ln*r;return [x*Math.cos(a)-y*Math.sin(a),-34+x*Math.sin(a)+y*Math.cos(a)];};
  const rein=P(31,13);const sh=qx(2,-32),hand=[sh[0]+44,sh[1]+19];
  s+=`<path d="M${hand}Q${(hand[0]+rein[0])/2} ${(hand[1]+rein[1])/2+14} ${rein}" fill="none" stroke="${OL}" stroke-width="3"/>`;
  s+=c2([[2,-30],[26,-16],[14,14]],13,'#3F6FB5')+c2([[14,14],[22,20]],10,'#fff');
  s+=c2([sh,[sh[0]+22,sh[1]+20],hand],10,'#EC6158')+`<circle cx="${hand[0]+3}" cy="${hand[1]}" r="8" fill="#F2C29B"${o(3.4)}/>`;
  const hh=qx(6,-68);s+=`<g transform="translate(${hh}) rotate(${ln*.4})"><circle r="25" fill="#F2C29B"${o(3.6)}/><path d="M-26-3a26 26 0 0 1 50-9l-1 3q-24-6-49 6z" fill="#EC6158"${o(3.6)}/><path d="M12-15q20-3 27 6q-13 4-26 1z" fill="#C9453D"${o(3.6)}/><circle cx="7" cy="3" r="2.9" fill="#22374F"/><circle cx="18" cy="3" r="2.9" fill="#22374F"/><path d="M2-4q4-3 8-1M15-5q4-2 7 1" fill="none" stroke="#22374F" stroke-width="2.6" stroke-linecap="round"/><path d="M6 11q7 7 13 0" fill="${k===11?'none':'#8E2F2A'}" stroke="#22374F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-12" cy="5" r="5" fill="#F2C29B" stroke="#22374F" stroke-width="2.4"/></g>`;
  return s+'</g>';}
const cap2=(pts,w,c)=>{const d='M'+pts.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L');return `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w*2+7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w*2}" stroke-linecap="round" stroke-linejoin="round"/>`;};
const horses=()=>S(640*12,480,[...Array(12)].map((_,k)=>`<g transform="translate(${k*640} 0)">${horse(k)}</g>`).join(''));
const kids=()=>{const K=[{pose:'hold',acc:'club',mood:'hm'},{pose:'cheer',mood:'g'},{pose:'sad',mood:'sad'}];return S(600,240,K.map((q,k)=>KH.kid({who:0,x:100+k*200,y:226,s:3,...q})).join(''));};
return {golf,bowl,arch,jump,pins,balls,arrow,bows,flags,pole,horses,kids};})();
