// A phone in Chrome's «desktop site» mode lays the page out about 980px wide on a tall screen, so the whole app comes out
// tiny in the middle (the owner sent a picture of it). When the page is wide but standing (taller than wide), it is a phone in
// that mode, not a computer: zoom the app so its column fills the width again, and give the viewport units (--uvh, --uvw in
// style.css) the zoomed size. A real computer screen (wider than tall) is left as it is.
(function(){const de=document.documentElement,COL=400,KS=['uvh','udvh','usvh','ulvh'];
  if(!de||!de.style||typeof de.style.setProperty!=='function'||typeof addEventListener!=='function')return; // not a real page (the test loaders)
  const go=()=>{try{de.style.zoom='';const w=innerWidth,h=innerHeight;
    if(h>w*1.15&&w>600){const z=w/COL;de.style.zoom=z;for(const k of KS)de.style.setProperty('--'+k,(h/z/100)+'px');de.style.setProperty('--uvw',(w/z/100)+'px');de.classList.add('zfit');}
    else{for(const k of [...KS,'uvw'])de.style.removeProperty('--'+k);de.classList.remove('zfit');}}catch(e){}};
  go();addEventListener('resize',go);})();
