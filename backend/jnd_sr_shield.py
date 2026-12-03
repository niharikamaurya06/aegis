"""
jnd_sr_shield.py -- production version of JND-SR-DCT-Shield for the Immunize service.

Drop-in for notebook cells 3-4. Public API:

    shield = JNDSRShield(vae)                      # load once per worker process
    res = shield.immunize(pil_image, mask=None)    # never raises on bad input / GPU trouble
    res.image      -> PIL.Image (or None if input rejected)
    res.protected  -> bool   (False means "returned image is NOT meaningfully protected")
    res.status     -> "ok" | "weak" | "fallback" | "rejected"
    res.metrics    -> dict   (time_ms, iters, psnr, ssim, latent_ratio, ...)

Design guarantees (what "works no matter what" can honestly mean):
  * never crashes on odd input (RGBA / palette / gray / CMYK / EXIF-rotated / tiny / huge)
  * hard wall-clock budget (time_budget_s); returns best result found so far
  * OOM / NaN -> automatic retry in fp32 with fewer iterations, then a labelled fallback
  * perceptual gate (PSNR+SSIM) is checked on the real uint8 output, never skipped
  * `protected` is decided on the real uint8 output, not on the float optimisation state
It can NOT guarantee protection against an editor/pipeline it was not optimised for.
"""
from __future__ import annotations

import logging
import math
import threading
import time
from dataclasses import dataclass, field
from typing import Optional

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image, ImageOps

log = logging.getLogger("jnd_sr_shield")

# ----------------------------------------------------------------------------- tables
Y_Q = torch.tensor([
    [16, 11, 10, 16, 24, 40, 51, 61], [12, 12, 14, 19, 26, 58, 60, 55],
    [14, 13, 16, 24, 40, 57, 69, 56], [14, 17, 22, 29, 51, 87, 80, 62],
    [18, 22, 37, 56, 68, 109, 103, 77], [24, 35, 55, 64, 81, 104, 113, 92],
    [49, 64, 78, 87, 103, 121, 120, 101], [72, 92, 95, 98, 112, 100, 103, 99]], dtype=torch.float32)
C_Q = torch.full((8, 8), 99.0)
C_Q[:4, :4] = torch.tensor([[17, 18, 24, 47], [18, 21, 26, 66], [24, 26, 56, 99], [47, 66, 99, 99]], dtype=torch.float32)

# Watson (1993, DCTune) frequency thresholds for 8x8 luminance DCT, in raw (orthonormal) DCT units.
# This is the *actual* Watson CSF table; the notebook used 0.5*JPEG-table, which is not the same thing.
WATSON_T = torch.tensor([
    [1.40, 1.01, 1.16, 1.66, 2.40, 3.43, 4.79, 6.56],
    [1.01, 1.45, 1.32, 1.52, 2.00, 2.71, 3.67, 4.93],
    [1.16, 1.32, 2.24, 2.59, 2.98, 3.64, 4.60, 5.88],
    [1.66, 1.52, 2.59, 3.77, 4.55, 5.30, 6.28, 7.60],
    [2.40, 2.00, 2.98, 4.55, 6.15, 7.46, 8.71, 10.17],
    [3.43, 2.71, 3.64, 5.30, 7.46, 9.62, 11.58, 13.51],
    [4.79, 3.67, 4.60, 6.28, 8.71, 11.58, 14.50, 17.29],
    [6.56, 4.93, 5.88, 7.60, 10.17, 13.51, 17.29, 21.15]], dtype=torch.float32)


# ----------------------------------------------------------------------------- config
@dataclass
class ShieldConfig:
    canvas: int = 512                 # fixed working resolution (PRD FR-A1)
    q_alg: int = 95                   # JPEG quality for the DCT parametrisation (auto-raised if the
                                      # JPEG round-trip alone would eat the quality gate, e.g. dithered/noisy images)
    # --- speed / robustness of the run
    max_iters: int = 80               # PGD steps (notebook: 350-400). Early-stops sooner if converged
    time_budget_s: float = 8.0        # hard wall clock for the optimisation loop
    use_half: bool = True             # fp16 autocast on the VAE (GPU only); auto-falls back to fp32
    eval_every: int = 10
    patience: int = 3                 # evals without >0.5% improvement -> stop
    lr_start: float = 0.30            # step size as a FRACTION of each coefficient's bound
    lr_end: float = 0.03
    # --- Novelty 1: JND bounds (all defaults are starting points: tune on your test set)
    budget: float = 0.9               # global multiplier on the Watson threshold
    min_eps: float = 0.20
    max_eps: float = 3.0
    max_mask_gain: float = 4.0        # texture masking may raise a threshold at most this many x
    chroma_gain: float = 0.75
    dc_cap: float = 0.35
    # --- Novelty 2: scale/JPEG-robust optimisation
    band: int = 6                     # keep only u+v <= band (your Idea 3)
    anchors: tuple = (1.0, 0.875, 0.75, 0.625)   # fractions of canvas
    jpeg_qualities: tuple = (90, 80, 70)
    jpeg_prob: float = 0.7
    reupsample: bool = True           # resize down then back up to canvas before the VAE
    # --- output gates
    gammas: tuple = (1.0, 0.85, 0.7, 0.55, 0.4, 0.25)   # post-hoc delta scaling (free: no VAE pass)
    min_psnr: float = 34.0            # perturbation visibility, measured vs the plain JPEG round-trip
    min_ssim: float = 0.96            # (so inherent 4:2:0 chroma loss is not blamed on the noise)
    rt_min_ssim: float = 0.965        # round-trip fidelity vs the original; below this q_alg is raised
    min_latent_reduction: float = 0.10   # sanity floor only -- NOT an efficacy claim
    composite_original: bool = False     # add upsampled residual to the full-res original (unverified)
    seed: int = 0


@dataclass
class ShieldResult:
    image: Optional[Image.Image]
    protected: bool
    status: str
    reason: str = ""
    metrics: dict = field(default_factory=dict)


class _NonFinite(RuntimeError):
    pass


# ----------------------------------------------------------------------------- DCT / JPEG codec
class Codec:
    """Block DCT + (differentiable) JPEG, layout (B,1,hb,wb,8,8). Orthonormal 8x8 DCT."""

    def __init__(self, device):
        M = torch.zeros(8, 8)
        for u in range(8):
            cu = 1 / math.sqrt(2) if u == 0 else 1.0
            for x in range(8):
                M[u, x] = 0.5 * cu * math.cos((2 * x + 1) * u * math.pi / 16)
        self.M, self.Mt, self.device = M.to(device), M.t().contiguous().to(device), device
        self._q = {}

    def qtables(self, quality: float):
        k = float(quality)
        if k not in self._q:
            q = max(1.0, min(100.0, k))
            s = 5000.0 / q if q < 50 else 200.0 - 2.0 * q
            f = lambda b: torch.clamp(torch.floor((b * s + 50.0) / 100.0), 1, 255).to(self.device)
            self._q[k] = (f(Y_Q), f(C_Q))
        return self._q[k]

    @staticmethod
    def to_blocks(x):
        B, _, H, W = x.shape
        return x.reshape(B, 1, H // 8, 8, W // 8, 8).permute(0, 1, 2, 4, 3, 5)

    @staticmethod
    def from_blocks(b):
        B, _, hb, wb, _, _ = b.shape
        return b.permute(0, 1, 2, 4, 3, 5).reshape(B, 1, hb * 8, wb * 8)

    def dct(self, b):
        return self.M @ (b - 128.0) @ self.Mt

    def idct(self, c):
        return self.Mt @ c @ self.M + 128.0

    @staticmethod
    def rgb2ycc(x):
        x = x * 255.0
        r, g, b = x[:, 0:1], x[:, 1:2], x[:, 2:3]
        return (0.299 * r + 0.587 * g + 0.114 * b,
                -0.168736 * r - 0.331264 * g + 0.5 * b + 128.0,
                0.5 * r - 0.418688 * g - 0.081312 * b + 128.0)

    @staticmethod
    def ycc2rgb(y, cb, cr):
        cb, cr = cb - 128.0, cr - 128.0
        rgb = torch.cat([y + 1.402 * cr, y - 0.344136 * cb - 0.714136 * cr, y + 1.772 * cb], 1)
        return (rgb / 255.0).clamp(0.0, 1.0)

    def analyze(self, x):
        """x (B,3,H,W) in [0,1], H,W % 16 == 0  ->  raw shifted DCT coefficients per channel (4:2:0)."""
        y, cb, cr = self.rgb2ycc(x)
        cb, cr = F.avg_pool2d(cb, 2), F.avg_pool2d(cr, 2)
        return {k: self.dct(self.to_blocks(v)) for k, v in (("Y", y), ("Cb", cb), ("Cr", cr))}

    def synthesize(self, coefs, H, W):
        pix = {k: self.from_blocks(self.idct(v)) for k, v in coefs.items()}
        up = lambda t: F.interpolate(t, size=(H, W), mode="bilinear", align_corners=False)
        return self.ycc2rgb(pix["Y"], up(pix["Cb"]), up(pix["Cr"]))

    def recompress(self, x, quality):
        """JPEG round-trip with straight-through rounding (differentiable). H,W % 16 == 0."""
        qy, qc = self.qtables(quality)
        raw = self.analyze(x)
        out = {}
        for k, qt in (("Y", qy), ("Cb", qc), ("Cr", qc)):
            a = raw[k] / qt
            a = a + (a.round() - a).detach()
            out[k] = a * qt
        return self.synthesize(out, x.shape[2], x.shape[3])


# ----------------------------------------------------------------------------- Novelty 1: JND bounds
def jnd_bounds(raw, qy, qc, cfg: ShieldConfig, block_w=None):
    """
    eps(b,u,v) in QUANTISED-coefficient units for each channel.
      threshold   t_L = T_watson(u,v) * (DC_b / mean DC)^0.649          (CSF + luminance adaptation)
      masking     s   = min( max(t_L, |C|^0.7 * t_L^0.3), gain * t_L )   (texture masking, capped)
      bound       eps = clamp(budget * s / Qstep, min_eps, max_eps) * [u+v<=band] * region_weight
    """
    dev = qy.device
    u = torch.arange(8, device=dev).view(8, 1)
    v = torch.arange(8, device=dev).view(1, 8)
    band = ((u + v) <= cfg.band).float()
    T = WATSON_T.to(dev)

    dc = (raw["Y"][..., 0, 0] / 8.0 + 128.0).clamp(16.0, 240.0)               # block mean luminance
    lum = (dc / dc.mean(dim=(-2, -1), keepdim=True).clamp(min=32.0)).pow(0.649)  # (B,1,hb,wb)

    out = {}
    for ch, qt, gain in (("Y", qy, 1.0), ("Cb", qc, cfg.chroma_gain), ("Cr", qc, cfg.chroma_gain)):
        l = lum if ch == "Y" else F.avg_pool2d(lum, 2)   # chroma block covers 2x2 luma blocks
        t_l = (T * gain) * l[..., None, None]
        s = torch.maximum(t_l, raw[ch].abs().pow(0.7) * t_l.pow(0.3))
        s = torch.minimum(s, t_l * cfg.max_mask_gain)
        eps = (cfg.budget * s / qt).clamp(cfg.min_eps, cfg.max_eps)
        dc_eps = eps[..., 0:1, 0:1].clamp(max=cfg.dc_cap)
        eps = torch.cat([torch.cat([dc_eps, eps[..., 0:1, 1:]], -1), eps[..., 1:, :]], -2)
        eps = eps * band
        if block_w is not None:
            w = block_w if ch == "Y" else F.avg_pool2d(block_w, 2)
            eps = eps * w[..., None, None]
        out[ch] = eps
    return out


# ----------------------------------------------------------------------------- metrics (torch, fast)
def _psnr(a, b):  # (1,3,H,W) 0..255
    mse = ((a - b) ** 2).mean().clamp(min=1e-10)
    return float(10 * torch.log10(255.0 ** 2 / mse))


def _ssim(a, b):
    def luma(t):
        return (0.299 * t[:, 0:1] + 0.587 * t[:, 1:2] + 0.114 * t[:, 2:3])
    a, b = luma(a), luma(b)
    g = torch.exp(-((torch.arange(11, device=a.device) - 5.0) ** 2) / (2 * 1.5 ** 2))
    k = (g[:, None] * g[None, :]); k = (k / k.sum())[None, None]
    f = lambda t: F.conv2d(t, k)
    mu_a, mu_b = f(a), f(b)
    va, vb, cov = f(a * a) - mu_a ** 2, f(b * b) - mu_b ** 2, f(a * b) - mu_a * mu_b
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    s = ((2 * mu_a * mu_b + c1) * (2 * cov + c2)) / ((mu_a ** 2 + mu_b ** 2 + c1) * (va + vb + c2))
    return float(s.mean())


# ----------------------------------------------------------------------------- input handling
@dataclass
class _Prep:
    orig_rgb: Image.Image          # full-res RGB (alpha flattened) for fallback / compositing
    alpha: Optional[Image.Image]
    x: torch.Tensor                # (1,3,C,C) in [0,1], edge-padded
    nw: int
    nh: int
    block_w: torch.Tensor          # (1,1,C/8,C/8) region weight


def _prepare(img: Image.Image, mask: Optional[Image.Image], C: int) -> _Prep:
    if not isinstance(img, Image.Image):
        raise ValueError("not an image")
    img = ImageOps.exif_transpose(img)
    alpha = None
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        rgba = img.convert("RGBA")
        alpha = rgba.getchannel("A")
        rgb = Image.new("RGB", rgba.size, (255, 255, 255))
        rgb.paste(rgba, mask=alpha)
    else:
        rgb = img.convert("RGB")
    w, h = rgb.size
    if min(w, h) < 64:
        raise ValueError(f"image too small ({w}x{h}); need >= 64 px per side")
    s = min(1.0, C / max(w, h))
    nw, nh = max(8, round(w * s)), max(8, round(h * s))
    small = rgb.resize((nw, nh), Image.LANCZOS) if s < 1 else rgb
    arr = np.asarray(small, dtype=np.float32) / 255.0
    arr = np.pad(arr, ((0, C - nh), (0, C - nw), (0, 0)), mode="edge")
    x = torch.from_numpy(arr).permute(2, 0, 1)[None].contiguous()

    pw = torch.zeros(1, 1, C, C)
    pw[..., :nh, :nw] = 1.0
    if mask is not None:                       # optional: region to perturb (white = perturb)
        m = mask.convert("L").resize((nw, nh), Image.BILINEAR)
        pw[..., :nh, :nw] = torch.from_numpy(np.asarray(m, dtype=np.float32) / 255.0)[None, None]
    return _Prep(rgb, alpha, x, nw, nh, F.avg_pool2d(pw, 8))


# ----------------------------------------------------------------------------- engine
class JNDSRShield:
    def __init__(self, vae, device=None, cfg: Optional[ShieldConfig] = None):
        self.cfg = cfg or ShieldConfig()
        self.device = torch.device(device or ("cuda" if torch.cuda.is_available() else "cpu"))
        self.vae = vae.eval().to(self.device)
        self.vae.requires_grad_(False)
        self.codec = Codec(self.device)
        self._lock = threading.Lock()          # one job at a time per GPU worker
        self._ckpt = False
        if self.device.type == "cuda":
            torch.backends.cudnn.benchmark = True
            if torch.cuda.get_device_properties(self.device).total_memory < 6 * 2 ** 30:
                self._enable_ckpt()                  # 4 GB cards (e.g. GTX 1650): trade ~30% speed for memory
        a = self.cfg
        self.sizes = [max(128, int(round(f * a.canvas / 16)) * 16) for f in a.anchors]

    def _enable_ckpt(self):
        if self._ckpt or not hasattr(self.vae, "enable_gradient_checkpointing"):
            return False
        try:
            self.vae.enable_gradient_checkpointing()
            self._ckpt = True
            log.warning("VAE gradient checkpointing enabled (low-VRAM mode)")
            return True
        except Exception:
            return False

    # -- VAE latent (mean only; skips the sampling distribution object)
    def _latent(self, x, half):
        on = half and self.device.type == "cuda"
        with torch.autocast(device_type=self.device.type, dtype=torch.float16, enabled=on):
            h = self.vae.encoder(x * 2 - 1)
            qc = getattr(self.vae, "quant_conv", None)
            if qc is not None:
                h = qc(h)
        return h.float().chunk(2, 1)[0]

    @staticmethod
    def _rms(z):
        return z.pow(2).mean().sqrt()

    def _transform(self, x, size, interp, jq):
        C = self.cfg.canvas
        if size != C:
            x = F.interpolate(x, size=(size, size), mode=interp, align_corners=False, antialias=True).clamp(0, 1)
        if jq is not None:
            x = self.codec.recompress(x, jq)
        if size != C and self.cfg.reupsample:
            x = F.interpolate(x, size=(C, C), mode="bicubic", align_corners=False).clamp(0, 1)
        return x

    # -- public
    def immunize(self, img: Image.Image, mask: Optional[Image.Image] = None, on_progress=None) -> ShieldResult:
        t0 = time.perf_counter()
        try:
            prep = _prepare(img, mask, self.cfg.canvas)
        except Exception as e:                       # bad input is a user error, not a crash
            return ShieldResult(None, False, "rejected", reason=str(e))

        with self._lock:
            half, iters, reason = self.cfg.use_half, self.cfg.max_iters, "unknown"
            for attempt in range(3):
                try:
                    budget = self.cfg.time_budget_s / (1 + attempt)
                    res = self._run(prep, half, iters, time.perf_counter() + budget, on_progress)
                    res.metrics["time_ms"] = int((time.perf_counter() - t0) * 1000)
                    res.metrics["attempt"] = attempt + 1
                    return res
                except torch.cuda.OutOfMemoryError:
                    reason = "gpu_oom"
                    torch.cuda.empty_cache()
                    if not self._enable_ckpt():       # already checkpointing -> fewer iterations, still fp16
                        iters = max(10, iters // 2)
                except _NonFinite:
                    reason = "non_finite"
                    if not half:
                        break
                    half = False                      # fp16 produced NaN/inf (known on GTX 16xx) -> fp32
                except Exception as e:               # never take the worker down
                    log.exception("immunize failed")
                    reason = f"error:{type(e).__name__}"
                    break
        return ShieldResult(prep.orig_rgb, False, "fallback", reason=reason,
                            metrics={"time_ms": int((time.perf_counter() - t0) * 1000)})

    # -- core
    def _run(self, prep: _Prep, half: bool, iters: int, deadline: float, on_progress=None) -> ShieldResult:
        cfg, dev, codec = self.cfg, self.device, self.codec
        C = cfg.canvas
        x = prep.x.to(dev)
        raw = codec.analyze(x)
        nh, nw = prep.nh, prep.nw
        ref = (x * 255.0).round()[..., :nh, :nw]
        for q_used in sorted({cfg.q_alg, 95, 98, 100}, key=lambda q: (q < cfg.q_alg, q)):
            qy, qc = codec.qtables(q_used)
            qt = {"Y": qy, "Cb": qc, "Cr": qc}
            alpha = {k: torch.round(raw[k] / qt[k]) for k in raw}
            rt = (codec.synthesize({k: alpha[k] * qt[k] for k in alpha}, C, C) * 255.0).round()[..., :nh, :nw]
            if _ssim(rt, ref) >= cfg.rt_min_ssim:
                break                                           # round-trip itself is clean enough
        bounds = jnd_bounds(raw, qy, qc, cfg, prep.block_w.to(dev))
        gen = torch.Generator(device=dev).manual_seed(cfg.seed)
        rng = np.random.default_rng(cfg.seed)
        chans = ["Y", "Cb", "Cr"]
        delta = {c: torch.empty_like(alpha[c]).uniform_(-0.1, 0.1, generator=gen) * bounds[c] for c in chans}

        def recon(d, gamma=1.0):
            return codec.synthesize({c: (alpha[c] + gamma * d[c]) * qt[c] for c in chans}, C, C)

        K = len(self.sizes)
        with torch.no_grad():                                    # clean reference, per anchor
            clean = torch.stack([self._rms(self._latent(self._transform(x, s, "bilinear", None), half))
                                 for s in self.sizes])
        if not bool(torch.isfinite(clean).all()) or float(clean.min()) <= 0:
            raise _NonFinite()

        def ratios(img):                                          # deterministic, no grad
            with torch.no_grad():
                return torch.stack([self._rms(self._latent(self._transform(img, s, "bilinear", None), half))
                                    for s in self.sizes]) / clean

        def score(r):                                             # mean + worst case
            return float(0.5 * r.mean() + 0.5 * r.max())

        with torch.no_grad():
            r = ratios(recon(delta))
        best_s, best_d = score(r), {c: delta[c].clone() for c in chans}
        ema, stall, it_done, stop = r.clone(), 0, 0, "max_iters"

        for it in range(iters):
            if time.perf_counter() > deadline:
                stop = "time_budget"
                break
            lr = cfg.lr_end + 0.5 * (cfg.lr_start - cfg.lr_end) * (1 + math.cos(math.pi * it / max(1, iters - 1)))
            p = torch.softmax(ema / 0.1, 0).cpu().numpy()          # worst-case (highest ratio) scale sampled more
            p = 0.5 * p + 0.5 / K
            k = int(rng.choice(K, p=p / p.sum()))
            size = int(np.clip(self.sizes[k] + 16 * int(rng.integers(-1, 2)) * (self.sizes[k] != C), 128, C))
            interp = "bilinear" if rng.random() < 0.5 else "bicubic"
            jq = int(rng.choice(cfg.jpeg_qualities)) if rng.random() < cfg.jpeg_prob else None

            for c in chans:
                delta[c].requires_grad_(True)
            xt = self._transform(recon(delta), size, interp, jq)
            loss = self._rms(self._latent(xt, half)) / clean[k]    # scale-free, so anchors are comparable
            if not bool(torch.isfinite(loss)):
                raise _NonFinite()
            grads = torch.autograd.grad(loss, [delta[c] for c in chans])
            with torch.no_grad():
                for c, g in zip(chans, grads):
                    d = delta[c].detach() - lr * bounds[c] * g.sign()
                    delta[c] = torch.max(torch.min(d, bounds[c]), -bounds[c])
                ema[k] = 0.7 * ema[k] + 0.3 * loss.detach()
            it_done = it + 1
            if on_progress:
                try:
                    on_progress(it_done, iters)
                except Exception:
                    pass

            if it_done % cfg.eval_every == 0 or it_done == iters:
                r = ratios(recon(delta))
                s = score(r)
                if s < best_s * 0.995:
                    stall = 0
                else:
                    stall += 1
                if s < best_s:
                    best_s, best_d = s, {c: delta[c].detach().clone() for c in chans}
                if stall >= cfg.patience:
                    stop = "converged"
                    break
        if it_done and it_done % cfg.eval_every:                    # evaluate the tail iterate too
            s = score(ratios(recon(delta)))
            if s < best_s:
                best_s, best_d = s, {c: delta[c].detach().clone() for c in chans}

        # ---- perceptual gate on the REAL uint8 output, largest gamma that passes
        chosen = None
        for g in cfg.gammas:
            with torch.no_grad():
                u8 = (recon(best_d, g) * 255.0).round().clamp(0, 255)
            if not bool(torch.isfinite(u8).all()):
                raise _NonFinite()
            ps, ss = _psnr(u8[..., :nh, :nw], rt), _ssim(u8[..., :nh, :nw], rt)
            if ps >= cfg.min_psnr and ss >= cfg.min_ssim:
                chosen = (g, u8, ps, ss)
                break
        if chosen is None:
            return ShieldResult(prep.orig_rgb, False, "fallback", reason="quality_gate",
                                metrics={"iters": it_done, "stop": stop})
        g, u8, ps, ss = chosen

        # ---- verify on what we actually ship
        r_fin = ratios(u8 / 255.0).cpu().tolist()
        reduction = 1.0 - r_fin[0]
        protected = reduction >= cfg.min_latent_reduction

        out = u8[..., :nh, :nw]
        if cfg.composite_original and (nw, nh) != prep.orig_rgb.size:
            W, H = prep.orig_rgb.size
            resid = F.interpolate((out - ref), size=(H, W), mode="bicubic", align_corners=False)
            base = torch.from_numpy(np.asarray(prep.orig_rgb, dtype=np.float32)).permute(2, 0, 1)[None].to(dev)
            out = (base + resid).round().clamp(0, 255)
        arr = out[0].permute(1, 2, 0).byte().cpu().numpy()
        im = Image.fromarray(arr)
        if prep.alpha is not None:
            im = im.convert("RGBA")
            im.putalpha(prep.alpha.resize(im.size, Image.BILINEAR))
        return ShieldResult(im, protected, "ok" if protected else "weak",
                            reason="" if protected else "latent_reduction_below_floor",
                            metrics={"iters": it_done, "stop": stop, "q_alg": q_used, "gamma": g, "psnr_vs_roundtrip": round(ps, 2),
                                     "ssim_vs_roundtrip": round(ss, 4), "ssim_vs_original": round(_ssim(u8[..., :nh, :nw], ref), 4), "latent_ratio_by_scale": dict(zip(self.sizes, [round(v, 3) for v in r_fin])),
                                     "latent_reduction_native": round(reduction, 3), "fp16": bool(half and dev.type == "cuda")})


def load_sd_vae(device=None, name="stabilityai/sd-vae-ft-mse"):
    from diffusers import AutoencoderKL
    dev = device or ("cuda" if torch.cuda.is_available() else "cpu")
    return AutoencoderKL.from_pretrained(name).to(dev)
