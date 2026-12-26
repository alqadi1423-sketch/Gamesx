# Flat fills for the whole app (the street look: no soft shading). Rewrites, inside `background:` only:
#   T1  a linear gradient whose stops are all plain colours close to one another  -> the flat colour between them
#   T2  a soft white gloss (radial, white fading to nothing)                      -> var(--pc-hl), the flat shine dot
#   T3  a radial "ball" of plain colours (light spot to dark rim)                 -> its middle colour
# A colour may only be the last layer of a background, so T1 and T3 are applied to the last layer only.
# python3 flatten.py [--write] file.css …     (without --write it only counts)
import re,sys,collections
WRITE='--write' in sys.argv;files=[a for a in sys.argv[1:] if not a.startswith('--')]
HEX=r'#[0-9A-Fa-f]{3}(?:[0-9A-Fa-f]{3})?\b'
def rgb(h):
    h=h.lstrip('#');h=''.join(c*2 for c in h) if len(h)==3 else h;return [int(h[i:i+2],16) for i in (0,2,4)]
def mix(cs):
    v=[rgb(c) for c in cs];return '#%02X%02X%02X'%tuple(round(sum(x[k] for x in v)/len(v)) for k in range(3))
def far(cs):
    v=[rgb(c) for c in cs];return max(max(x[k] for x in v)-min(x[k] for x in v) for k in range(3))
def layers(val):
    out=[];d=0;cur=''
    for ch in val:
        if ch=='(':d+=1
        elif ch==')':d-=1
        if ch==',' and d==0:out.append(cur);cur=''
        else:cur+=ch
    out.append(cur);return out
LIN=re.compile(r'^\s*linear-gradient\(\s*(?:[-\d.]+deg\s*,\s*|to [a-z ]+,\s*)?((?:'+HEX+r'(?:\s+[\d.]+%)?\s*,\s*)+'+HEX+r'(?:\s+[\d.]+%)?)\s*\)\s*$',re.I)
BALL=re.compile(r'^\s*radial-gradient\(\s*(?:circle|ellipse)?(?:\s+at\s+[\d.]+%\s+[\d.]+%)?\s*,\s*((?:'+HEX+r'(?:\s+[\d.]+%)?\s*,\s*)+'+HEX+r'(?:\s+[\d.]+%)?)\s*\)\s*$',re.I)
GLOSS=re.compile(r'^\s*radial-gradient\(\s*circle\s+at\s+[\d.]+%\s+[\d.]+%\s*,\s*rgba\(255,\s*255,\s*255,\s*\.?[\d.]+\)\s*(?:0\s*)?,\s*(?:rgba\(255,\s*255,\s*255,\s*0\)|transparent)\s+[\d.]+%\s*\)\s*$',re.I)
# a wide soft sheen laid over a surface: the layer is dropped
SHEEN=re.compile(r'^\s*radial-gradient\(\s*[\d.]+%\s+[\d.]+%\s+at\s+[\d.]+%\s+[\d.]+%\s*,\s*rgba\(255,\s*255,\s*255,\s*\.?[\d.]+\)\s*,\s*transparent\s+[\d.]+%\s*\)\s*$',re.I)
stat=collections.Counter();log=[]
def fix_value(val,sel):
    L=layers(val);ch=False
    if len(L)>1:
        K=[l for l in L if not SHEEN.match(l)]
        if len(K)<len(L) and K:stat['sheen']+=len(L)-len(K);L=K;L[0]=L[0].lstrip();ch=True
    for i,l in enumerate(L):
        if GLOSS.match(l):L[i]=(' ' if l.startswith(' ') else '')+'var(--pc-hl)';stat['gloss']+=1;ch=True
    last=L[-1];m=LIN.match(last)
    if m:
        cs=re.findall(HEX,m.group(1))
        if far(cs)<=46:L[-1]=(' ' if last.startswith(' ') else '')+mix([cs[0],cs[-1]]);stat['linear']+=1;ch=True
        else:stat['linear kept (far)']+=1
    else:
        m=BALL.match(last)
        if m:
            cs=re.findall(HEX,m.group(1))
            off=re.search(r'at\s+([\d.]+)%\s+([\d.]+)%',last);sphere=bool(off) and float(off.group(1))<45 and float(off.group(2))<45   # a light spot off the centre: a shaded ball
            if far(cs)<=110 or sphere:L[-1]=(' ' if last.startswith(' ') else '')+(cs[len(cs)//2] if len(cs)>2 else mix(cs));stat['ball']+=1;ch=True
            else:stat['ball kept (far)']+=1
    if ch:log.append((sel.strip()[:50],val.strip()[:70],','.join(L).strip()[:50]))
    return ','.join(L) if ch else val
for f in files:
    t=open(f).read()
    def rule(m):
        sel,body=m.group(1),m.group(2)
        def decl(dm):return dm.group(1)+fix_value(dm.group(2),sel)
        return sel+'{'+re.sub(r'((?:^|;)\s*background\s*:)([^;]*)',decl,body)+'}'
    nt=re.sub(r'([^{}]+)\{([^{}]*)\}',rule,t)
    if WRITE and nt!=t:open(f,'w').write(nt)
print(dict(stat))
if '--log' in sys.argv:
    for x in log:print(' | '.join(x))
