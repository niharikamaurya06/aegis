import sys, time, io
import torch, torch.nn as nn, numpy as np
from PIL import Image
from skimage import data
from jnd_sr_shield import *

try:
    import old_nb
except ImportError:
    old_nb = None

torch.manual_seed(0)
class StubVAE(nn.Module):
    """Stand-in for SD VAE encoder: stride-8 conv stack, 8 out channels (4 mean + 4 logvar)."""
    def __init__(s, nan=False, oom=False):
        super().__init__()
        s.encoder=nn.Sequential(nn.Conv2d(3,16,3,2,1),nn.SiLU(),nn.Conv2d(16,32,3,2,1),nn.SiLU(),nn.Conv2d(32,8,3,2,1))
        s.quant_conv=nn.Conv2d(8,8,1); s.nan=nan; s.oom=oom
    def forward(s,x): return s.encoder(x)
class NanVAE(StubVAE):
    def __init__(s): super().__init__(); s.encoder.register_forward_hook(lambda m,i,o:o*float('nan'))
class OomVAE(StubVAE):
    def __init__(s): super().__init__(); s.n=0
    def encoder_hook(s): pass

ast = Image.fromarray(data.astronaut())          # 512x512 natural image
cfg = ShieldConfig(max_iters=30, time_budget_s=30)

print("== 1. bounds: old notebook vs new (astronaut, flat vs textured blocks) ==")
x=torch.tensor(np.asarray(ast)/255.,dtype=torch.float32).permute(2,0,1)[None]
codec=Codec('cpu'); qy,qc=codec.qtables(95); raw=codec.analyze(x)
nb=jnd_bounds(raw,qy,qc,ShieldConfig())
Yr=raw['Y'][0,0].reshape(-1,8,8); ac=(Yr**2).sum((-1,-2))-Yr[:,0,0]**2
q=torch.quantile(ac,torch.tensor([.1,.9])); E=nb['Y'][0,0].reshape(-1,8,8)
flat,tex=E[ac<=q[0]],E[ac>=q[1]]
m=lambda t:t[:,(torch.arange(8).view(8,1)+torch.arange(8).view(1,8))<=6].mean().item()
print("new in-band eps  flat %.2f  textured %.2f"%(m(flat),m(tex)))
fa=E[ac<=q[0]].mean(0)*qy; print("new flat-block raw amplitude (u,v)=(0,1),(3,3),(0,6):",[round(fa[a,b].item(),1) for a,b in ((0,1),(3,3),(0,6))])

print("\n== 2. imperceptibility at the BOUND (random-sign +-eps, worst-case-ish), PSNR/SSIM vs original ==")
from skimage.metrics import peak_signal_noise_ratio as P, structural_similarity as S
def at_bound(bounds, alpha_q):
    d={c:torch.sign(torch.randn_like(bounds[c]))*bounds[c] for c in bounds}
    co={c:(alpha_q[c]+d[c])*(qy if c=='Y' else qc) for c in d}
    return (codec.synthesize(co,512,512)*255).round()
aq={k:torch.round(raw[k]/(qy if k=='Y' else qc)) for k in raw}
A=np.asarray(ast).astype(np.uint8)
def rep(name,t):
    B=t[0].permute(1,2,0).byte().numpy(); print(f"{name:34s} PSNR {P(A,B,data_range=255):.2f}  SSIM {S(A,B,channel_axis=2,data_range=255):.4f}")
rep("JPEG-roundtrip only (q=95, no noise)", (codec.synthesize({c:aq[c]*(qy if c=='Y' else qc) for c in aq},512,512)*255).round())
torch.manual_seed(1)
# baseline DCT-Shield bound: uniform eps=1, all 64 coeffs, q=0.90
rep("baseline eps=1.0 uniform (q=95)", at_bound({c:torch.ones_like(aq[c]) for c in aq}, aq))
if old_nb is not None:
    oj=old_nb.DifferentiableJPEG(0.85); oa=oj.encode(x); ob=old_nb.compute_watson_jnd_bounds(oa,oj)
    c85=Codec('cpu'); y85,cc85=c85.qtables(85)
    od={c:torch.sign(torch.randn_like(ob[c]))*ob[c] for c in ob}
    rec=oj.decode(oa,od); B=(rec[0]*255).round().permute(1,2,0).byte().numpy()
    print(f"{'OLD notebook JND bounds (q=85)':34s} PSNR {P(A,B,data_range=255):.2f}  SSIM {S(A,B,channel_axis=2,data_range=255):.4f}")
else:
    print("OLD notebook JND bounds (skipped: old_nb not present)")
rep("NEW JND bounds (q=95, band<=6)", at_bound(nb, aq))

print("\n== 3. end-to-end with stub encoder (CPU) ==")
sh=JNDSRShield(StubVAE(),'cpu',cfg)
t=time.time(); r=sh.immunize(ast); print(r.status,r.protected,r.reason,{k:v for k,v in r.metrics.items()}, "%.1fs"%(time.time()-t))
assert r.image.size==(512,512)
r2=sh.immunize(ast);
print("deterministic:", np.array_equal(np.asarray(r.image),np.asarray(r2.image)) if True else '')


print("\n== 3b. does PGD beat random +-bound noise? (linear high-gain stub, same bounds) ==")
class Lin(nn.Module):
    def __init__(s):
        super().__init__(); s.encoder=nn.Conv2d(3,8,8,8,bias=False); s.quant_conv=None
        nn.init.normal_(s.encoder.weight,0,0.3)
lin=Lin()
for iters in (0,40):
    r=JNDSRShield(lin,'cpu',ShieldConfig(max_iters=iters,time_budget_s=60,min_latent_reduction=0.0,eval_every=10)).immunize(ast)
    print(f"iters={iters:3d} latent ratio by scale {r.metrics['latent_ratio_by_scale']}  psnr {r.metrics['psnr_vs_roundtrip']} ssim_orig {r.metrics['ssim_vs_original']} q={r.metrics['q_alg']}")

print("\n== 4. odd inputs ==")
def run(name,im,mask=None):
    r=sh.immunize(im,mask); print(f"{name:26s} -> {r.status:9s} size={None if r.image is None else r.image.size} mode={None if r.image is None else r.image.mode} {r.reason}")
    return r
run("RGBA w/ transparency", ast.convert("RGBA"))
run("grayscale L", ast.convert("L"))
run("palette P", ast.convert("P"))
run("CMYK", ast.convert("CMYK"))
run("tall 300x1400", ast.resize((300,1400)))
run("small 200x150", ast.resize((200,150)))
run("tiny 40x40 (reject)", ast.resize((40,40)))
run("non-image (reject)", "hello")
big=ast.resize((3000,2000)); run("big 3000x2000", big)
mk=Image.new("L",(512,512),0); mk.paste(255,(100,100,400,400)); run("with mask", ast, mk)
ex=ast.copy(); e=Image.Exif(); e[274]=6; buf=io.BytesIO(); ex.save(buf,"JPEG",exif=e); buf.seek(0); run("EXIF-rotated JPEG", Image.open(buf))

print("\n== 5. failure injection ==")
r=JNDSRShield(NanVAE(),'cpu',cfg).immunize(ast); print("NaN encoder   ->",r.status,r.reason,"| returned original unchanged:",np.array_equal(np.asarray(r.image),np.asarray(ast)))
class Boom(StubVAE):
    def __init__(s): super().__init__(); s.calls=0
Bm=Boom()
orig=Bm.encoder.forward
def oom_fwd(x):
    Bm.calls+=1
    if Bm.calls>2: raise torch.cuda.OutOfMemoryError("simulated")
    return orig(x)
Bm.encoder.forward=oom_fwd
r=JNDSRShield(Bm,'cpu',cfg).immunize(ast); print("OOM injected  ->",r.status,r.reason)
r=JNDSRShield(StubVAE(),'cpu',ShieldConfig(max_iters=1000,time_budget_s=1.5)).immunize(ast); print("1.5s budget   ->",r.status,r.metrics.get('stop'),r.metrics.get('iters'),f"{r.metrics['time_ms']}ms total")
r=JNDSRShield(StubVAE(),'cpu',ShieldConfig(max_iters=30,min_psnr=60)).immunize(ast); print("impossible gate->",r.status,r.reason)
