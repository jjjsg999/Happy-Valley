# Builds the horse and jockey from smooth blobs (signed distance fields), split into colour regions, with bone weights.
import numpy as np, json, base64
from skimage import measure
def seg(p,a,b,r1,r2):
    a=np.array(a,float);b=np.array(b,float);pa=p-a;ba=b-a;h=np.clip((pa@ba)/(ba@ba),0,1)
    return np.linalg.norm(pa-h[...,None]*ba,axis=-1)-(r1+(r2-r1)*h)
def ell(p,c,r):
    r=np.array(r,float);q=(p-np.array(c,float))/r;k=np.linalg.norm(q,axis=-1);return (k-1)*r.min()*np.where(k>1,1.0,1.0)*(r.mean()/r.min())**.5
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
# axes: x right, y up, z forward (nose at +z). units metres
BONES=['body','hips','neck','head','tail','lHu','lHl','rHu','rHl','lFu','lFl','rFu','rFl','jBody','jHead','jArms']
def horse(st):
    toy=st=='toy'
    # skeleton joints
    if toy:
        H=.98;J=dict(hip=(0,H,-.62),chest=(0,H-.02,.52),neck0=(0,H+.2,.66),neck1=(0,H+.62,1.02),nose=(0,H+.40,1.52),tail0=(0,H+.22,-1.0),tail1=(0,H-.42,-1.42),
          hipX=.24,kneeH=(.27,.50,-.66),hoofH=(.27,.06,-.74),shX=.21,kneeF=(.24,.50,.52),hoofF=(.24,.06,.52))
    else:
        H=1.22;J=dict(hip=(0,H,-.66),chest=(0,H-.06,.52),neck0=(0,H+.12,.72),neck1=(0,H+.52,1.28),nose=(0,H+.24,1.86),tail0=(0,H+.16,-.98),tail1=(0,H-.62,-1.24),
          hipX=.19,kneeH=(.2,.60,-.80),hoofH=(.2,.05,-.86),shX=.17,kneeF=(.17,.58,.52),hoofF=(.17,.05,.52))
    parts=[]  # (region, bone, sdf function, blend)
    def add(rg,bn,f,k): parts.append((rg,bn,f,k))
    hx=J['hipX'];sx=J['shX']
    if toy:
        add('coat','body',lambda p:ell(p,(0,H-.03,0),(.43,.43,.80)),.12)
        add('coat','hips',lambda p:ell(p,(0,H+.02,-.58),(.47,.47,.50)),.14)
        add('coat','body',lambda p:ell(p,(0,H,.50),(.41,.46,.44)),.14)
        add('coat','neck',lambda p:seg(p,(0,H+.12,.62),J['neck1'],.33,.24),.16)
        add('coat','head',lambda p:ell(p,(0,H+.66,1.10),(.25,.27,.31)),.10)
        add('coat','head',lambda p:seg(p,(0,H+.60,1.18),(0,H+.44,1.46),.21,.175),.10)
    else:
        add('coat','body',lambda p:ell(p,(0,H-.05,0),(.30,.33,.86)),.14)
        add('coat','hips',lambda p:ell(p,(0,H+.0,-.62),(.31,.36,.44)),.12)
        add('coat','hips',lambda p:ell(p,(.12,H-.08,-.70),(.19,.33,.33)),.08)
        add('coat','hips',lambda p:ell(p,(-.12,H-.08,-.70),(.19,.33,.33)),.08)
        add('coat','body',lambda p:ell(p,(0,H-.08,.50),(.27,.38,.40)),.12)
        add('coat','neck',lambda p:seg(p,(0,H+.0,.62),(0,H+.44,1.24),.27,.135),.16)
        add('coat','head',lambda p:seg(p,(0,H+.50,1.30),(0,H+.28,1.72),.135,.085),.07)
        add('coat','head',lambda p:ell(p,(0,H+.42,1.40),(.10,.15,.17)),.06)
    for s,l in((1,'r'),(-1,'l')):
        kh=(s*J['kneeH'][0],)+J['kneeH'][1:];hh=(s*J['hoofH'][0],)+J['hoofH'][1:];kf=(s*J['kneeF'][0],)+J['kneeF'][1:];hf=(s*J['hoofF'][0],)+J['hoofF'][1:]
        r=(.23,.15,.135,.13) if toy else (.19,.095,.062,.05)
        r2=(.19,.14,.13,.13) if toy else (.14,.085,.058,.05)
        add('coat',l+'Hu',lambda p,s=s,kh=kh:seg(p,(s*hx,H-.12,-.62),kh,r[0],r[1]),.12)
        add('coat',l+'Hl',lambda p,kh=kh,hh=hh:seg(p,kh,(hh[0],hh[1]+.24,hh[2]+.02),r[1],r[2]),.05)
        add('sock',l+'Hl',lambda p,hh=hh:seg(p,(hh[0],hh[1]+.26,hh[2]+.02),(hh[0],hh[1]+.12,hh[2]),r[2]+.012,r[3]+.012),.03)
        add('hoof',l+'Hl',lambda p,hh=hh:np.maximum(seg(p,(hh[0],hh[1]+.1,hh[2]),(hh[0],hh[1]-.02,hh[2]+.03),r[3]+.015,r[3]+.045),-(p[...,1]-.005)),.02)
        add('coat',l+'Fu',lambda p,s=s,kf=kf:seg(p,(s*sx,H-.2,.50),kf,r2[0],r2[1]),.10)
        add('coat',l+'Fl',lambda p,kf=kf,hf=hf:seg(p,kf,(hf[0],hf[1]+.24,hf[2]),r2[1],r2[2]),.05)
        add('sock',l+'Fl',lambda p,hf=hf:seg(p,(hf[0],hf[1]+.26,hf[2]),(hf[0],hf[1]+.12,hf[2]),r2[2]+.012,r2[3]+.012),.03)
        add('hoof',l+'Fl',lambda p,hf=hf:np.maximum(seg(p,(hf[0],hf[1]+.1,hf[2]),(hf[0],hf[1]-.02,hf[2]+.03),r2[3]+.015,r2[3]+.045),-(p[...,1]-.005)),.02)
        if toy:
            add('coat','head',lambda p,s=s:seg(p,(s*.13,H+.86,1.02),(s*.17,H+1.06,1.0),.085,.03),.04)
            add('eye','head',lambda p,s=s:ell(p,(s*.215,H+.70,1.26),(.045,.075,.06)),.01)
        else:
            add('coat','head',lambda p,s=s:seg(p,(s*.06,H+.60,1.24),(s*.08,H+.75,1.25),.045,.012),.03)
            add('eye','head',lambda p,s=s:ell(p,(s*.105,H+.46,1.42),(.02,.03,.03)),.005)
    t0,t1=np.array(J['tail0']),np.array(J['tail1'])
    if toy:
        add('mane','tail',lambda p:seg(p,(0,H+.24,-.98),(0,H+.06,-1.28),.10,.17),.10)
        add('mane','tail',lambda p:seg(p,(0,H+.06,-1.28),(0,H-.42,-1.36),.17,.06),.10)
        for a,b,rr in(((0,H+.42,.62),(0,H+.70,.80),.12),((0,H+.70,.80),(0,H+.92,1.0),.13),((0,H+.92,1.0),(0,H+.90,1.2),.09)):
            add('mane','neck',lambda p,a=a,b=b,rr=rr:seg(p,a,b,rr,rr),.08)
    else:
        add('mane','tail',lambda p:seg(p,(0,H+.18,-.98),(0,H+.02,-1.20),.05,.085),.06)
        add('mane','tail',lambda p:seg(p,(0,H+.02,-1.20),(0,H-.66,-1.30),.085,.03),.06)
        for a,b in(((0,H+.24,.72),(0,H+.46,1.0)),((0,H+.46,1.0),(0,H+.62,1.24))):
            add('mane','neck',lambda p,a=a,b=b:ell(p,((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),(.035,.13,.2)),.05)
    # saddle cloth: shell over the back
    body=lambda p:smin(ell(p,(0,H-.03 if toy else H-.05,0),(.43,.43,.80) if toy else (.30,.33,.86)),ell(p,(0,H+(.02 if toy else 0),-.58 if toy else -.62),(.47,.47,.50) if toy else (.31,.36,.44)),.14)
    add('cloth','body',lambda p:np.maximum(np.maximum(body(p)-(.035 if toy else .022),np.abs(p[...,2]+.10)-(.27 if toy else .27)),(H-.16)-p[...,1]),.02)
    # jockey
    if toy:
        Y=H+.46
        add('silk','jBody',lambda p:seg(p,(0,Y+.10,-.28),(0,Y+.40,.10),.235,.25),.08)
        add('pants','jBody',lambda p:ell(p,(0,Y+.10,-.36),(.27,.24,.25)),.08)
        add('helmet','jHead',lambda p:np.maximum(ell(p,(0,Y+.80,.24),(.315,.315,.325)),(Y+.70)-p[...,1]-.25*(p[...,2]-.24)*-1),.02)
        add('helmet','jHead',lambda p:ell(p,(0,Y+.74,.50),(.21,.035,.16)),.03)
        add('skin','jHead',lambda p:ell(p,(0,Y+.72,.25),(.275,.275,.28)),.02)
        for s in(1,-1):
            add('silk','jArms',lambda p,s=s:seg(p,(s*.24,Y+.40,.12),(s*.27,Y+.18,.42),.10,.085),.06)
            add('glove','jArms',lambda p,s=s:ell(p,(s*.22,Y+.15,.52),(.09,.09,.10)),.02)
            add('pants','jBody',lambda p,s=s:seg(p,(s*.17,Y+.02,-.32),(s*.40,Y-.12,.12),.135,.115),.06)
            add('boot','jBody',lambda p,s=s:seg(p,(s*.42,Y-.15,.12),(s*.46,Y-.46,-.10),.115,.095),.03)
            add('boot','jBody',lambda p,s=s:seg(p,(s*.46,Y-.50,-.13),(s*.46,Y-.50,.06),.09,.08),.05)
    else:
        Y=H+.34
        add('silk','jBody',lambda p:seg(p,(0,Y+.30,-.34),(0,Y+.38,.12),.15,.165),.07)
        add('pants','jBody',lambda p:ell(p,(0,Y+.28,-.42),(.17,.16,.18)),.07)
        add('helmet','jHead',lambda p:np.maximum(ell(p,(0,Y+.56,.36),(.135,.135,.155)),(Y+.52)-p[...,1]),.02)
        add('helmet','jHead',lambda p:ell(p,(0,Y+.535,.50),(.09,.015,.07)),.02)
        add('skin','jHead',lambda p:ell(p,(0,Y+.50,.37),(.10,.13,.115)),.02)
        for s in(1,-1):
            add('silk','jArms',lambda p,s=s:seg(p,(s*.16,Y+.38,.12),(s*.21,Y+.12,.22),.062,.052),.04)
            add('silk','jArms',lambda p,s=s:seg(p,(s*.21,Y+.12,.22),(s*.11,Y+.12,.50),.052,.042),.03)
            add('glove','jArms',lambda p,s=s:ell(p,(s*.09,Y+.12,.56),(.05,.05,.06)),.01)
            add('pants','jBody',lambda p,s=s:seg(p,(s*.10,Y+.22,-.38),(s*.26,Y-.03,.16),.095,.072),.05)
            add('boot','jBody',lambda p,s=s:seg(p,(s*.27,Y-.06,.16),(s*.31,Y-.34,-.12),.07,.052),.02)
            add('boot','jBody',lambda p,s=s:seg(p,(s*.31,Y-.37,-.14),(s*.31,Y-.39,.04),.05,.045),.03)
    # joints (pivot points) for the animation
    piv=dict(body=(0,H,0),hips=(0,H+.1,-.2),neck=(0,H+.05,.60),head=J['neck1'],tail=J['tail0'],jBody=(0,Y-.1,-.1),jHead=(0,Y+(.5 if toy else .42),.16),jArms=(0,Y+.38,.12))
    for s,l in((1,'r'),(-1,'l')):
        piv[l+'Hu']=(s*hx,H-.05,-.60);piv[l+'Hl']=(s*J['kneeH'][0],)+J['kneeH'][1:];piv[l+'Fu']=(s*sx,H-.12,.50);piv[l+'Fl']=(s*J['kneeF'][0],)+J['kneeF'][1:]
    return parts,piv
ORDER=['coat','mane','sock','hoof','eye','cloth','silk','pants','helmet','skin','glove','boot']
def build(st):
    parts,piv=horse(st);P=[];N=[];F=[];RG=[];BI=[];BW=[];off=0
    fine={'eye':.018,'skin':.04,'glove':.026,'hoof':.03,'sock':.03,'boot':.034,'helmet':.034,'mane':.04,'pants':.042,'silk':.042,'cloth':.04,'coat':.05}
    fine={k:v*1.3 for k,v in fine.items()}
    if st!='toy': fine={k:v*.72 for k,v in fine.items()};fine['coat']=.052;fine['cloth']=.042
    for rg in ORDER:
        ps=[q for q in parts if q[0]==rg]
        h=fine[rg]
        def field(p):
            d=None
            for _,_,f,k in ps:
                v=f(p);d=v if d is None else smin(d,v,k)
            return d
        lo=np.array([-.75,-.12,-1.75]);hi=np.array([.75,2.75,2.15])
        c=[np.arange(lo[i],hi[i],h*2) for i in range(3)]
        g=np.stack(np.meshgrid(*c,indexing='ij'),-1);co=field(g)<h*4
        ix=np.argwhere(co);a=lo+ix.min(0)*h*2-2*h;b=lo+ix.max(0)*h*2+4*h
        c=[np.arange(a[i],b[i],h) for i in range(3)];g=np.stack(np.meshgrid(*c,indexing='ij'),-1)
        v,f,_,_=measure.marching_cubes(field(g),0,spacing=(h,)*3);v=v+a
        # weld + relax onto the surface for even shading
        e=1e-3;n=np.stack([field(v+np.eye(3)[i]*e)-field(v-np.eye(3)[i]*e) for i in range(3)],-1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        dist=np.stack([q[2](v) for q in ps],1);names=[BONES.index(q[1]) for q in ps]
        D=np.full((len(v),len(BONES)),9.)
        for j,bn in enumerate(names): D[:,bn]=np.minimum(D[:,bn],dist[:,j])
        w=np.exp(-np.clip(D-D.min(1,keepdims=True),0,9)/(.055 if st=='toy' else .045));w[w<.03]=0
        top=np.argsort(-w,1)[:,:4];tw=np.take_along_axis(w,top,1);tw/=tw.sum(1,keepdims=True)
        P.append(v);N.append(n);F.append(f[:,::-1]+off);RG+= [ORDER.index(rg)]*len(v);BI.append(top);BW.append(tw);off+=len(v)
    P=np.concatenate(P);N=np.concatenate(N);F=np.concatenate(F);BI=np.concatenate(BI);BW=np.concatenate(BW)
    # make sure faces point outward
    a,b,c=P[F[:,0]],P[F[:,1]],P[F[:,2]];s=np.einsum('ij,ij->i',np.cross(b-a,c-a),N[F[:,0]]);
    if (s<0).mean()>.5:F=F[:,::-1]
    print(st,len(P),'verts',len(F),'tris')
    e=lambda x:base64.b64encode(x.tobytes()).decode()
    return dict(n=len(P),pos=e(np.round(P*1000).astype('<i2')),nor=e(np.round(N*120).astype('i1')),idx=e(F.astype('<u2') if len(P)<65536 else F.astype('<u4')),reg=e(np.array(RG,'u1')),bi=e(BI.astype('u1')),bw=e(np.round(BW*255).astype('u1')),piv={k:[round(float(x),3) for x in v] for k,v in piv.items()})
out={k:build(k) for k in('toy','arcade')}
s='// Horse and jockey meshes made for this mock-up from smooth blobs (original shapes, no outside assets).\nexport const REGIONS='+json.dumps(ORDER)+';\nexport const BONES='+json.dumps(BONES)+';\nexport const MESH={\n'+',\n'.join(k+':'+json.dumps(v) for k,v in out.items())+'};\n'
open('horses.js','w').write(s);print(len(s)//1024,'KB')
