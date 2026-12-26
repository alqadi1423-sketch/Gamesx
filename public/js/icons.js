'use strict';
/* drawn icons that replace emoji in game designs (owner: «لا تعتمد اي ايموجي في التصاميم ابدا»).
   Same look as our own emoji (emoji.js): flat fills in the app palette, viewBox 0 0 64 64, a darker lip 3 units under the
   shape (like the «puffed» buttons), a soft white shine, round caps and joins, no ids, gradients or filters, so one screen
   can show many. Main colours read the CSS tokens (--ok, --bad, --gold, --red, --blue, --mut) with the token value as the
   fallback; the lip is the same colour under a dark veil, so a themed colour keeps its lip. Black suits and every
   `mono` icon use currentColor, so they follow the text colour in light and dark.
   Usage: ICON.check() -> '<svg ...>' sized 1.15em (inline next to text); ICON.check(24) -> 24px; ICON.check('2em').
   Options (2nd argument): {mono:1} one flat currentColor glyph (check, cross, arrow, again, heart, star),
   for places where the emoji showed as a text glyph in the text colour; {label:'...'} role=img and
   an aria-label, otherwise aria-hidden; per icon: stone {c}, suit {k:'s'|'h'|'d'|'c'}, arrow {d:'l'|'r'|'u'|'d'|'lr'|'ud'},
   heart {broken:1}, flag {c}. ICON.fromEmoji('🔥', size) maps an emoji of the inventory (docs/research/emoji-inventory.md)
   to its icon, '' when there is none yet. ICON.draw(root) does it for a whole piece of page. */
const ICON=(()=>{
  const v=(n,f)=>`var(--${n},${f})`;
  const OK=v('ok','#3FAE5C'),BAD=v('bad','#E5534B'),RED=v('red','#EC6158'),BLUE=v('blue','#4AB1E8'),GOLD=v('gold','#F0B429'),MUT=v('mut','#5F7590');
  const N='#2D4763',GD='#D99A1B',SKIN='#F7C548',PAPER='#fff',PAPER_D='#B9C6D4',CREAM='#FFF3C4',SUITR='#D43C33';
  const fl=c=>`style="fill:${c}"`;
  const circ=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`;
  // a shape with its lip: the same path 3 units lower, darkened, then the shape
  const lip=(d,c,dy)=>`<g transform="translate(0 ${dy||3})"><path d="${d}" ${fl(c)}/><path d="${d}" fill="#000" opacity=".22"/></g><path d="${d}" ${fl(c)}/>`;
  const shine=(x,y,rx,ry,a)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".38"${a?` transform="rotate(${a} ${x} ${y})"`:''}/>`;
  const ln=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const star=(cx,cy,R,r)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r:R;d+=(i?'L':'M')+(cx+k*Math.cos(a)).toFixed(1)+' '+(cy+k*Math.sin(a)).toFixed(1);}return d+'z';};
  const burst=(cx,cy,R,r,n)=>{let d='';for(let i=0;i<2*n;i++){const a=-Math.PI/2+i*Math.PI/n,k=i%2?r:R;d+=(i?'L':'M')+(cx+k*Math.cos(a)).toFixed(1)+' '+(cy+k*Math.sin(a)).toFixed(1);}return d+'z';};
  const tile=c=>lip('M18 5h28a13 13 0 0 1 13 13v26a13 13 0 0 1-13 13H18A13 13 0 0 1 5 44V18A13 13 0 0 1 18 5z',c)+shine(20,13,8,3.5);
  const HEART='M32 57S7 42 7 24a13 13 0 0 1 25-5 13 13 0 0 1 25 5c0 18-25 33-25 33z';
  const D={
    check:o=>o.mono?ln('M10 34l14 14 30-32','currentColor',9):lip(circ(32,30,26),OK)+shine(22,15,8,4,-25)+ln('M19 31l9 9 17-18','#fff',7.5),
    cross:o=>o.mono?ln('M15 15l34 34M49 15L15 49','currentColor',9):lip(circ(32,30,26),BAD)+shine(22,15,8,4,-25)+ln('M22 20l20 20M42 20L22 40','#fff',7.5),
    fire:()=>lip('M32 4c5 11 19 17 19 34a19 19 0 0 1-38 0c0-9 5-13 9-16 0 6 2 9 6 10-2-11 0-19 4-28z',RED)
      +`<path d="M32 27c3 6 11 10 11 19a11 11 0 0 1-22 0c0-8 7-11 11-19z" ${fl(GOLD)}/><path d="M32 42c2 3 5 5 5 8a5 5 0 0 1-10 0c0-3 3-5 5-8z" fill="${CREAM}"/>`,
    suit:o=>{const k=o.k||'s',red=k==='h'||k==='d',c=red?v('suit-red',SUITR):'currentColor';
      const d=k==='h'?'M32 56S8 41 8 23a12 12 0 0 1 24-6 12 12 0 0 1 24 6c0 18-24 33-24 33z'
        :k==='d'?'M32 5L54 32 32 59 10 32z'
        :k==='c'?circ(32,18,11)+circ(19,35,11)+circ(45,35,11)+circ(32,31,8)+'M27 33L23 56h18l-4-23z'
        :'M32 5C24 18 8 25 8 38a11 11 0 0 0 20 6.5L24 57h16l-4-12.5A11 11 0 0 0 56 38C56 25 40 18 32 5z';
      return `<path d="${d}" style="fill:${c};stroke:${c}" stroke-width="3" stroke-linejoin="round"/>`;},
    target:()=>lip(circ(30,32,25),RED)+`<path d="${circ(30,32,17)}" fill="#fff"/><path d="${circ(30,32,9.5)}" ${fl(RED)}/>`
      +ln('M31 31L53 9',MUT,5)+`<path d="M49 5l9-2-2 9-7 2z" ${fl(GOLD)}/>`+shine(20,18,6,3,-35),
    stone:o=>{const c=o.c||N;return lip(circ(32,30,25),c)+`<circle cx="32" cy="30" r="21" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.5"/><circle cx="32" cy="30" r="25" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="2"/>`+shine(23,20,8,4.5,-30);},
    arrow:o=>{const d=o.d||'l',two=d==='lr'||d==='ud',rot={l:0,u:90,r:180,d:270,lr:0,ud:90}[d]||0;
      const a=ln(two?'M15 31h34M25 21L15 31l10 10M39 21l10 10-10 10':'M46 31H18M29 19L17 31l12 12',o.mono?'currentColor':'#fff',o.mono?8:7);
      const g=`<g transform="rotate(${rot} 32 31)">${a}</g>`;
      return o.mono?g:tile(BLUE)+g;},
    crown:()=>lip('M9 48L6 19l15 12 11-19 11 19 15-12-3 29z',GOLD)
      +`<path d="M9 48h46v4a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" fill="${GD}"/>`
      +`<circle cx="6" cy="18" r="4.5" ${fl(GOLD)}/><circle cx="32" cy="11" r="4.5" ${fl(GOLD)}/><circle cx="58" cy="18" r="4.5" ${fl(GOLD)}/>`
      +`<circle cx="32" cy="38" r="5" ${fl(RED)}/><circle cx="18" cy="40" r="3.5" ${fl(BLUE)}/><circle cx="46" cy="40" r="3.5" ${fl(BLUE)}/>`,
    coin:()=>lip(circ(32,30,26),GOLD)+`<circle cx="32" cy="30" r="18.5" fill="none" stroke="${GD}" stroke-width="3.5"/><path d="M32 17l9 13-9 13-9-13z" fill="${GD}"/>`+shine(22,15,8,4,-25),
    boom:()=>lip(burst(32,31,28,17,9),RED)+`<path d="${burst(32,31,18,10.5,9)}" ${fl(GOLD)}/><circle cx="32" cy="31" r="6" fill="${CREAM}"/>`,
    party:()=>`<path d="M6 59L18 24l22 22z" fill="${GD}" transform="translate(0 3)"/><path d="M6 59L18 24l22 22z" ${fl(GOLD)}/>`
      +`<path d="M14 36l14 14-7 2.5-9.5-9.5zM10 47l7 7-6 2-3-3z" ${fl(RED)}/>`
      +ln('M26 20c2-6 0-10-4-12M44 38c6-2 10 0 12 4',BLUE,4)+ln('M34 26c4-8 10-10 16-8',RED,4)
      +`<rect x="38" y="6" width="6" height="6" rx="1.5" ${fl(OK)} transform="rotate(20 41 9)"/><rect x="52" y="26" width="6" height="6" rx="1.5" ${fl(GOLD)} transform="rotate(-15 55 29)"/><circle cx="54" cy="10" r="3.5" ${fl(RED)}/><circle cx="31" cy="11" r="2.5" ${fl(GOLD)}/><circle cx="51" cy="52" r="3" ${fl(BLUE)}/>`,
    trophy:()=>ln('M17 15H9v5c0 7 5 12 11 12M47 15h8v5c0 7-5 12-11 12',GD,5)
      +lip('M16 6h32v16c0 11-7 19-16 19S16 33 16 22z',GOLD)
      +`<path d="M28 40h8v8h-8z" fill="${GD}"/>`+lip('M19 47h26a4 4 0 0 1 4 4v5H15v-5a4 4 0 0 1 4-4z',GOLD,2)
      +`<path d="${star(32,21,8,3.5)}" fill="#B07B2A"/>`+shine(22,14,3.5,6),
    hand:()=>{const parts='M15 35h34v6c0 11-7 18-17 18s-17-7-17-18z'+'M15 16a4.5 4.5 0 0 1 9 0v24h-9z'+'M24.5 10a4.5 4.5 0 0 1 9 0v28h-9z'+'M34 11a4.5 4.5 0 0 1 9 0v27h-9z'+'M43.5 18a4.5 4.5 0 0 1 9 0v20h-9z';
      return `<path d="${parts}" fill="${GD}" stroke="${GD}" stroke-width="5" stroke-linejoin="round"/><g transform="rotate(-38 12 44)"><rect x="7.5" y="30" width="9" height="20" rx="4.5" fill="${GD}" stroke="${GD}" stroke-width="5"/><rect x="7.5" y="30" width="9" height="20" rx="4.5" fill="${SKIN}"/></g><path d="${parts}" fill="${SKIN}"/>`
        +ln('M24.3 26v10M33.8 26v10M43.3 28v8',GD,2)+shine(29,15,2,4);},
    heart:o=>o.mono?`<path d="${HEART}" fill="currentColor"/>`+(o.broken?ln('M33 17l-6 12 9 6-6 13','#fff',4.5):''):lip(HEART,o.c||RED)+shine(19,22,5,3.5,-30)+(o.broken?ln('M33 17l-6 12 9 6-6 13','#fff',4.5):''),
    star:o=>o.mono?`<path d="${star(32,32,28,13)}" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>`:`<path d="${star(32,32,28,13)}" fill="${GD}" stroke="${GD}" stroke-width="5" stroke-linejoin="round" transform="translate(0 3)"/><path d="${star(32,32,28,13)}" style="fill:${GOLD};stroke:${GOLD}" stroke-width="5" stroke-linejoin="round"/>`+shine(24,24,5,2.5,-35),
    again:o=>{const a=ln('M46.5 24A16 16 0 0 0 18 22.5M17.5 38A16 16 0 0 0 46 39.5',o.mono?'currentColor':'#fff',o.mono?7.5:6.5)
        +`<path d="M51 14v14H37z" fill="${o.mono?'currentColor':'#fff'}" stroke="${o.mono?'currentColor':'#fff'}" stroke-width="2" stroke-linejoin="round"/><path d="M13 48V34h14z" fill="${o.mono?'currentColor':'#fff'}" stroke="${o.mono?'currentColor':'#fff'}" stroke-width="2" stroke-linejoin="round"/>`;
      return o.mono?a:tile(BLUE)+a;},
    cards:()=>`<g transform="rotate(-14 22 32)">`+lip('M10 10h22a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z',BLUE)+`<rect x="10.5" y="14.5" width="21" height="31" rx="2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.5"/></g>`
      +`<g transform="rotate(10 40 34)">`+lip('M28 12h24a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4H28a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z',PAPER)
      +`<path d="M28 12h24a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4H28a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z" fill="none" stroke="${PAPER_D}" stroke-width="1.5"/><path d="M40 43s-9-5.5-9-11.5a4.6 4.6 0 0 1 9-2 4.6 4.6 0 0 1 9 2c0 6-9 11.5-9 11.5z" fill="${SUITR}"/></g>`,
    skull:()=>{const d='M32 6c13 0 22 9 22 21 0 7-3 11-7 14v7a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5v-7c-4-3-7-7-7-14C10 15 19 6 32 6z';
      return `<path d="${d}" fill="${PAPER_D}" transform="translate(0 3)"/><path d="${d}" fill="${PAPER}"/><path d="${d}" fill="none" stroke="${PAPER_D}" stroke-width="1.5"/>`
        +`<path d="M17 29a7 7 0 0 1 14 0c0 4-3 6-7 6s-7-2-7-6zM33 29a7 7 0 0 1 14 0c0 4-3 6-7 6s-7-2-7-6z" fill="${N}"/><path d="M32 36l3.5 6h-7z" fill="${N}"/>`
        +ln('M26 46v6M32 46v6M38 46v6',N,3)+shine(22,14,6,3,-25);},
    bolt:()=>lip('M37 3L11 36h17l-6 25 31-36H35z',GOLD)+`<path d="M33 9L18 30h6" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    flag:o=>{const c=o.c||RED,d='M18 9c9-5 15 4 24 0s10-3 14-1v24c-4-2-6-2-14 1s-15-5-24 0z';
      return `<rect x="11" y="5" width="6" height="55" rx="3" ${fl(MUT)}/><circle cx="14" cy="6" r="4.5" ${fl(GOLD)}/>`+lip(d,c)+`<path d="${d}" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="1.5"/>`;},
    bomb:()=>ln('M44 15c2-6 7-8 11-6',v('wood-3','#8A5A2B'),3.5)
      +`<path d="M34 17l7-7 9 9-7 7z" fill="${N}"/>`+lip(circ(27,38,21),'#3D5F86')
      +`<circle cx="27" cy="38" r="21" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.5"/>`+shine(19,29,6,3.5,-35)
      +`<path d="${burst(56,9,8,3.5,6)}" ${fl(GOLD)}/><circle cx="56" cy="9" r="2.5" fill="${CREAM}"/>`,
    eye:()=>{const d='M4 32C12 18 21 12 32 12s20 6 28 20c-8 14-17 20-28 20S12 46 4 32z';
      return `<path d="${d}" fill="${PAPER_D}" transform="translate(0 3)"/><path d="${d}" fill="${PAPER}" stroke="${N}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="32" r="13" ${fl(BLUE)}/><circle cx="32" cy="32" r="6.5" fill="${N}"/><circle cx="36" cy="27.5" r="3" fill="#fff"/>`;},
    timer:()=>`<rect x="26" y="3" width="12" height="6" rx="2" ${fl(BLUE)}/><rect x="29.5" y="7" width="5" height="7" ${fl(BLUE)}/><path d="M46 13l5 5" style="stroke:${BLUE}" stroke-width="5" stroke-linecap="round"/>`
      +lip(circ(32,36,24),BLUE)+`<circle cx="32" cy="36" r="18" fill="#fff"/><path d="M32 36V18a18 18 0 0 1 18 18z" ${fl(RED)} opacity=".85"/>`
      +ln('M32 36V22',N,4)+`<circle cx="32" cy="36" r="3.5" fill="${N}"/>`,
    gear:()=>{let d='';for(let i=0;i<8;i++){const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a),f=(r,w)=>`${(32+r*c-w*s).toFixed(1)} ${(30+r*s+w*c).toFixed(1)}`;d+=`M${f(16,6.5)}L${f(27,5)}L${f(27,-5)}L${f(16,-6.5)}z`;}
      return lip(d+circ(32,30,20),MUT)+`<circle cx="32" cy="30" r="8.5" fill="#fff"/>`+shine(25,17,5,2.5,-25);},
    sound:o=>lip('M6 24h11l14-12v38L17 38H6z',BLUE)+(o.off?ln('M41 23l15 16M56 23L41 39',BAD,6):ln('M40 23q6 8 0 16M48 16q11 15 0 30',BLUE,5)),
    bot:()=>ln('M32 14V7',MUT,4)+`<circle cx="32" cy="6" r="4.5" ${fl(RED)}/>`+lip('M4 28h8v14H4zM52 28h8v14h-8z',MUT,2)+lip('M20 13h24a10 10 0 0 1 10 10v22a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10V23a10 10 0 0 1 10-10z',BLUE)
      +`<rect x="16" y="21" width="32" height="17" rx="8" fill="#fff"/><circle cx="25" cy="29.5" r="4" fill="${N}"/><circle cx="39" cy="29.5" r="4" fill="${N}"/>`+ln('M25 46h14','#fff',4),
    near:()=>ln('M14 40a25 25 0 0 1 36 0M5 29a38 38 0 0 1 54 0M23 50a12 12 0 0 1 18 0',BLUE,6)+`<circle cx="32" cy="56" r="4.5" ${fl(BLUE)}/>`,
    lock:o=>ln(o.open?'M20 28V18a12 12 0 0 1 23-5':'M20 28V19a12 12 0 0 1 24 0v9',MUT,6)+lip('M16 26h32a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V32a6 6 0 0 1 6-6z',GOLD)+`<circle cx="32" cy="39" r="4.5" fill="${N}"/>`+ln('M32 40v8',N,4),
    person:()=>`<path d="M10 58a22 20 0 0 1 44 0z" ${fl(BLUE)}/>`+lip(circ(32,20,14),SKIN,2)+shine(27,12,5,2.5,-20),
    people:()=>`<path d="M27 54a17 17 0 0 1 34 0z" ${fl(GOLD)}/>`+lip(circ(44,22,10.5),SKIN,2)+`<path d="M3 58a20 19 0 0 1 40 0z" ${fl(BLUE)}/>`+lip(circ(23,24,12.5),SKIN,2),
    chat:()=>lip('M15 9h34a10 10 0 0 1 10 10v16a10 10 0 0 1-10 10H31L18 56V45h-3A10 10 0 0 1 5 35V19A10 10 0 0 1 15 9z',BLUE)+`<circle cx="20" cy="27" r="4" fill="#fff"/><circle cx="32" cy="27" r="4" fill="#fff"/><circle cx="44" cy="27" r="4" fill="#fff"/>`,
    search:()=>ln('M41 41l15 15',v('wood-3','#8A5A2B'),9)+`<circle cx="27" cy="27" r="19" fill="#DFF2FC" style="stroke:${BLUE}" stroke-width="7"/>`+ln('M17 25a11 11 0 0 1 9-9','#fff',4.5),
    ask:()=>lip(circ(32,30,26),BLUE)+ln('M23 23a9 9 0 1 1 13 8c-3 1.5-4 3-4 6','#fff',6.5)+`<circle cx="32" cy="46.5" r="4" fill="#fff"/>`,
    warn:()=>lip('M27 9a6 6 0 0 1 10 0l22 38a6 6 0 0 1-5 9H10a6 6 0 0 1-5-9z',GOLD)+ln('M32 22v14',N,6.5)+`<circle cx="32" cy="46.5" r="4" fill="${N}"/>`,
    nope:()=>`<circle cx="32" cy="32" r="23" fill="#fff" style="stroke:${BAD}" stroke-width="8"/>`+ln('M17 17l30 30',BAD,8),
    thumb:o=>`<g${o.down?' transform="rotate(180 32 32)"':''}>`+lip('M22 29l9-20a6 6 0 0 1 9 7l-2 9h13a6 6 0 0 1 6 7l-3 17a7 7 0 0 1-7 6H22z',SKIN)+lip('M7 28h11v27H7z',BLUE)+'</g>',
    deal:()=>lip('M4 22l12-5 14 5 6 4 10 14a4 4 0 0 1-6 6l-5 5a5 5 0 0 1-7 0L14 40l-10-1z',SKIN)+lip('M60 22l-12-6-14 3-10 11a4.5 4.5 0 0 0 6 6l8-5 14 11 8-3z','#C98A4B')+`<path d="M2 18h7v24H2zM55 18h7v24h-7z" ${fl(BLUE)}/>`,
    nolook:()=>{const d='M4 32C12 18 21 12 32 12s20 6 28 20c-8 14-17 20-28 20S12 46 4 32z';
      return `<path d="${d}" fill="#fff" stroke="${N}" stroke-width="4" stroke-linejoin="round"/><circle cx="32" cy="32" r="11" ${fl(BLUE)}/><circle cx="32" cy="32" r="5" fill="${N}"/>`+ln('M12 54L52 10','#fff',12)+ln('M12 54L52 10',BAD,7);},
    hush:()=>lip(circ(32,30,26),SKIN)+`<circle cx="22" cy="24" r="4" fill="${N}"/><circle cx="42" cy="24" r="4" fill="${N}"/>`+ln('M24 40h16',N,4)+ln('M32 34v24',GD,8),
    grimace:()=>lip(circ(32,30,26),SKIN)+`<circle cx="22" cy="23" r="4" fill="${N}"/><circle cx="42" cy="23" r="4" fill="${N}"/><rect x="17" y="34" width="30" height="13" rx="6" fill="#fff" stroke="${N}" stroke-width="3"/>`+ln('M27 35v11M37 35v11M18 40.5h28',N,2),
    lie:()=>lip(circ(28,30,25),SKIN)+`<circle cx="19" cy="22" r="4" fill="${N}"/><circle cx="36" cy="22" r="4" fill="${N}"/>`+ln('M20 44q7 4 14 0',N,4)+lip('M29 28h27a5 5 0 0 1 0 10H29z',GD,2),
    ears:()=>lip('M14 26a18 18 0 0 1 36 0c0 11-10 13-11 22a10 10 0 0 1-19 3',SKIN)+ln('M22 27a10 10 0 0 1 20 0c0 7-9 7-9 13',GD,5),
    steps:()=>lip('M20 8c7 0 10 7 9 15l-3 11H14l-3-11C10 15 13 8 20 8zM14 38h12v3a6 6 0 0 1-12 0z',BLUE,2)+lip('M44 20c7 0 10 7 9 15l-3 10H38l-3-10c-1-8 2-15 9-15zM38 49h12v3a6 6 0 0 1-12 0z',RED,2),
    shield:()=>lip('M32 4l24 8v18c0 15-10 24-24 29C18 54 8 45 8 30V12z',BLUE)+`<path d="M32 11v40c-10-4-17-11-17-21V17z" fill="#fff" opacity=".3"/>`,
    house:()=>lip('M13 29h38v24a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z',CREAM)+lip('M32 5l28 24a3 3 0 0 1-2 5H6a3 3 0 0 1-2-5z',RED)+`<path d="M27 42h10v15H27z" ${fl(v('wood-3','#8A5A2B'))}/>`,
    skip:()=>tile(BLUE)+`<path d="M17 19l15 12-15 12zM31 19l15 12-15 12z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`+ln('M49 19v24','#fff',4.5),
    water:()=>lip('M32 4c8 12 19 21 19 34a19 19 0 0 1-38 0C13 25 24 16 32 4z',BLUE)+ln('M22 38a10 10 0 0 0 8 10','#fff',4.5),
    punch:()=>lip('M14 20a6 6 0 0 1 11-3 6 6 0 0 1 10-1 6 6 0 0 1 10 1 6 6 0 0 1 9 5v16c0 11-8 19-20 19S14 50 14 40z',SKIN)+ln('M25 18v12M35 17v13M45 19v11M14 36h22',GD,3),
    write:()=>`<g transform="rotate(45 32 32)">`+lip('M25 2h14v10H25z',RED,0)+`<path d="M25 12h14v32H25z" ${fl(GOLD)}/><path d="M32 12h7v32h-7z" fill="#000" opacity=".12"/><path d="M25 44h14l-7 16z" fill="${CREAM}"/><path d="M29.5 54h5L32 60z" fill="${N}"/></g>`,
    ticket:()=>lip('M6 16h52v10a6 6 0 0 0 0 12v10H6V38a6 6 0 0 0 0-12z',GOLD)+ln('M42 20v24','#fff',3)+`<path d="${star(25,32,9,4)}" fill="#fff"/>`,
    keys:()=>lip('M8 18h48a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V22a4 4 0 0 1 4-4z',PAPER_D)+[13,23,33,43].map(x=>`<rect x="${x}" y="24" width="8" height="7" rx="2" fill="${N}"/>`).join('')+[13,43].map(x=>`<rect x="${x}" y="34" width="8" height="7" rx="2" fill="${N}"/>`).join('')+`<rect x="23" y="34" width="18" height="7" rx="2" fill="${N}"/>`,
    box:()=>lip('M8 22h48v30a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z','#C98A4B')+`<path d="M12 8h40l6 14H6z" ${fl(v('wood-3','#8A5A2B'))}/><path d="M27 8h10v26H27z" fill="${CREAM}"/>`,
    moon:()=>lip('M41 6a26 26 0 1 0 17 37A23 23 0 0 1 41 6z',GOLD)+`<path d="${star(51,17,6,2.5)}" ${fl(GOLD)}/>`,
    spy:()=>`<path d="M10 60a22 18 0 0 1 44 0z" fill="${N}"/>`+lip(circ(32,33,14),SKIN,2)+`<path d="M19 21l4-14q9 4 18 0l4 14z" fill="#3D5F86"/><path d="M8 21h48v6H8z" fill="${N}"/><path d="M20 31h10v6H20zM34 31h10v6H34z" fill="${N}"/>`,
    scroll:()=>lip('M14 10h36v42H14z',CREAM)+lip('M10 6h44a4 4 0 0 1 0 9H10a4 4 0 0 1 0-9zM10 48h44a4 4 0 0 1 0 9H10a4 4 0 0 1 0-9z',GD,2)+ln('M21 24h22M21 32h22M21 40h13',MUT,3),
    happy:()=>lip(circ(32,30,26),SKIN)+ln('M17 25q5-6 10 0M37 25q5-6 10 0',N,4)+`<path d="M18 35h28a14 13 0 0 1-28 0z" fill="${N}"/>`,
    music:()=>lip('M22 12l30-7v36a9 8 0 1 1-6-7.5V17l-18 4v27a9 8 0 1 1-6-7.5z',BLUE),
    sun:()=>`<path d="${burst(32,32,30,20,10)}" ${fl(GOLD)}/>`+lip(circ(32,31,16),SKIN,2)+shine(27,23,5,2.5,-25),
    snow:()=>ln('M32 5v54M9 18.5l46 27M55 18.5l-46 27M24 10l8 7 8-7M24 54l8-7 8 7',BLUE,5),
    key:()=>ln('M30 34l24 22M46 49l6-6M39 42l5-5',GD,6)+`<circle cx="21" cy="23" r="13" fill="none" style="stroke:${GOLD}" stroke-width="9"/>`,
    gift:()=>lip('M10 28h44v26a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z',RED)+lip('M6 18h52v12H6z',RED,2)+`<path d="M27 18h10v40H27z" ${fl(GOLD)}/>`+ln('M32 17c-6-14-20-10-14-2 3 3 9 2 14 2 5 0 11 1 14-2 6-8-8-12-14 2z',GD,5),
    idea:()=>lip('M32 4a19 19 0 0 1 11 34c-3 3-3 5-3 8H24c0-3 0-5-3-8A19 19 0 0 1 32 4z',GOLD,2)+`<path d="M24 49h16v5a5 5 0 0 1-5 5h-6a5 5 0 0 1-5-5z" ${fl(MUT)}/>`+shine(24,15,5,3,-40),
    clap:()=>lip('M15 35l-3-14a5 5 0 0 1 9-2l3 6 8-16a5 5 0 0 1 9 4l10 2a5 5 0 0 1 3 8l1 14c0 12-9 21-21 21S16 48 15 35z',SKIN)+ln('M6 10l5 4M4 24h5M54 6l-4 5',GOLD,4),
    dice:()=>`<rect x="7" y="9" width="50" height="50" rx="13" fill="${PAPER_D}"/><rect x="7" y="6" width="50" height="50" rx="13" fill="${PAPER}"/><rect x="7" y="6" width="50" height="50" rx="13" fill="none" stroke="${PAPER_D}" stroke-width="1.5"/>`
      +`<circle cx="20" cy="19" r="5" fill="${N}"/><circle cx="44" cy="19" r="5" fill="${N}"/><circle cx="32" cy="31" r="5" ${fl(RED)}/><circle cx="20" cy="43" r="5" fill="${N}"/><circle cx="44" cy="43" r="5" fill="${N}"/>`,
  };
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const svg=(name,body,size,o)=>{const sz=size==null?'1.15em':typeof size==='number'?size+'px':String(size);
    const a=o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"';
    return `<svg class="ic ic-${name}" viewBox="0 0 64 64" width="${sz}" height="${sz}" ${a} focusable="false"${size==null?' style="width:1.15em;height:1.15em;vertical-align:-.2em"':''}>${body}</svg>`;};
  const api={};
  for(const k of Object.keys(D))api[k]=(size,o)=>svg(k,D[k](o||{}),size,o||{});
  api.names=Object.keys(D);
  // emoji of the inventory -> [icon, options]
  const S=(k)=>['suit',{k}],ST=c=>['stone',{c}],AR=d=>['arrow',{d}];
  api.EMOJI={'✓':['check'],'✔':['check'],'✅':['check'],'✗':['cross'],'❌':['cross'],'✕':['cross',{mono:1}],'🔥':['fire'],
    '♠':S('s'),'♥':S('h'),'♦':S('d'),'♣':S('c'),'🎯':['target'],'⚫':ST(N),'⚪':ST('#F4F8FC'),'🔴':ST('#EC6158'),'🔵':ST('#4AB1E8'),'🟤':ST('#8A5A2B'),
    '⬅':AR('l'),'➡':AR('r'),'⬆':AR('u'),'⬇':AR('d'),'◀':AR('l'),'▶':AR('r'),'↔':AR('lr'),'↕':AR('ud'),'👑':['crown'],'🪙':['coin'],'💰':['coin'],
    '💥':['boom'],'🎉':['party'],'🏆':['trophy'],'🏅':['trophy'],'✋':['hand'],'🖐':['hand'],'🤚':['hand'],'❤':['heart'],'💔':['heart',{broken:1}],
    '⭐':['star'],'★':['star'],'🌟':['star'],'🔄':['again'],'🔁':['again'],'🃏':['cards'],'🎴':['cards'],'💀':['skull'],'⚡':['bolt'],'🚩':['flag'],
    '🏳':['flag',{c:'#F4F8FC'}],'💣':['bomb'],'👀':['eye'],'👁':['eye'],'⏱':['timer'],'⏳':['timer'],'⌛':['timer'],'⏰':['timer'],'🎲':['dice'],
    '⚙':['gear'],'🔊':['sound'],'🔇':['sound',{off:1}],'🤖':['bot'],'📶':['near'],'📡':['near'],'🔒':['lock'],'🔓':['lock',{open:1}],'👤':['person'],'👥':['people'],
    '💬':['chat'],'🔍':['search'],'🔎':['search'],'❓':['ask'],'🤔':['ask'],'⚠':['warn'],'🚨':['warn'],'🚫':['nope'],'⛔':['nope'],'👍':['thumb'],'👌':['thumb'],'👎':['thumb',{down:1}],
    '🤝':['deal'],'🙈':['nolook'],'🤫':['hush'],'🤐':['hush'],'😬':['grimace'],'😅':['grimace'],'😵':['skull'],'🤥':['lie'],'👂':['ears'],'👣':['steps'],'🏃':['steps'],'🚶':['steps'],
    '🛡':['shield'],'🏠':['house'],'⏭':['skip'],'🌊':['water'],'💦':['water'],'💧':['water'],'👊':['punch'],'✊':['punch'],'✍':['write'],'✏':['write'],'🎫':['ticket'],'🏷':['ticket'],
    '📦':['box'],'⌨':['keys'],'🌙':['moon'],'😴':['moon'],'🕵':['spy'],'📜':['scroll'],'💚':['heart',{c:'#3FAE5C'}],'💓':['heart'],'✨':['star'],'🔀':['again'],'💸':['coin'],'🏁':['flag',{c:N}],
    '🟥':ST('#EC6158'),'🟦':ST('#4AB1E8'),'⬛':ST(N),'🟢':ST('#3FAE5C'),'🟡':ST('#F0B429'),'🎵':['music'],'🎶':['music'],'☀':['sun'],'❄':['snow'],'🔑':['key'],'🎁':['gift'],'💡':['idea'],'👏':['clap'],'😂':['happy'],'😄':['happy']};
  api.fromEmoji=(e,size,o)=>{const m=api.EMOJI[String(e).replace(/[︎️]/g,'')];return m?api[m[0]](size,Object.assign({},m[1],o)):'';};
  // The one place that turns emoji into icons, for every screen and game: core.js runs it on the HTML of each render before
  // it goes on the page, and on toasts and banners. Words keep their emoji in the code, the player sees the drawing. A picture the set
  // does not have (the picture banks: memory, charades...) stays as it is. Suits stay text: they are part of the card face.
  const MONO={'✓':1,'✔':1,'✗':1,'✕':1,'★':1},ONE='(?:\\p{Extended_Pictographic}|[✓✗✕★])(?:\\uFE0F|\\u200D\\p{Extended_Pictographic}\\uFE0F?)*',RX=new RegExp(ONE,'gu'),HAS=new RegExp('\\p{Extended_Pictographic}|[✓✗✕★]','u'),SUITS=/^[♠♥♦♣]/;
  // a ready picture first (pics.js), then our own drawing: marks, arrows, stones and buttons stay drawn, so they follow the colours
  const file=e=>{const n=PICS.get(e.replace(/\uFE0F/g,''));return n?`img/pic/${n}.webp`:'';};
  const pic=(e,size)=>SUITS.test(e)?'':file(e)?`<img class="ic" src="${file(e)}" alt="" draggable="false" style="width:1.25em;height:1.25em;vertical-align:-.25em">`:api.fromEmoji(e,size,MONO[e[0]]?{mono:1}:null);
  api.has=s=>HAS.test(s);
  const NS='http://www.w3.org/2000/svg';
  api.draw=root=>{const w=document.createTreeWalker(root,4),L=[];while(w.nextNode())if(HAS.test(w.currentNode.data))L.push(w.currentNode);
    for(const n of L){const p=n.parentNode,s=n.data;if(!p||/^(textarea|option|title|style|script)$/i.test(p.nodeName))continue;
      if(p.namespaceURI===NS){ // a label inside a drawing: only an emoji alone, with its place and size written on it
        const e=s.trim(),fs=parseFloat(p.getAttribute('font-size')),x=parseFloat(p.getAttribute('x')),y=parseFloat(p.getAttribute('y')),m=e.match(RX);
        if(p.nodeName!=='text'||!m||m[0]!==e||!(fs>0)||isNaN(x)||isNaN(y))continue;
        const z=fs*1.1,k=p.getAttribute('dominant-baseline')?.5:.86,h=file(e)?`<image href="${file(e)}"/>`:pic(e,z);if(!h)continue;const a=p.getAttribute('text-anchor')==='middle'?z/2:0,g=document.createElementNS(NS,'g');
        for(const t of p.attributes)if(!/^(x|y|font-.*|text-anchor|dominant-baseline|fill|stroke.*)$/.test(t.name))g.setAttribute(t.name,t.value);
        g.innerHTML=h;const v=g.firstChild;v.setAttribute('x',x-a);v.setAttribute('y',y-z*k);v.setAttribute('width',z);v.setAttribute('height',z);v.removeAttribute('style');p.replaceWith(g);continue;}
      let hit=false;const h=s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(RX,e=>{const i=pic(e);if(i)hit=true;return i||e;});
      // <e-t> keeps the words and their icon one piece where the parent lays its children out in a row
      if(hit){const t=document.createElement('e-t');t.innerHTML=h;p.replaceChild(t,n);}}};
  return Object.freeze(api);
})();
