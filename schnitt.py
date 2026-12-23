import cv2, numpy as np, os, glob, json
U='/mnt/user-data/uploads/'; O='/home/claude/fb70/Forgebound-v78/icons/'; os.makedirs(O,exist_ok=True)
L={}; cur=None
for z in open('/home/claude/fb70/Somnis-Item-Liste.md'):
    if z.startswith('### Bogen'): cur=int(z[10:12]); L[cur]=[]
    elif cur and z.startswith('| ') and z[2].isdigit(): L[cur].append(z.split('|')[6].strip()[:-4])
def grid(W,H,c,r): return [((i+.5)*W/c,(j+.5)*H/r) for j in range(r) for i in range(c)]
def alpha(im,white=False,ui=False):
    f=im.astype(np.int16)
    if ui:
        d=f[...,2]-f[...,0]; return np.clip((d-14)*16,0,255).astype(np.uint8)
    b=np.concatenate([im[:6].reshape(-1,3),im[-6:].reshape(-1,3),im[:,:6].reshape(-1,3),im[:,-6:].reshape(-1,3)]); bg=np.median(b,0)
    d=np.abs(f-bg).max(2); lo,hi=(10,40) if white else (7,30)
    low=(d<=lo).astype(np.uint8); n,lab,st,_=cv2.connectedComponentsWithStats(low,connectivity=4)
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}; bgm=np.isin(lab,list(edge))
    # eingeschlossene Loecher (Ringe, Ketten): gross und voellig glatt
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)
    for k in range(1,n):
        if k in edge or st[k,4]<260: continue
        x,y,w,h=st[k,:4]; m=lab[y:y+h,x:x+w]==k
        if g[y:y+h,x:x+w][m].std()<1.7 and d[y:y+h,x:x+w][m].mean()<(5 if white else 3.2): bgm[y:y+h,x:x+w]|=m
    # weicher Rand und Leuchten: nahe am Hintergrund nach Abstand ausblenden
    dist=cv2.distanceTransform((~bgm).astype(np.uint8),cv2.DIST_L2,5); a=np.where(bgm,0,255).astype(np.float32); soft=np.clip((d-lo+1)/(hi-lo)*255,0,255)
    inner=cv2.morphologyEx(((d>hi)).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); a=np.where(inner>0,a,np.minimum(a,soft)); a=np.where(dist<1.5,np.minimum(a,np.maximum(soft,120)),a); a[bgm]=0
    return cv2.GaussianBlur(a,(3,3),0.6).astype(np.uint8)
out={}
def sheet(f,cent,names,**k):
    raw=cv2.imread(U+f+'-image.png',cv2.IMREAD_UNCHANGED); im=raw[...,:3].copy(); H,W=im.shape[:2]; echt=k.pop('echt',0); C=cent(W,H) if callable(cent) else [(x*W,y*H) for x,y in cent]; A=np.clip((raw[...,3].astype(np.float32)-20)*1.13,0,255).astype(np.uint8) if echt else alpha(im,**k)
    m=cv2.dilate((A>40).astype(np.uint8),np.ones((7,7),np.uint8)); n,lab,st,ce=cv2.connectedComponentsWithStats(m); own=np.zeros(n,int)-1
    for q in range(1,n):
        if st[q,4]<60: continue
        d=[abs(ce[q][0]-x)/1.0+abs(ce[q][1]-y)*1.25 for x,y in C]; own[q]=int(np.argmin(d))
    for i,nm in enumerate(names):
        if not nm: continue
        ids=np.where(own==i)[0]; ids=ids[ids>0]
        if not len(ids): print('LEER',f,nm); continue
        M=np.isin(lab,ids); a=np.where(M,A,0).astype(np.uint8); ys,xs=np.where(a>50); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1; s=int(max(x1-x0,y1-y0)*1.05); cx,cy=(x0+x1)//2,(y0+y1)//2
        P=s; ip=cv2.copyMakeBorder(im,P,P,P,P,cv2.BORDER_REPLICATE); ap=cv2.copyMakeBorder(a,P,P,P,P,cv2.BORDER_CONSTANT); X,Y=cx+P-s//2,cy+P-s//2; c=ip[Y:Y+s,X:X+s]; al=ap[Y:Y+s,X:X+s]
        if k.get('ui'): c=np.full_like(c,(0xb9,0xd0,0xd8))
        pr=np.dstack([c.astype(np.float32)*(al[...,None]/255.),al]); r=cv2.resize(pr,(128,128),interpolation=cv2.INTER_AREA); aa=r[...,3:4]; rgb=np.where(aa>0.5,r[...,:3]/np.maximum(aa,1)*255,0); R=np.dstack([np.clip(rgb,0,255),aa[...,0]]).astype(np.uint8)
        cv2.imwrite(O+nm+'.webp',R,[cv2.IMWRITE_WEBP_QUALITY,88]); out[nm]=R
g=lambda c,r:(lambda W,H:grid(W,H,c,r))
sheet('a4eb1ece',g(4,3),L[1],echt=1)
sheet('7f494f9f',g(4,3),[None]*3+['waffe_sturmbogen'])
sheet('0f7ed408',g(4,3),L[3]); sheet('07f8b58f',g(4,3),L[4]); sheet('8eb96dfc',g(4,3),[None]*11+L[5][:1])
sheet('c899bf6d',g(4,2),L[6])
sheet('582813fe',g(4,3),[None]*6+['item_eintopf']+[None]*4+['item_bier']); sheet('aabbed9f',g(4,3),['item_brotzeit']+[None]*6+['item_pilzkappe'])
sheet('138b91fe',g(3,3),L[8]); sheet('b07f325a',g(4,2),L[9]); sheet('f7e56c33',g(4,3),L[10]); sheet('8aee9645',g(4,3),L[11]); sheet('d6fb6f63',g(4,3),L[12]); sheet('44f2e892',g(4,3),L[13]); sheet('92606a13',[(.33,.41),(.7,.45)],L[14])
sheet('ba152ffa',g(4,3),L[16]); sheet('babfbffb',g(5,2),L[17]); sheet('490f124b',g(4,3),L[18]); sheet('66fb4973',g(3,1),L[19]); sheet('91c68ea8',g(4,3),L[20])
sheet('0fb92166',[(.14,.25),(.38,.25),(.62,.25),(.87,.25),(.17,.7),(.47,.68),(.81,.69)],L[21]); sheet('a3070325',g(4,3),L[22]); sheet('e1f83463',g(4,3),L[23],ui=True)
al=[n for b in L.values() for n in b]; print(len(out),'von',len(al)); print('fehlt:',[n for n in al if n not in out])
print(sum(os.path.getsize(f) for f in glob.glob(O+'*'))/1e6,'MB'); json.dump(sorted(out),open('/home/claude/fbtest/icons.json','w'))
N=16; S=88; ks=list(out); W=np.zeros(((len(ks)+N-1)//N*S,N*S,3),np.uint8); W[:]=(53,61,38)
for i,k in enumerate(ks):
    r=cv2.resize(out[k],(S-6,S-6),interpolation=cv2.INTER_AREA).astype(np.float32); y,x=i//N*S+3,i%N*S+3; a=r[...,3:]/255; W[y:y+S-6,x:x+S-6]=W[y:y+S-6,x:x+S-6]*(1-a)+r[...,:3]*a
cv2.imwrite('/home/claude/fbtest/p.png',W)
# ein gemeinsames Bild plus Verzeichnis
ks=sorted(out); C=16; R=(len(ks)+C-1)//C; T=np.zeros((R*128,C*128,4),np.uint8)
for i,k in enumerate(ks): T[i//C*128:i//C*128+128,i%C*128:i%C*128+128]=out[k]
cv2.imwrite(O+'items.webp',T,[cv2.IMWRITE_WEBP_QUALITY,86])
for f in glob.glob(O+'*.webp'):
    if not f.endswith('items.webp'): os.remove(f)
open('/home/claude/fb70/Forgebound-v78/src/pics.js','w').write("""// Gemalte Item-Bilder: icons/items.webp, Kacheln 128 px, 16 je Reihe (erzeugt von tools/schnitt.py). Fehlt ein Bild oder die Datei, bleibt das alte SVG-Symbol.
const PIC_KEYS = '"""+' '.join(ks)+"""'.split(' '), PIC_AT = Object.fromEntries(PIC_KEYS.map((k, i) => [k, i])), PIC_SRC = 'icons/items.webp', PIC_W = 2048, PIC_H = Math.ceil(PIC_KEYS.length / 16) * 128;
let picsOk = false;
const pic = k => { const i = picsOk ? PIC_AT[k] : undefined; return i === undefined ? '' : `<svg class="pic" viewBox="${i % 16 * 128} ${(i >> 4) * 128} 128 128" aria-hidden="true"><clipPath id="pc${i}"><rect x="${i % 16 * 128 + 1}" y="${(i >> 4) * 128 + 1}" width="126" height="126"/></clipPath><image href="${PIC_SRC}" width="${PIC_W}" height="${PIC_H}" clip-path="url(#pc${i})"/></svg>`; };
const picGear = t => pic('waffe_' + t) || pic('ruestung_' + t) || pic('schmuck_' + t);
{ const im = new Image(); im.onload = () => { picsOk = true; document.querySelectorAll('[data-pic]').forEach(e => { e.innerHTML = pic(e.dataset.pic); }); }; im.src = PIC_SRC; }
""")
print(os.path.getsize(O+'items.webp')/1e3,'kB',T.shape)
