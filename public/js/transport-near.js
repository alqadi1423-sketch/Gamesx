'use strict';
/* Rooms between phones close to each other, inside the Android app only (no internet).
   Two native sides answer the same calls: BtRoom (plain Bluetooth, no Wi-Fi and no Google services; the one used)
   and Nearby (Google Nearby Connections, may switch Wi-Fi on; kept as a way back: localStorage.nearvia='gms').
   One phone is the hub of the room and relays messages, like the Cloudflare room does online.
   It offers the same calls the engine uses: join -> presence / onPeers / leave. */
window.NEARROOM={
  native:()=>!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()),
  via:null,_p:null,   // 'bt' or 'gms', and its native plugin, chosen once
  // plain pages have no bundler, so the native plugin is registered here by name
  P(){if(this._p)return this._p;const C=window.Capacitor;if(!C)return null;
    let gms=false;try{gms=localStorage.getItem('nearvia')==='gms';}catch(e){}
    const has=n=>C.isPluginAvailable?C.isPluginAvailable(n):!!(C.Plugins&&C.Plugins[n]);
    const n=!gms&&has('BtRoom')?'BtRoom':'Nearby';this.via=n==='BtRoom'?'bt':'gms';
    this._p=(C.Plugins&&C.Plugins[n])||(C.registerPlugin?C.registerPlugin(n):null);return this._p;},
  available(){if(!this.native())return false;const C=window.Capacitor;return C.isPluginAvailable?C.isPluginAvailable('BtRoom')||C.isPluginAvailable('Nearby'):!!this.P();},
  // the hub on plain Bluetooth: Android lets other phones find it for a while only; hidden says it no longer can
  hosting:false,hidden:false,onVis:null,
  async show(){try{const r=await this.P().show();this.hidden=!(r&&r.visible);this.note('show '+!this.hidden);}catch(e){this.note('show error '+this.errText(e));}try{this.onVis&&this.onVis();}catch(e){}},
  found:{},          // endpoint id -> {code, host}
  // a short log for us (not shown to players): what the radio did, kept in memory only
  log:[],onLog:null,logOn:false,
  // the log shows on the nearby screen only after localStorage.neardebug='1' (for us, on a test phone)
  debug:(()=>{try{return localStorage.getItem('neardebug')==='1';}catch(e){return false;}})(),
  note(t){const d=new Date(),z=n=>String(n).padStart(2,'0');this.log.push(z(d.getHours())+':'+z(d.getMinutes())+':'+z(d.getSeconds())+' '+t);if(this.log.length>60)this.log.shift();this.onLog&&this.onLog();},
  // listens once for every native event, only to write the log above
  async watch(){if(this.logOn)return;this.logOn=true;const P=this.P();
    const ev={found:e=>'found '+e.id+' "'+e.name+'"',lost:e=>'lost '+e.id,initiated:e=>'initiated '+e.id+' "'+e.name+'"',connected:e=>'connected '+e.id,failed:e=>'failed '+e.id+' '+(e.msg||e.code),disconnected:e=>'disconnected '+e.id,visible:e=>'visible '+!!e.on};
    for(const k in ev){try{await P.addListener(k,e=>this.note(ev[k](e||{})));}catch(x){this.note('listen '+k+' error '+this.errText(x));}}},
  scanning:false,onList:null,joinHook:null,
  // native listeners: the room list's (scan) and the open room's (room), so a failed try leaves the list working
  subs:{scan:[],room:[]},
  parse(name){const m=/^A1\|([A-Z0-9]{4,6})\|(.*)$/.exec(name||'');return m?{code:m[1],host:m[2]}:null;},
  // the native side answers "8034 MISSING_PERMISSION_…" style text, which core.js nearErr turns into a short Arabic hint
  errText(e){return String((e&&(e.message||e.errorMessage))||e||'');},
  async status(){try{const r=await this.P().status();this.note(this.via+' sdk '+r.sdk+' gms '+r.gms+' loc '+r.loc+' bt '+r.bt+' perm '+r.perm);return r;}catch(e){this.note('status error '+this.errText(e));return {fail:this.errText(e)};}},
  settings(which){try{this.P().settings({which}).catch(()=>{});}catch(e){}},
  async perms(){try{const r=await this.P().ensure();this.note('permission '+(r&&r.granted));return !!(r&&r.granted);}catch(e){this.lastErr=this.errText(e);this.note('permission error '+this.lastErr);return false;}},
  async on(ev,fn,set){const h=await this.P().addListener(ev,fn);this.subs[set||'room'].push(h);return h;},
  async off(set){const s=this.subs[set];this.subs[set]=[];for(const h of s){try{await h.remove();}catch(e){}}},
  list(){return Object.entries(this.found).map(([id,v])=>({id,...v}));},
  changed(){const l=this.list();try{this.onList&&this.onList(l);}catch(e){console.error(e);}try{this.joinHook&&this.joinHook(l);}catch(e){console.error(e);}},
  // answers {ok} or {ok:false, why:'perm'|'err', msg}
  async scan(onList){this.onList=onList;this.lastErr='';if(this.scanning){onList(this.list());return {ok:true};}
    if(!await this.perms())return {ok:false,why:this.lastErr?'err':'perm',msg:this.lastErr};
    this.found={};this.scanning=true;await this.off('scan');
    await this.on('found',e=>{const v=this.parse(e.name);if(v){this.found[e.id]=v;this.changed();}},'scan');
    await this.on('lost',e=>{if(this.found[e.id]){delete this.found[e.id];this.changed();}},'scan');
    await this.watch();
    try{await this.P().discover();}catch(e){this.scanning=false;await this.off('scan');this.note('discover error '+this.errText(e));return {ok:false,why:'err',msg:this.errText(e)};}
    this.note('discovering');return {ok:true};},
  // look again from a clean list (after a try that did not get in, or after a cut): Nearby reports every room again
  async rescan(){if(!this.scanning)return;this.found={};this.changed();try{await this.P().discover();this.note('discovering again');}catch(e){this.note('discover error '+this.errText(e));}},
  async stopAll(){this.scanning=false;this.onList=null;this.joinHook=null;this.found={};this.hosting=false;this.hidden=false;this.parts={};await this.off('room');await this.off('scan');try{await this.P().stop();}catch(e){}},

  /* ---- messages: JSON text, cut into pieces when bigger than one native message ----
     a piece is "\u0001<id>|<i>|<n>|<text>" (no JSON escaping, so the size is known); pieces of one message go out in order */
  LIM:30000,      // bytes in one native message (old Play services took at most 32 KB)
  /* What comes in is not trusted: any phone nearby can open a link to a room and send what it likes. So:
     - a native message over LIM bytes is not one of ours and is dropped: a whole message goes out only when it is at most
       LIM, and a piece is at most LIM-40 bytes of text plus its envelope (under 40);
     - a message has at most PMAX pieces. The online room takes 32 768 characters (worker MAX_MSG), at most 3 bytes each as
       UTF-8: 98 304 bytes, which is 4 pieces. Nothing a game sends online is refused here, and nothing bigger gets in;
     - a phone has one unfinished message at a time (its pieces come in order, so a new one means the old one never ended);
     - the room's phone passes on at most RATE_MAX native messages of one phone in RATE_MS and drops the rest of that
       window. That is three times the most a phone sends: net.js lets it send 100 in 10 s (RATE_N), which the fastest test
       play reaches with 2 phones (99); with 8 phones in the busiest games one phone sent 31 to 37
       (tools/test/online/near.js prints it, and fails when play comes within half of the limit). */
  PMAX:4,RATE_MAX:300,RATE_MS:10000,
  seq:0,parts:{},
  // is this text more than LIM bytes as UTF-8, the way the native side sends it?
  over(s){const L=this.LIM;let b=0;for(let i=0;i<s.length&&b<=L;i++){const c=s.charCodeAt(i);b+=c<128?1:c<2048?2:c>=0xD800&&c<0xDC00?(i++,4):3;}return b>L;},
  pieces(s){const L=this.LIM;if(!this.over(s))return [s];
    const out=[],max=L-40;let st=0,n=0;
    for(let i=0;i<s.length;){const c=s.charCodeAt(i);const w=c<128?1:c<2048?2:c>=0xD800&&c<0xDC00&&i+1<s.length?4:3,u=w===4?2:1;
      if(n+w>max){out.push(s.slice(st,i));st=i;n=0;}n+=w;i+=u;}
    out.push(s.slice(st));const id=(Date.now()%1e8).toString(36)+'-'+(++this.seq);return out.map((x,i)=>'\u0001'+id+'|'+i+'|'+out.length+'|'+x);},
  out(ids,o){if(!ids.length)return Promise.resolve();const N=this.P();
    return Promise.all(this.pieces(JSON.stringify(o)).map(d=>N.send({ids,data:d}).catch(e=>{this.note('send error '+this.errText(e));})));},
  // a whole message from a phone, or null while its pieces are still coming (or when it is not a message of ours, see LIM)
  inp(e){const d=e&&e.data;if(typeof d!=='string'||this.over(d))return null;
    if(d.charCodeAt(0)!==1){try{return JSON.parse(d);}catch(x){return null;}}
    const m=/^\u0001([^|]{1,30})\|(\d{1,4})\|(\d{1,4})\|/.exec(d);if(!m)return null;
    const i=+m[2],n=+m[3],now=Date.now();if(!(n>1&&i<n&&n<=this.PMAX))return null;
    for(const x in this.parts)if(now-this.parts[x].at>30000)delete this.parts[x];
    // parts: phone -> its one unfinished message (k its id); a piece of another message starts over
    let p=this.parts[e.id];if(!p||p.k!==m[1]||p.n!==n)p=this.parts[e.id]={k:m[1],at:now,n,got:0,s:[]};
    if(p.s[i]==null){p.s[i]=d.slice(m[0].length);p.got++;}
    if(p.got<p.n)return null;delete this.parts[e.id];try{return JSON.parse(p.s.join(''));}catch(x){return null;}},

  // the engine asks for a room object; mode 'host' advertises a new room, mode 'join' connects to a found one
  room(mode,arg){const self=this;return {join:()=>mode==='host'?self.host(arg.code,arg.name):self.client(arg.id,arg.code,arg.name)};},
  base(){let mine={},peers={},hs=[],err=null;const me={id:null};
    const emit=()=>{const arr=[{peer:me.id||'me',sameTab:true,isMe:true,kind:'viewer',presence:mine}];for(const k in peers)arr.push({peer:k,sameTab:false,isMe:false,kind:'viewer',presence:peers[k]});hs.forEach(h=>{try{h({peers:arr});}catch(e){console.error(e);}});};
    const setMine=patch=>{mine={...mine};for(const k in patch){if(patch[k]===null)delete mine[k];else mine[k]=patch[k];}mine=JSON.parse(JSON.stringify(mine));};
    return {me,peers:()=>peers,setPeers:p=>{peers=p;},mine:()=>mine,setMine,emit,onPeers:(h,e)=>{hs.push(h);if(e)err=e;setTimeout(emit,0);return()=>{hs=hs.filter(x=>x!==h);if(err===e)err=null;};},fail:st=>{try{err&&err(st||'lost');}catch(x){}},close:()=>{hs=[];err=null;}};},

  async host(code,name){this.lastErr='';
    if(!await this.perms())throw new Error(this.lastErr||'perm');
    const list=this.onList;await this.stopAll();
    const b=this.base();b.me.id='H';const conns=new Set();const N=this.P();
    const send=(ids,o)=>this.out(ids,o);
    const others=id=>[...conns].filter(x=>x!==id);
    // more than RATE_MAX native messages from one phone in RATE_MS: the rest of that window is not read or passed on
    // (rate: phone -> the start of its window and its count; said once in the log)
    const rate={};
    const flood=id=>{const now=Date.now();let r=rate[id];if(!r||now-r.t>=this.RATE_MS)r=rate[id]={t:now,n:0};
      if(++r.n<=this.RATE_MAX)return false;if(r.n===this.RATE_MAX+1)this.note('too many messages from '+id);return true;};
    await this.on('connected',e=>{const id=e.id;conns.add(id);const ps=b.peers();ps[id]=ps[id]||{};
      for(const k in rate)if(Date.now()-rate[k].t>=this.RATE_MS)delete rate[k];
      send([id],{t:'hello',peer:id,peers:['H',...others(id)]});send([id],{t:'p',peer:'H',p:b.mine()});
      for(const k of others(id))send([id],{t:'p',peer:k,p:ps[k]||{}});
      send(others(id),{t:'join',peer:id});b.emit();});
    await this.on('message',e=>{if(!conns.has(e.id)||flood(e.id))return;const m=this.inp(e);if(!m||m.t!=='p')return;const p=m.p&&typeof m.p==='object'?m.p:{};b.peers()[e.id]=p;send(others(e.id),{t:'p',peer:e.id,p});b.emit();});
    await this.on('disconnected',e=>{if(!conns.has(e.id))return;conns.delete(e.id);delete b.peers()[e.id];delete this.parts[e.id];send([...conns],{t:'leave',peer:e.id});b.emit();});
    await this.on('visible',e=>{if(!this.hosting)return;this.hidden=!(e&&e.on);try{this.onVis&&this.onVis();}catch(x){}});
    await this.watch();
    let r;try{r=await N.advertise({name:'A1|'+code+'|'+(name||'').slice(0,14)});}
    catch(e){this.note('advertise error '+this.errText(e));await this.stopAll();if(list)this.scan(list);throw new Error(this.errText(e));}
    this.hosting=true;this.hidden=!!(r&&r.visible===false);
    this.note('advertising '+code);
    return {name:code,near:true,
      presence:async patch=>{b.setMine(patch);send([...conns],{t:'p',peer:'H',p:b.mine()});b.emit();},
      onPeers:b.onPeers,max:30000,   // one presence stays about one native message; bigger ones still go, in pieces
      // tell the other phones the room is closed before the radio goes off
      leave:async()=>{b.close();if(conns.size)await Promise.race([send([...conns],{t:'bye'}),new Promise(r=>setTimeout(r,500))]);await NEARROOM.stopAll();}};
  },

  async client(id,code,name){this.lastErr='';
    if(!await this.perms())throw new Error(this.lastErr||'perm');
    await this.off('room');this.joinHook=null;
    const b=this.base(),N=this.P(),nm=(name||'').slice(0,14)||'player';
    let host=null,opened=false,closed=false,retry=null,lostAt=0,tryAt=0,live=false,why='',wait=null,lookAt=0,tries=0,before={};
    const send=o=>{if(host&&live)this.out([host],o);};
    const api={name:code,near:true,max:30000,
      presence:async patch=>{b.setMine(patch);send({t:'p',p:b.mine()});b.emit();},
      onPeers:b.onPeers,
      leave:async()=>{closed=true;clearInterval(retry);clearTimeout(wait);b.close();await NEARROOM.stopAll();}};
    // the room's endpoint id as last seen (it changes when the room's phone was lost and found again)
    const where=()=>{const f=this.list().find(x=>x.code===code);return f?f.id:null;};
    // looking and connecting share the radio: stop looking first (as Google's samples do), it starts again when needed
    const join=eid=>{if(closed||!eid)return;host=eid;live=false;tryAt=Date.now();this.note('connect '+eid);
      N.stopDiscovery().catch(()=>{}).then(()=>{if(closed||host!==eid)return;
        N.connect({id:eid,name:nm}).catch(e=>{why=this.errText(e);this.note('connect error '+why);if(host===eid)host=null;soon();});});};
    // before the room opened: a try that did not get through is tried again a moment later, while time is left;
    // every second time the room is looked for again from scratch (a new 'found' brings it back)
    const soon=()=>{if(closed||opened)return;clearTimeout(wait);tries++;
      wait=setTimeout(()=>{if(closed||opened||host)return;if(tries%2===0)this.rescan();else join(where()||id);},1500);};
    this.joinHook=l=>{if(closed||host)return;const f=l.find(x=>x.code===code);if(f&&(opened?retry:true))join(f.id);};
    // after a cut, try again every 4 s, look again from scratch every 12 s, and give up after a minute
    const lookAgain=()=>{if(retry||closed)return;lostAt=Date.now();lookAt=0;retry=setInterval(()=>{if(closed||live){clearInterval(retry);retry=null;return;}
      if(Date.now()-lostAt>60000){clearInterval(retry);retry=null;this.note('room gone');closed=true;this.joinHook=null;b.fail('gone');return;}
      if(host&&Date.now()-tryAt>15000)host=null;if(host)return;
      // plain Bluetooth keeps the room's address, so the room is tried straight away, even before it is found again
      const f=where()||(this.via==='bt'?id:null);if(f)join(f);else if(Date.now()-lookAt>12000){lookAt=Date.now();this.rescan();}},4000);};
    // ends a try that never opened the room, leaving the list of rooms working
    const giveUp=async()=>{closed=true;clearTimeout(wait);this.joinHook=null;b.close();await this.off('room');
      if(host)try{await N.disconnect({id:host});}catch(e){}host=null;this.rescan();};
    return await new Promise(async(ok,no)=>{
      await this.on('message',e=>{if(closed||e.id!==host)return;const m=this.inp(e);if(!m)return;
        if(m.t==='hello'){this.note('hello, in the room');live=true;clearInterval(retry);retry=null;N.stopDiscovery().catch(()=>{});b.me.id=m.peer;// back after a cut: the phones still in the room keep what they last said until their fresh word comes (right after
          // this hello), so the engine never sees an empty room host for a moment and takes the room over
          const p={};(m.peers||[]).forEach(k=>{p[k]=before[k]||{};});before={};b.setPeers(p);send({t:'p',p:b.mine()});if(!opened){opened=true;clearTimeout(wait);ok(api);}else b.fail('back');b.emit();}
        else if(m.t==='bye'){closed=true;clearInterval(retry);this.joinHook=null;b.fail('bye');}
        else if(m.t==='join'){b.peers()[m.peer]=b.peers()[m.peer]||{};send({t:'p',p:b.mine()});b.emit();}
        else if(m.t==='p'){b.peers()[m.peer]=m.p&&typeof m.p==='object'?m.p:{};b.emit();}
        else if(m.t==='leave'){delete b.peers()[m.peer];b.emit();}});
      await this.on('disconnected',e=>{if(closed||e.id!==host)return;host=null;const was=live;live=false;
        if(!opened){soon();return;}
        before=b.peers();b.setPeers({});b.emit();if(was)b.fail('lost');this.rescan();lookAgain();});
      await this.on('failed',e=>{if(closed||e.id!==host)return;why=e.msg||String(e.code||'');host=null;if(!opened)soon();});
      await this.watch();
      join(id);
      // Bluetooth can take a while to pair the two phones: give it 25 s, with a few tries
      setTimeout(async()=>{if(opened||closed)return;this.note('no answer in 25s');await giveUp();no(new Error(/PERMISSION|LOCATION|BLUETOOTH|RADIO|SERVICE_MISSING|API_UNAVAILABLE/i.test(why)?why:'timeout'));},25000);
    });
  }
};
