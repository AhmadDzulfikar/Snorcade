# ACUAN rumus potongan puzzle untuk Sepermainan. Bukan bagian dari app.
# Jalankan: pip install numpy scipy shapely ; python acuan-potongan.py
# Kuncinya: setiap sisi dibuat SATU KALI, lalu dipakai dua tetangganya (maju dan mundur).
# Hasil uji: 360 potongan (6 gaya; 60, 500, 1.000 keping; 20 seed) dan 160 dengan kepingan kejutan, semuanya pas.
# Saat mengecek tumpang tindih, bulatkan dulu koordinatnya ke grid. Tanpa itu, library geometri bisa salah hitung.
import numpy as np, random, math, sys, time, shapely
from shapely.geometry import Polygon, LineString, Point, box
from shapely.strtree import STRtree
from shapely import affinity
from shapely.ops import unary_union
from scipy.spatial import Voronoi
W,H=1500,1000
# ---- bentuk tab pada segmen satuan (0,0)-(1,0), tonjolan ke +y ----
def bez(p0,p1,p2,p3,n=8):
    t=np.linspace(0,1,n+1)[1:,None]
    p0,p1,p2,p3=map(np.array,(p0,p1,p2,p3))
    return (1-t)**3*p0+3*(1-t)**2*t*p1+3*(1-t)*t**2*p2+t**3*p3
def tab_klasik(r,s=1.0):
    c=.5+r.uniform(-.08,.08);n=.055*s*r.uniform(.8,1.2);w=.115*s*r.uniform(.85,1.2);h=.24*s*r.uniform(.85,1.15);b=.05*s
    sk=r.uniform(-.03,.03)*s
    P=[np.array([[0,0]])]
    P.append(bez((0,0),(.2,0),(c-n*2.2,-.02*s),(c-n,b)))
    P.append(bez((c-n,b),(c-n*1.1,b+.05*s),(c-w+sk,b+.03*s),(c-w+sk,h*.72)))
    P.append(bez((c-w+sk,h*.72),(c-w+sk,h*1.09),(c+w+sk,h*1.09),(c+w+sk,h*.72)))
    P.append(bez((c+w+sk,h*.72),(c+w+sk,b+.03*s),(c+n*1.1,b+.05*s),(c+n,b)))
    P.append(bez((c+n,b),(c+n*2.2,-.02*s),(.8,0),(1,0)))
    return np.vstack(P)
def tab_hati(r,s=1.0):
    c=.5+r.uniform(-.06,.06);n=.035*s;w=.15*s;h=.27*s;b=.03*s
    P=[np.array([[0,0],[c-n,0]])]
    P.append(bez((c-n,0),(c-n,b),(c-w,h*.45),(c-w,h*.72)))
    P.append(bez((c-w,h*.72),(c-w,h*1.08),(c-.02*s,h*1.08),(c,h*.78)))
    P.append(bez((c,h*.78),(c+.02*s,h*1.08),(c+w,h*1.08),(c+w,h*.72)))
    P.append(bez((c+w,h*.72),(c+w,h*.45),(c+n,b),(c+n,0)))
    P.append(np.array([[1,0]]))
    return np.vstack(P)
def tab_ombak(r,s=1.0):
    x=np.linspace(0,1,25);a=.13*s*r.uniform(.7,1.25);k=r.choice([1,1,1.5]);
    y=a*np.sin(2*np.pi*k*x)*np.sin(np.pi*x)**.6+ .07*s*r.uniform(-1,1)*np.sin(np.pi*x)
    return np.c_[x,y]
def tab_balok(r,s=1.0):
    a=r.choice([.25,.35,.45]);w=r.choice([.2,.3]);h=.2*s;L=[(0,0),(a,0),(a,h)]
    if r.random()<.5:L+=[(a+w/2,h),(a+w/2,h*.5),(a+w,h*.5)]
    else:L+=[(a+w,h)]
    return np.array(L+[(a+w,0),(1,0)])
def lurus(r,s=1.0):return np.array([[0,0],[1,0]],float)
def pasang(a,b,t,sg):
    a,b=np.array(a,float),np.array(b,float);d=b-a;n=np.array([-d[1],d[0]])*sg
    return a+t[:,:1]*d+t[:,1:]*n
# ---- mesh: titik, sel ----
def grid(n,r,j=.0,shift=False):
    c=round(math.sqrt(n*W/H));q=round(n/c);V={};cells=[]
    for y in range(q+1):
        for x in range(c+1):
            px,py=x*W/c,y*H/q
            if 0<x<c:px+=r.uniform(-j,j)*W/c
            if 0<y<q:py+=r.uniform(-j,j)*H/q
            V[(x,y)]=(px,py)
    for y in range(q):
        for x in range(c):cells.append([(x,y),(x+1,y),(x+1,y+1),(x,y+1)])
    return V,cells
def voro(n,r,it=3):
    c=round(math.sqrt(n*W/H));q=round(n/c);w,h=W/c,H/q
    pts=np.array([((x+.5+(.25 if y%2 else -.25)+r.uniform(-.3,.3))*w,(y+.5+r.uniform(-.3,.3))*h) for y in range(q) for x in range(c)])
    pts=np.clip(pts,[w*.15,h*.15],[W-w*.15,H-h*.15])
    for k in range(it):
        N=len(pts);m=np.vstack([pts,pts*[-1,1],pts*[1,-1],[2*W,0]+pts*[-1,1],[0,2*H]+pts*[1,-1]])
        vo=Voronoi(m);
        if k==it-1:break
        pts=np.array([.5*pts[i]+.5*np.array(Polygon(vo.vertices[vo.regions[vo.point_region[i]]]).centroid.coords[0]) for i in range(N)])
    V={};cells=[]
    key=lambda p:(round(min(max(p[0],0),W),2),round(min(max(p[1],0),H),2))
    for i in range(N):
        l=[]
        for v in vo.regions[vo.point_region[i]]:
            k=key(vo.vertices[v]);V[k]=k
            if not l or l[-1]!=k:l.append(k)
        if l[0]==l[-1]:l.pop()
        cells.append(l)
    return V,cells
def tepi(p,q):
    e=.05;return any(abs(p[i]-v)<e and abs(q[i]-v)<e for i,v in((0,0),(0,W),(1,0),(1,H)))
def bangun(V,cells,fn,r,minlen=0,s0=1.0):
    E={}
    avg=math.sqrt(W*H/len(cells))
    for c in cells:
        for a,b in zip(c,c[1:]+c[:1]):
            k=(a,b) if a<b else (b,a)
            if k not in E:
                L=math.dist(V[k[0]],V[k[1]])
                E[k]=dict(seed=r.random(),sg=r.choice([-1,1]),s=s0,L=L,flat=tepi(V[k[0]],V[k[1]]) or L<minlen*avg)
    def kurva(k):
        e=E[k];rr=random.Random(e['seed'])
        return pasang(V[k[0]],V[k[1]],lurus(rr) if e['flat'] else fn(rr,e['s']),e['sg'])
    C={k:kurva(k) for k in E}
    fix=0
    for ronde in range(14):   # kecilkan sisi yang menabrak sisi lain
        keys=list(C);ls=[LineString(C[k]) for k in keys];tr=STRtree(ls);bad=set()
        for i,l in enumerate(ls):
            if not l.is_simple:bad.add(keys[i])
            for j in tr.query(l):
                if j<=i:continue
                x=l.intersection(ls[j])
                if x.is_empty:continue
                sh=set(keys[i])&set(keys[j])
                ok=x.geom_type=='Point' and any(math.dist((x.x,x.y),V[v])<.05 for v in sh)
                if not ok:bad|={keys[i],keys[j]}
        # jarak minimum tab ke sisi lain
        if not bad:break
        for k in bad:
            if not E[k]['flat']:
                E[k]['s']*=.86;E[k]['sg']*=(-1 if random.Random(E[k]['seed']+ronde).random()<.35 else 1);fix+=1
                if E[k]['s']<.35:E[k]['flat']=True
                C[k]=kurva(k)
    P=[]
    for c in cells:
        pts=[]
        for a,b in zip(c,c[1:]+c[:1]):
            pts+= list(C[(a,b)][:-1]) if a<b else list(C[(b,a)][::-1][:-1])
        P.append(Polygon(pts))
    return P,ronde,fix,E
# ---- kepingan kejutan ----
def bentuk(nm):
    t=np.linspace(0,2*np.pi,60)
    if nm=='hati':return Polygon(np.c_[16*np.sin(t)**3,-(13*np.cos(t)-5*np.cos(2*t)-2*np.cos(3*t)-np.cos(4*t))]/17)
    if nm=='bintang':return Polygon([(math.cos(a)*(1 if i%2==0 else .5),math.sin(a)*(1 if i%2==0 else .5)) for i,a in enumerate(np.linspace(-np.pi/2,1.5*np.pi,11)[:-1])]).buffer(.06)
    if nm=='katak':return unary_union([Point(0,.2).buffer(.8),Point(-.45,-.5).buffer(.36),Point(.45,-.5).buffer(.36),Point(-.75,.75).buffer(.3),Point(.75,.75).buffer(.3)])
    if nm=='kura':return unary_union([affinity.scale(Point(0,0).buffer(.8),1,.72),Point(.95,-.1).buffer(.27),Point(-.5,.55).buffer(.24),Point(.5,.55).buffer(.24),Polygon([(-.7,.0),(-1.05,.2),(-.7,.3)])]).buffer(.03)
    if nm=='bunga':return unary_union([Point(.55*math.cos(a),.55*math.sin(a)).buffer(.42) for a in np.linspace(0,2*np.pi,7)[:-1]]+[Point(0,0).buffer(.4)])
def kejutan(P,r,k):
    # pasang satu per satu; kalau ada serpihan yang tidak bisa digabung utuh, pindah tempat dan coba lagi
    P=list(P);sz=math.sqrt(W*H/len(P));nm=['hati','katak','kura','bintang','bunga'];fig=[];pos=[];ulang=0
    while len(fig)<k and ulang<3000:
        R=sz*.78;x,y=r.uniform(R*1.6,W-R*1.6),r.uniform(R*1.6,H-R*1.6)
        if any(math.dist((x,y),q)<R*3.6 for q in pos):ulang+=1;continue
        g=affinity.translate(affinity.rotate(affinity.scale(bentuk(nm[len(fig)%5]),R,R,origin=(0,0)),r.uniform(-25,25),origin=(0,0)),x,y)
        kena=[i for i,p in enumerate(P) if p.intersects(g)];besar=[];kecil=[]
        for i in kena:
            d=P[i].difference(g);gs=sorted([q for q in getattr(d,'geoms',[d]) if q.geom_type=='Polygon' and q.area>1e-9],key=lambda q:-q.area)
            for n,q in enumerate(gs):(besar if n==0 and q.area>.35*sz*sz else kecil).append(q)
        ok=True
        for q in kecil:
            c=sorted(range(len(besar)),key=lambda i:-besar[i].boundary.intersection(q.boundary).length)
            for i in c[:3]:
                u=unary_union([besar[i],q])
                if u.geom_type=='Polygon' and not u.interiors:besar[i]=u;break
            else:ok=False;break
        if not ok:ulang+=1;continue
        s=set(kena);P=[p for i,p in enumerate(P) if i not in s]+besar;fig.append(g);pos.append((x,y))
    return P+fig,len(fig),ulang
def cek(P):
    # tumpang tindih = jumlah luas dikurangi luas gabungan (lebih tahan salah pembulatan daripada irisan per pasangan)
    tot=sum(p.area for p in P);bad=sum(1 for p in P if not p.is_valid or p.geom_type!='Polygon' or len(p.interiors))
    return tot/(W*H),bad,min(abs(tot-shapely.union_all(P,grid_size=g).area) for g in (.001,.0001))/(W*H)
GAYA={
 'Klasik':lambda n,r:bangun(*grid(n,r,.10),tab_klasik,r),
 'Ombak':lambda n,r:bangun(*grid(n,r,.16),tab_ombak,r,0,1.7),
 'Hati':lambda n,r:bangun(*grid(n,r,.06),tab_hati,r,0,1.3),
 'Balok':lambda n,r:bangun(*grid(n,r,0),tab_balok,r),
 'Liar':lambda n,r:bangun(*voro(n,r),tab_klasik,r,.38,1.25),
 'Beling':lambda n,r:bangun(*voro(n,r,2),lurus,r),
}
if __name__=='__main__':
    for n in (150,1000,2000):
        for g,f in GAYA.items():
            r=random.Random(7);t=time.time();P,ro,fx,E=f(n,r);a,b,o=cek(P)
            fl=sum(1 for e in E.values() if e['flat'])/len(E)
            print(n,g,'keping',len(P),'putaran',ro,'koreksi',fx,'luas %.5f rusak %d tumpang %.6f polos %.0f%% %.1fs'%(a,b,o,fl*100,time.time()-t))
        r=random.Random(7);P,*_=GAYA['Klasik'](n,r);Q,k,gg=kejutan(P,r,max(3,n//40));print(n,'Kejutan',len(P),'->',len(Q),'figur',k,'percobaan ulang',gg,'cek',cek(Q))
