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
   to its icon, '' when there is none yet. Not wired into any game yet: this is the sample for the owner. */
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
    heart:o=>o.mono?`<path d="${HEART}" fill="currentColor"/>`+(o.broken?ln('M33 17l-6 12 9 6-6 13','#fff',4.5):''):lip(HEART,RED)+shine(19,22,5,3.5,-30)+(o.broken?ln('M33 17l-6 12 9 6-6 13','#fff',4.5):''),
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
    dice:()=>`<rect x="7" y="9" width="50" height="50" rx="13" fill="${PAPER_D}"/><rect x="7" y="6" width="50" height="50" rx="13" fill="${PAPER}"/><rect x="7" y="6" width="50" height="50" rx="13" fill="none" stroke="${PAPER_D}" stroke-width="1.5"/>`
      +`<circle cx="20" cy="19" r="5" fill="${N}"/><circle cx="44" cy="19" r="5" fill="${N}"/><circle cx="32" cy="31" r="5" ${fl(RED)}/><circle cx="20" cy="43" r="5" fill="${N}"/><circle cx="44" cy="43" r="5" fill="${N}"/>`,
  };
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const svg=(name,body,size,o)=>{const sz=size==null?'1.15em':typeof size==='number'?size+'px':String(size);
    const a=o.label?`role="img" aria-label="${esc(o.label)}"`:'aria-hidden="true"';
    return `<svg class="ic ic-${name}" viewBox="0 0 64 64" width="${sz}" height="${sz}" ${a} focusable="false"${size==null?' style="vertical-align:-.2em"':''}>${body}</svg>`;};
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
    '🏳':['flag',{c:'#F4F8FC'}],'💣':['bomb'],'👀':['eye'],'👁':['eye'],'⏱':['timer'],'⏳':['timer'],'⌛':['timer'],'⏰':['timer'],'🎲':['dice']};
  api.fromEmoji=(e,size,o)=>{const m=api.EMOJI[String(e).replace(/[︎️]/g,'')];return m?api[m[0]](size,Object.assign({},m[1],o)):'';};
  return Object.freeze(api);
})();
