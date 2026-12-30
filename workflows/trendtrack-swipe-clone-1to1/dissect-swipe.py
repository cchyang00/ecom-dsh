#!/usr/bin/env python3
"""Store-agnostic TrendTrack Swipe Dissector (FFmpeg + optional Faster-Whisper).

Turns any local .mp4 ad swipe into a frame-accurate, cut-by-cut forensic blueprint,
labeled SHOT_MAP_SHEET.jpg, and 1:1 clone plan scaffold.

Subcommands:
  dissect   - Probe media, detect cuts & audio pauses, optional Faster-Whisper word
              alignment, extract start/mid frames, measure YAVG luma + RGB hex,
              build SHOT_MAP_SHEET.jpg, blueprint.json, and DISSECTION_DRAFT.md.
  init-swap - Generate SWIPE_SOURCE.json and CLONE_1TO1_PLAN.md with exact cut-by-cut
              durations and word budgets from a blueprint.json.
  catalog   - Scan a swipes directory of <slug>/source.json entries and rank
              Evergreen vs Fresh Breakout candidates.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

try:
    from PIL import Image, ImageDraw, ImageFont
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

FONT_BOLD_CANDIDATES = [
    r"C:\Windows\Fonts\segoeuib.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
    r"C:\Windows\Fonts\arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
]
FONT_REG_CANDIDATES = [
    r"C:\Windows\Fonts\segoeui.ttf",
    r"C:\Windows\Fonts\arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
]

OFFER_KEYWORDS = (
    "free", "bundle", "pack", "discount", "percent", "off", "save", "deal",
    "guarantee", "warranty", "refund", "risk-free", "shipping", "order",
    "shop", "tap", "click", "link", "below", "website", "today", "code",
    "buy one", "buy two", "buy three", "get one", "get two", "price",
)


def load_font(size: int, bold: bool = True) -> Any:
    if not HAS_PIL:
        return None
    for fp in (FONT_BOLD_CANDIDATES if bold else FONT_REG_CANDIDATES):
        if os.path.exists(fp):
            return ImageFont.truetype(fp, size=size)
    return ImageFont.load_default()


def parse_int(val: Any) -> int:
    m = re.search(r"(\d+)", str(val or ""))
    return int(m.group(1)) if m else 0


def parse_rank_pct(val: Any) -> float:
    s = str(val or "")
    m_ratio = re.search(r"(\d+)\s*/\s*(\d+)", s)
    if m_ratio:
        pos, tot = int(m_ratio.group(1)), max(1, int(m_ratio.group(2)))
        return round((pos / tot) * 100.0, 2)
    m_pct = re.search(r"(\d+(?:\.\d+)?)\s*%", s)
    if m_pct:
        return float(m_pct.group(1))
    m_num = re.search(r"(\d+(?:\.\d+)?)", s)
    if m_num:
        return float(m_num.group(1))
    return 100.0


def parse_age_days(val: Any) -> int:
    if isinstance(val, (int, float)):
        return int(val)
    m = re.search(r"(\d+)", str(val or ""))
    return int(m.group(1)) if m else -1


def clean_ascii_dashes(text: str) -> str:
    return str(text or "").replace("\u2014", "-").replace("\u2013", "-")


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def probe_media(path: Path) -> dict[str, Any]:
    raw = subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels",
        "-of", "json", str(path),
    ]).decode("utf-8", errors="replace")
    data = json.loads(raw)
    streams = data.get("streams", [])
    vs = next((s for s in streams if s.get("codec_type") == "video"), {})
    aus = next((s for s in streams if s.get("codec_type") == "audio"), None)
    fps_str = str(vs.get("r_frame_rate") or "30/1")
    try:
        n, d = fps_str.split("/")
        fps = round(float(n) / max(float(d), 1.0), 3)
    except Exception:
        fps = 30.0
    width = int(vs.get("width") or 0)
    height = int(vs.get("height") or 0)
    return {
        "duration_s": round(float(data.get("format", {}).get("duration") or 0.0), 3),
        "size_bytes": int(data.get("format", {}).get("size") or path.stat().st_size),
        "width": width,
        "height": height,
        "aspect": f"{width}x{height}",
        "video_codec": vs.get("codec_name", ""),
        "fps": fps,
        "has_audio": aus is not None,
        "audio_codec": aus.get("codec_name", "") if aus else None,
        "sample_rate": int(aus.get("sample_rate") or 0) if aus else 0,
        "channels": int(aus.get("channels") or 0) if aus else 0,
    }


def analyze_audio(path: Path, has_audio: bool) -> dict[str, Any]:
    if not has_audio:
        return {
            "mean_db": None,
            "max_db": None,
            "silences": [],
            "silence_count": 0,
            "total_silence_s": 0.0,
            "music_bed_hint": "no_audio",
        }
    vp = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-af", "volumedetect", "-vn", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    mm = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", vp)
    mx = re.search(r"max_volume:\s*([-\d.]+)\s*dB", vp)
    mean_db = float(mm.group(1)) if mm else None
    max_db = float(mx.group(1)) if mx else None

    sp = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-af", "silencedetect=n=-38dB:d=0.45", "-vn", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    starts = [float(x) for x in re.findall(r"silence_start:\s*([-\d.]+)", sp)]
    ends = [float(x) for x in re.findall(r"silence_end:\s*([-\d.]+)", sp)]
    durs = [float(x) for x in re.findall(r"silence_duration:\s*([-\d.]+)", sp)]
    silences = [
        {"start_s": round(max(0.0, s), 3), "end_s": round(e, 3), "dur_s": round(d, 3)}
        for s, e, d in zip(starts, ends, durs)
    ]
    tot_sil = round(sum(x["dur_s"] for x in silences), 2)
    hint = "likely_music_or_ambient_bed" if (len(silences) == 0 and (mean_db or -99) > -26) else "clean_speech_with_pauses"
    return {
        "mean_db": mean_db,
        "max_db": max_db,
        "silences": silences,
        "silence_count": len(silences),
        "total_silence_s": tot_sil,
        "music_bed_hint": hint,
    }


def detect_cuts(path: Path, duration_s: float, scene_thresh: float = 0.12, min_cut_s: float = 0.50) -> list[dict[str, Any]]:
    def run_pass(th: float) -> list[float]:
        proc = subprocess.run([
            "ffmpeg", "-hide_banner", "-i", str(path),
            "-vf", f"select='gt(scene,{th:.3f})',showinfo",
            "-an", "-f", "null", "-",
        ], capture_output=True, text=True)
        raw_ts = [float(x) for x in re.findall(r"pts_time:\s*([\d.]+)", proc.stderr)]
        pts: list[float] = [0.0]
        for t in raw_ts:
            if t - pts[-1] >= min_cut_s and duration_s - t >= min_cut_s:
                pts.append(round(t, 3))
        pts.append(round(duration_s, 3))
        return pts

    pts = run_pass(scene_thresh)
    if len(pts) - 1 > 45 and scene_thresh < 0.22:
        pts = run_pass(0.22)

    cuts: list[dict[str, Any]] = []
    for idx in range(len(pts) - 1):
        st, en = pts[idx], pts[idx + 1]
        cuts.append({
            "id": f"C{idx + 1:02d}",
            "index": idx + 1,
            "start_s": st,
            "end_s": en,
            "dur_s": round(en - st, 3),
        })
    return cuts


def subdivide_long_cuts(cuts: list[dict[str, Any]], max_cut_s: float = 4.5, target_interval_s: float = 4.0) -> list[dict[str, Any]]:
    if not target_interval_s or target_interval_s <= 0:
        return cuts
    out: list[dict[str, Any]] = []
    idx = 1
    for c in cuts:
        st, en, dur = c["start_s"], c["end_s"], c["dur_s"]
        if dur <= max_cut_s:
            out.append({"id": f"C{idx:02d}", "index": idx, "start_s": st, "end_s": en, "dur_s": dur, "split_from": None})
            idx += 1
        else:
            n_parts = max(2, math.ceil(dur / target_interval_s))
            step = dur / n_parts
            for p in range(n_parts):
                s = round(st + p * step, 3)
                e = en if p == n_parts - 1 else round(st + (p + 1) * step, 3)
                out.append({
                    "id": f"C{idx:02d}",
                    "index": idx,
                    "start_s": s,
                    "end_s": e,
                    "dur_s": round(e - s, 3),
                    "split_from": f"{c['id']}_p{p + 1}",
                })
                idx += 1
    return out


def frame_color_stats(img_path: Path) -> dict[str, Any]:
    if not HAS_PIL or not img_path.exists():
        return {"yavg": None, "avg_rgb": None, "hex": None}
    im = Image.open(img_path).convert("RGB").resize((64, 64), Image.Resampling.BILINEAR)
    px = list(im.getdata())
    n = max(1, len(px))
    r = sum(p[0] for p in px) / n
    g = sum(p[1] for p in px) / n
    b = sum(p[2] for p in px) / n
    yavg = round(0.2126 * r + 0.7152 * g + 0.0722 * b, 1)
    hx = f"#{int(r):02x}{int(g):02x}{int(b):02x}"
    return {"yavg": yavg, "avg_rgb": [round(r, 1), round(g, 1), round(b, 1)], "hex": hx}


def transcribe_words_cached(
    path: Path,
    cache_json: Path,
    has_audio: bool,
    model_name: str = "small.en",
    skip_whisper: bool = False,
) -> tuple[list[dict[str, Any]], str]:
    if not has_audio:
        return [], "no_audio"
    if skip_whisper:
        cache_json.write_text(json.dumps({"model": None, "status": "skipped", "word_count": 0, "words": []}, indent=2), encoding="utf-8")
        return [], "skipped"
    if cache_json.exists():
        data = json.loads(cache_json.read_text(encoding="utf-8"))
        words = data.get("words", []) if isinstance(data, dict) else data
        status = data.get("status", "ok") if isinstance(data, dict) else "ok"
        return words, status

    try:
        import numpy as np
        from faster_whisper import WhisperModel
    except ImportError:
        cache_json.write_text(
            json.dumps({"model": None, "status": "whisper_not_installed", "word_count": 0, "words": []}, indent=2),
            encoding="utf-8",
        )
        return [], "whisper_not_installed"

    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path),
        "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-",
    ])
    audio = np.frombuffer(raw, dtype=np.float32)
    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    segs, _ = model.transcribe(
        audio, language="en", word_timestamps=True,
        vad_filter=False, condition_on_previous_text=False, beam_size=3,
    )
    words: list[dict[str, Any]] = []
    for s in segs:
        for w in (s.words or []):
            tok = w.word.strip()
            if tok:
                words.append({
                    "word": clean_ascii_dashes(tok),
                    "start": round(float(w.start), 3),
                    "end": round(float(w.end), 3),
                })
    cache_json.write_text(
        json.dumps({"model": model_name, "status": "ok", "word_count": len(words), "words": words}, indent=2),
        encoding="utf-8",
    )
    return words, "ok"


def merge_hyphen_words(words: list[dict[str, Any]]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for w in words:
        tok = w["word"].strip()
        if not tok:
            continue
        if out and (tok.startswith("-") or tok.startswith("'") or tok.startswith(".") or tok == "%") and len(tok) <= 6:
            out[-1]["word"] += tok
            out[-1]["end"] = max(out[-1]["end"], w["end"])
        else:
            out.append(dict(w))
    return out


def tag_beat_role(start_s: float, end_s: float, total_s: float, text: str) -> str:
    low = text.lower()
    if start_s < 5.0:
        return "HOOK"
    if start_s < 15.0:
        return "LEAD"
    if end_s >= total_s * 0.80 and any(k in low for k in OFFER_KEYWORDS):
        return "OFFER_CLOSE"
    if any(k in low for k in ("shop now", "tap below", "click below", "link below", "get yours", "order now")):
        return "CTA"
    if any(k in low for k in ("buy ", "get one free", "get two free", "guarantee", "free shipping", "bundle")):
        return "OFFER"
    return "BODY_PROOF"


def align_words_to_cuts(cuts: list[dict[str, Any]], words: list[dict[str, Any]], total_s: float) -> list[dict[str, Any]]:
    merged = merge_hyphen_words(words)
    for c in cuts:
        st, en = c["start_s"], c["end_s"]
        owned = [w for w in merged if st <= ((w["start"] + w["end"]) * 0.5) < en]
        if c["index"] == len(cuts):
            owned = [w for w in merged if ((w["start"] + w["end"]) * 0.5) >= st]
        text = clean_ascii_dashes(re.sub(r"\s+", " ", " ".join(w["word"] for w in owned)).strip())
        wc = len(owned)
        wpm = round((wc / c["dur_s"]) * 60.0, 1) if c["dur_s"] > 0 and wc else 0.0
        lead_pause = round(max(0.0, owned[0]["start"] - st), 2) if owned else round(c["dur_s"], 2)
        c["text"] = text
        c["word_count"] = wc
        c["wpm"] = wpm
        c["leading_pause_s"] = lead_pause
        c["beat_role"] = tag_beat_role(st, en, total_s, text)
        c["camera_and_action"] = "[watch original + fill]"
    return cuts


def wrap_text(draw: Any, text: str, font: Any, max_w: int, max_lines: int = 2) -> list[str]:
    if not text:
        return ["(silent / ambient)"]
    lines: list[str] = []
    cur = ""
    for w in text.split():
        cand = f"{cur} {w}".strip()
        bw = draw.textbbox((0, 0), cand, font=font)[2]
        if cur and bw > max_w:
            lines.append(cur)
            cur = w
            if len(lines) == max_lines - 1:
                break
        else:
            cur = cand
    rem = text[len(" ".join(lines)):].strip() if lines else cur
    if rem and len(lines) < max_lines:
        while rem and draw.textbbox((0, 0), rem, font=font)[2] > max_w and len(rem) > 4:
            rem = rem[:-4].rstrip() + "..."
        lines.append(rem)
    return lines or [text[:30]]


def build_shot_map(video: Path, cuts: list[dict[str, Any]], out_dir: Path, max_sheet_cuts: int = 36) -> dict[str, Any]:
    cuts_dir = out_dir / "cuts"
    cuts_dir.mkdir(parents=True, exist_ok=True)
    for old in cuts_dir.glob("C*.jpg"):
        old.unlink()

    tile_w, tile_h = 260, 400
    f_head = load_font(15, bold=True)
    f_body = load_font(13, bold=False)
    tiles: list[Any] = []
    mid_paths: list[Path] = []

    for c in cuts:
        t_start = min(max(0.0, c["end_s"] - 0.04), c["start_s"] + min(0.12, c["dur_s"] * 0.25))
        t_mid = max(0.0, c["start_s"] + c["dur_s"] * 0.5)
        p_st = cuts_dir / f"{c['id']}_start.jpg"
        p_md = cuts_dir / f"{c['id']}_mid.jpg"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-ss", f"{t_start:.3f}", "-i", str(video), "-frames:v", "1", "-vf", "scale=360:-2", str(p_st)],
            check=False,
        )
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-ss", f"{t_mid:.3f}", "-i", str(video), "-frames:v", "1", "-vf", "scale=360:-2", str(p_md)],
            check=False,
        )
        c["frame_start"] = str(p_st.relative_to(out_dir)).replace("\\", "/")
        c["frame_mid"] = str(p_md.relative_to(out_dir)).replace("\\", "/")
        c["color_stats"] = frame_color_stats(p_md)

        if c["index"] > max_sheet_cuts or not p_md.exists():
            continue
        mid_paths.append(p_md)
        if not HAS_PIL:
            continue

        im = Image.open(p_md).convert("RGB")
        hdr_h, ftr_h = 30, 52
        pic_h = tile_h - hdr_h - ftr_h
        im.thumbnail((tile_w, pic_h), Image.Resampling.LANCZOS)
        tile = Image.new("RGB", (tile_w, tile_h), (18, 18, 22))
        tile.paste(im, ((tile_w - im.width) // 2, hdr_h + (pic_h - im.height) // 2))

        d = ImageDraw.Draw(tile)
        role_color = {
            "HOOK": (220, 68, 55),
            "LEAD": (230, 140, 35),
            "OFFER": (45, 160, 85),
            "OFFER_CLOSE": (45, 160, 85),
            "CTA": (45, 160, 85),
        }.get(c["beat_role"], (35, 39, 48))
        d.rectangle([0, 0, tile_w, hdr_h], fill=role_color)
        d.text(
            (8, 6),
            f"{c['id']} | {c['start_s']:.1f}-{c['end_s']:.1f}s ({c['dur_s']:.1f}s) | {c['word_count']}w",
            font=f_head,
            fill=(255, 255, 255),
        )
        d.rectangle([0, tile_h - ftr_h, tile_w, tile_h], fill=(12, 12, 16))
        ty = tile_h - ftr_h + 7
        for ln in wrap_text(d, c["text"], f_body, tile_w - 14, max_lines=2):
            d.text((7, ty), ln, font=f_body, fill=(235, 235, 240))
            ty += 19
        tiles.append(tile)

    sheet_path = out_dir / "SHOT_MAP_SHEET.jpg"
    if HAS_PIL and tiles:
        cols = min(6, max(1, len(tiles)))
        rows = math.ceil(len(tiles) / cols)
        pad = 6
        sheet = Image.new("RGB", (cols * tile_w + (cols + 1) * pad, rows * tile_h + (rows + 1) * pad), (10, 10, 12))
        for i, t in enumerate(tiles):
            cx = pad + (i % cols) * (tile_w + pad)
            cy = pad + (i // cols) * (tile_h + pad)
            sheet.paste(t, (cx, cy))
        sheet.save(sheet_path, quality=88)
        sheet_mode = "pil_labeled"
    elif mid_paths:
        # Pure FFmpeg tile fallback when Pillow is not installed.
        cols = min(6, max(1, len(mid_paths)))
        rows = math.ceil(len(mid_paths) / cols)
        inputs: list[str] = []
        for mp in mid_paths:
            inputs.extend(["-i", str(mp)])
        filter_str = f"concat=n={len(mid_paths)}:v=1:a=0,scale=260:-2,tile={cols}x{rows}:padding=6:margin=6"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", filter_str, "-frames:v", "1", str(sheet_path)],
            check=False,
        )
        sheet_mode = "ffmpeg_tile_fallback"
    else:
        sheet_mode = "empty"

    return {
        "sheet_path": str(sheet_path),
        "sheet_mode": sheet_mode,
        "tiles_on_sheet": len(mid_paths),
        "total_cuts_extracted": len(cuts),
        "truncated": len(cuts) > max_sheet_cuts,
    }


def render_draft_md(bp: dict[str, Any]) -> str:
    src = bp["source"]
    med = bp["media"]
    aud = bp["audio"]
    pac = bp["pacing"]
    lines = [
        f"# 1:1 Swipe Dissection Draft - {clean_ascii_dashes(src.get('brand', src.get('id', 'Swipe')))}",
        "",
        "## 1. Source Signals & Pacing Summary",
        f"- **Source / Brand:** `{src.get('source', 'local')}` | **{clean_ascii_dashes(src.get('brand', 'Local Video'))}** | Rank: `{src.get('rank', 'Unverified')}` | Reuse: `{src.get('reuse', 'Unverified')}` | Age: `{src.get('ageDays', src.get('age', 'Unverified'))}`",
        f"- **SHA-256:** `{bp['sha256'][:16]}...` | **Transcript:** `{bp.get('transcript_status', 'unknown')}`",
        f"- **Format:** `{med['aspect']}` @ `{med['fps']} fps` | Duration: **`{med['duration_s']:.2f}s`** | Audio: `{aud['mean_db']} dB` mean / `{aud['max_db']} dB` max (`{aud['music_bed_hint']}`, `{aud['silence_count']}` pauses >= 0.45s)",
        f"- **Cut Rhythm:** **`{pac['total_cuts']}` cuts** | Avg cut: **`{pac['avg_cut_s']:.2f}s`** | Pace: **`{pac['cuts_per_min']:.1f}` cuts/min** | First-5s cuts: **`{pac['hook_cuts_0_5s']}`**",
        f"- **Speech Rhythm:** **`{pac['total_words']}` words** | Overall **`{pac['overall_wpm']:.0f}` WPM** | Shot map: `SHOT_MAP_SHEET.jpg` ({bp['shot_map']['tiles_on_sheet']}/{pac['total_cuts']} cuts shown)",
        "",
        "## 2. Cut-by-Cut Reference Table",
        "| Cut | Role | Time (Dur) | Words / WPM | Luma / RGB | Spoken Line | Camera / Action |",
        "| :--- | :--- | :---: | :---: | :---: | :--- | :--- |",
    ]
    for c in bp["cuts"]:
        orig = clean_ascii_dashes(c["text"]).replace("|", "/") if c["text"] else "(silent / action)"
        cs = c.get("color_stats") or {}
        col_lbl = f"Y={cs.get('yavg')} {cs.get('hex')}" if cs.get("yavg") is not None else "n/a"
        sub_tag = f" ({c['split_from']})" if c.get("split_from") else ""
        lines.append(
            f"| `{c['id']}`{sub_tag} | `{c['beat_role']}` | `{c['start_s']:.1f}-{c['end_s']:.1f}s` (`{c['dur_s']:.1f}s`) | `{c['word_count']}w` / `{c['wpm']:.0f}` | `{col_lbl}` | {orig} | {c['camera_and_action']} |"
        )
    lines.append("")
    return "\n".join(lines)


def cmd_dissect(args: argparse.Namespace) -> int:
    video = Path(args.video).resolve()
    if not video.exists():
        raise FileNotFoundError(f"Video file not found: {video}")
    out_dir = Path(args.out_dir).resolve() if args.out_dir else video.parent / "dissection"
    out_dir.mkdir(parents=True, exist_ok=True)

    meta: dict[str, Any] = {"id": video.stem, "source": "local_file", "brand": video.stem}
    if args.source_json:
        sp = Path(args.source_json).resolve()
        if sp.exists():
            loaded = json.loads(sp.read_text(encoding="utf-8-sig"))
            if isinstance(loaded, dict):
                meta.update(loaded)

    media = probe_media(video)
    sha = sha256_file(video)
    audio = analyze_audio(video, media["has_audio"])
    cuts = detect_cuts(video, media["duration_s"], scene_thresh=args.scene_thresh, min_cut_s=args.min_cut_s)
    raw_cut_count = len(cuts)
    if args.interval and args.interval > 0:
        cuts = subdivide_long_cuts(cuts, max_cut_s=max(args.interval + 0.5, 4.5), target_interval_s=args.interval)

    words, transcript_status = transcribe_words_cached(
        video,
        out_dir / "words.json",
        media["has_audio"],
        model_name=args.whisper_model,
        skip_whisper=bool(args.skip_whisper),
    )
    cuts = align_words_to_cuts(cuts, words, media["duration_s"])
    shot_map = build_shot_map(video, cuts, out_dir, max_sheet_cuts=args.max_sheet_cuts)

    tot_words = sum(c["word_count"] for c in cuts)
    dur_s = max(0.01, media["duration_s"])
    pacing = {
        "raw_scene_cuts": raw_cut_count,
        "total_cuts": len(cuts),
        "avg_cut_s": round(dur_s / max(1, len(cuts)), 2),
        "cuts_per_min": round((len(cuts) / dur_s) * 60.0, 1),
        "hook_cuts_0_5s": sum(1 for c in cuts if c["start_s"] < 5.0),
        "total_words": tot_words,
        "overall_wpm": round((tot_words / dur_s) * 60.0, 1),
        "scene_thresh": args.scene_thresh,
        "subdivide_interval_s": args.interval,
    }
    bp = {
        "schemaVersion": "2.0",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "video_path": str(video),
        "sha256": sha,
        "transcript_status": transcript_status,
        "source": meta,
        "media": media,
        "audio": audio,
        "pacing": pacing,
        "shot_map": shot_map,
        "cuts": cuts,
    }
    bp_json = out_dir / "blueprint.json"
    draft_md = out_dir / "DISSECTION_DRAFT.md"
    bp_json.write_text(json.dumps(bp, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    draft_md.write_text(render_draft_md(bp), encoding="utf-8")
    print(json.dumps({
        "ok": True,
        "cuts": len(cuts),
        "avg_cut_s": pacing["avg_cut_s"],
        "words": tot_words,
        "transcript_status": transcript_status,
        "sheet_mode": shot_map["sheet_mode"],
        "blueprint_json": str(bp_json),
        "shot_map_sheet": shot_map["sheet_path"],
        "draft_md": str(draft_md),
    }, indent=2))
    return 0


def cmd_init_swap(args: argparse.Namespace) -> int:
    bp_path = Path(args.blueprint).resolve()
    if not bp_path.exists():
        raise FileNotFoundError(f"Blueprint not found: {bp_path}")
    bp = json.loads(bp_path.read_text(encoding="utf-8"))
    out_md = Path(args.out).resolve()
    out_md.parent.mkdir(parents=True, exist_ok=True)
    slug = args.slug or out_md.parent.name
    swipe_src_path = out_md.parent / "SWIPE_SOURCE.json"
    swipe_src_path.write_text(json.dumps({
        "slug": slug,
        "source": bp["source"].get("source"),
        "brand": bp["source"].get("brand"),
        "blueprint_path": str(bp_path),
        "learning_doc_path": args.learning_doc or None,
        "video_sha256": bp["sha256"],
        "original_duration_s": bp["media"]["duration_s"],
        "target_cuts": bp["pacing"]["total_cuts"],
        "target_words": bp["pacing"]["total_words"],
    }, indent=2) + "\n", encoding="utf-8")

    md = [
        f"# 1:1 Clone Plan - {clean_ascii_dashes(slug)}",
        "",
        "## Goal Lock",
        f"- **Reference Swipe:** {clean_ascii_dashes(bp['source'].get('brand', slug))} (`{bp['source'].get('source', 'local')}`)",
        f"- **Learning Doc Source:** `{args.learning_doc or 'None attached'}`",
        "- **Target Buyer & Lived Moment:** Fill from verified learning doc before generating media.",
        "- **Core Belief Shift:** Old belief -> new belief grounded in verified receipts.",
        "- **Physical Proof Shown on Camera:** Repeat the swipe's core proof honestly with our real product.",
        "- **Offer & Spoken Close:** Exact bundle, guarantee, and natural spoken next step.",
        "",
        "## Pacing Locks",
        f"- Match original pacing: `{bp['media']['duration_s']:.1f}s`, `{bp['pacing']['total_cuts']}` cuts (avg `{bp['pacing']['avg_cut_s']:.1f}s`), ~`{bp['pacing']['total_words']}` words.",
        "- Natural everyday spoken tone. Zero brand theft, zero unverified claims, zero source footage reuse.",
        "",
        "## Cut-by-Cut 1:1 Clone Table",
        "| Cut | Role | Dur | Word Budget | Original Line | Adapted Line | Visual / Shot Direction |",
        "| :--- | :--- | :---: | :---: | :--- | :--- | :--- |",
    ]
    for c in bp["cuts"]:
        orig = clean_ascii_dashes(c["text"]).replace("|", "/") if c["text"] else "(silent)"
        md.append(f"| `{c['id']}` | `{c['beat_role']}` | `{c['dur_s']:.1f}s` | `~{c['word_count']}w` | {orig} | | |")
    md.append("")
    out_md.write_text("\n".join(md), encoding="utf-8")
    print(json.dumps({
        "ok": True,
        "swipe_source_json": str(swipe_src_path),
        "clone_plan_md": str(out_md),
        "cut_count": len(bp["cuts"]),
    }, indent=2))
    return 0


def cmd_catalog(args: argparse.Namespace) -> int:
    swipes_dir = Path(args.dir).resolve()
    if not swipes_dir.exists():
        raise FileNotFoundError(f"Swipes directory not found: {swipes_dir}")
    rows: list[dict[str, Any]] = []
    for child in sorted(swipes_dir.iterdir()):
        if not child.is_dir():
            continue
        sp = child / "source.json"
        if not sp.exists():
            continue
        try:
            meta = json.loads(sp.read_text(encoding="utf-8-sig"))
        except Exception:
            continue
        bp_p = child / "dissection" / "blueprint.json"
        dur = 0.0
        if bp_p.exists():
            try:
                dur = float(json.loads(bp_p.read_text(encoding="utf-8")).get("media", {}).get("duration_s") or 0.0)
            except Exception:
                dur = 0.0
        if dur and (dur < args.min_sec or dur > args.max_sec):
            continue
        reuse = parse_int(meta.get("reuse", 0))
        rank_pct = parse_rank_pct(meta.get("rank", 100))
        age_d = parse_age_days(meta.get("ageDays", meta.get("age", -1)))
        if args.lane == "evergreen" and (0 <= age_d < 30 and reuse < 5):
            continue
        if args.lane == "fresh" and (age_d < 0 or age_d > 21):
            continue
        score = round(
            (reuse * 2.0)
            + max(0.0, 25.0 - rank_pct * 0.5)
            + (15.0 if age_d >= 60 else (8.0 if age_d >= 30 else 0.0))
            + (5.0 if meta.get("transferabilityPass") is True else 0.0),
            1,
        )
        rows.append({
            "slug": child.name,
            "brand": clean_ascii_dashes(meta.get("brand", child.name)),
            "source": meta.get("source", "trendtrack"),
            "duration_s": round(dur, 1),
            "age_d": age_d,
            "reuse": reuse,
            "rank_pct": rank_pct,
            "score": score,
        })
    if args.lane == "fresh":
        rows.sort(key=lambda x: (x["age_d"], -x["reuse"], x["rank_pct"]))
    else:
        rows.sort(key=lambda x: (-x["score"], -x["reuse"], x["rank_pct"]))
    top = rows[: args.top]
    if args.json:
        print(json.dumps({"lane": args.lane, "matched": len(rows), "items": top}, indent=2))
        return 0
    print(f"CATALOG lane={args.lane} matched={len(rows)} showing={len(top)}")
    print(f"{'SLUG':<28} {'DUR':>6} {'AGE':>5} {'REUSE':>5} {'RANK%':>6} {'SCORE':>6}  BRAND")
    for x in top:
        age_lbl = f"{x['age_d']}d" if x["age_d"] >= 0 else "?"
        print(f"{x['slug'][:28]:<28} {x['duration_s']:5.1f}s {age_lbl:>5} {x['reuse']:5d} {x['rank_pct']:5.1f}% {x['score']:6.1f}  {x['brand'][:40]}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Store-agnostic TrendTrack Swipe Dissector")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_dis = sub.add_parser("dissect", help="Forensically dissect a local MP4 swipe")
    p_dis.add_argument("video", help="Path to local .mp4 file")
    p_dis.add_argument("--source-json", default=None, help="Optional source.json metadata path")
    p_dis.add_argument("--out-dir", default=None, help="Output dissection directory")
    p_dis.add_argument("--scene-thresh", type=float, default=0.12)
    p_dis.add_argument("--min-cut-s", type=float, default=0.50)
    p_dis.add_argument("--interval", type=float, default=0.0, help="Subdivide continuous shots longer than max_cut_s")
    p_dis.add_argument("--max-sheet-cuts", type=int, default=36)
    p_dis.add_argument("--whisper-model", default="small.en")
    p_dis.add_argument("--skip-whisper", action="store_true")
    p_dis.set_defaults(func=cmd_dissect)

    p_swp = sub.add_parser("init-swap", help="Scaffold CLONE_1TO1_PLAN.md from blueprint.json")
    p_swp.add_argument("blueprint", help="Path to dissection/blueprint.json")
    p_swp.add_argument("--out", required=True, help="Output CLONE_1TO1_PLAN.md path")
    p_swp.add_argument("--learning-doc", default=None, help="Optional LEARNING_DOC.md path")
    p_swp.add_argument("--slug", default=None, help="Optional swipe slug label")
    p_swp.set_defaults(func=cmd_init_swap)

    p_cat = sub.add_parser("catalog", help="Rank saved swipes by Evergreen vs Fresh Breakout signals")
    p_cat.add_argument("--dir", required=True, help="Directory holding <slug>/source.json folders")
    p_cat.add_argument("--lane", choices=["evergreen", "fresh", "all"], default="evergreen")
    p_cat.add_argument("--min-sec", type=float, default=0.0)
    p_cat.add_argument("--max-sec", type=float, default=600.0)
    p_cat.add_argument("--top", type=int, default=15)
    p_cat.add_argument("--json", action="store_true")
    p_cat.set_defaults(func=cmd_catalog)

    args = ap.parse_args()
    return int(args.func(args))


if __name__ == "__main__":
    raise SystemExit(main())
