from PIL import Image;import os
o='../ctl/v2/img/'
def one(a,b,q=88):
    if os.path.exists(a):Image.open(a).save(o+b+'.webp',quality=q,method=6)
def strip(fs,b,q=88):
    I=[Image.open(f).convert('RGBA') for f in fs if os.path.exists(f)]
    if len(I)<len(fs):print('wait',b,len(I));return
    w,h=I[0].size;s=Image.new('RGBA',(w*len(I),h))
    for k,i in enumerate(I):s.paste(i,(k*w,0))
    s.save(o+b+'.webp',quality=q,method=6)
for i in range(3):one(f'golf{i}.png',f'golf{i}')
for a in ('lane','arch','jump','pole','arrow'):one(a+'.png',a)
strip([f'pin{k}.png' for k in range(9)],'pins');strip([f'ball{k:02d}.png' for k in range(12)],'balls');strip([f'bow{k}.png' for k in range(4)],'bows');strip([f'h{k:02d}.png' for k in range(12)],'horse')
strip([f'flag{k}.png' for k in (1,2,3)],'flags')
print({f:os.path.getsize(o+f)//1024 for f in sorted(os.listdir(o))})
