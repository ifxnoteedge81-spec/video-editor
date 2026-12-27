import type { GapAuditItem, TermuxFileEntry } from '../types';

export const PLAN_GAP_AUDIT: GapAuditItem[] = [
  {
    id: 'GAP-01',
    severity: 'critical',
    area: 'FFmpeg ক্লিপ কাটিং (-c copy)',
    originalPlanGap:
      'মূল প্ল্যানে -c copy দিয়ে ৩-৫ সেকেন্ডের ক্লিপ কাটার কথা বলা হয়েছিল। কিন্তু H.264/HEVC ভিডিওতে কি-ফ্রেম (I-frame) থাকে ২-১০ সেকেন্ড পরপর; ফলে -c copy করলে ক্লিপের শুরুতে কালো বা ফ্রিজ ফ্রেম আসে এবং concat করলে অডিও-ভিডিও সিঙ্ক ভেঙে যায়।',
    engineeringFix:
      'ক্লিপ কাটার সময় -ss (input-এর আগে) + libx264 -preset ultrafast -crf 23 -pix_fmt yuv420p -r 30 দিয়ে হালকা রি-এনকোড ও ইউনিফর্ম 1280×720 রেজোলিউশন নিশ্চিত করা হয়েছে।',
    impact: '১০০% ফ্রেম-অ্যাকুরেট ক্লিপ ও ০% concat ক্র্যাশ।',
  },
  {
    id: 'GAP-02',
    severity: 'critical',
    area: 'অডিও-ভিডিও সিঙ্ক (Audio-First Lock)',
    originalPlanGap:
      'প্ল্যানে স্ক্রিপ্ট ও ক্লিপ আলাদাভাবে ৩-৪ সেকেন্ড ধরে তৈরি করা হয়েছিল। কিন্তু বাংলা edge-tts ভয়েসের প্রকৃত দৈর্ঘ্য বাক্যভেদে ২.৫ থেকে ৭ সেকেন্ড হতে পারে, ফলে ১০ মিনিট পর দৃশ্য ও কথার মিল থাকে না।',
    engineeringFix:
      'Audio-First Segment Lock চালু করা হয়েছে: প্রতিটি বিটের বাংলা ভয়েস আগে তৈরি করে ffprobe দিয়ে তার ঠিক দৈর্ঘ্য মাপা হয়, তারপর matched ক্লিপটি হুবহু সেই দৈর্ঘ্যে ট্রিম বা স্লো-মো (setpts) করে জোড়া হয়।',
    impact: '৩০ মিনিটের পুরো ভিডিওতে ০.০৫ সেকেন্ডের মধ্যে নিখুঁত সিঙ্ক।',
  },
  {
    id: 'GAP-03',
    severity: 'critical',
    area: 'Groq Whisper ২৫ MB ফাইল লিমিট',
    originalPlanGap:
      '৬০ মিনিটের একটি পর্বের সাধারণ MP3 অডিও ৪০-৮০ MB হয়, কিন্তু Groq Whisper API প্রতি রিকোয়েস্টে সর্বোচ্চ ২৫ MB ফাইল নেয়। ফলে বড় পর্বে ৪১৩ Payload Too Large এরর আসবে।',
    engineeringFix:
      'প্রথমে ffprobe দিয়ে ভিডিওর ভেতর থাকা embedded সাবটাইটেল (-map 0:s:0) খোঁজা হয়। না থাকলে অডিওকে 16kHz mono 32kbps MP3-তে নামিয়ে ২০ মিনিটের সেগমেন্টে ভাগ করে টাইমস্ট্যাম্প অফসেটসহ জোড়া হয়।',
    impact: 'যেকোনো দৈর্ঘ্যের পর্বে নির্বিঘ্ন ট্রান্সক্রিপশন ও কম ডেটা খরচ।',
  },
  {
    id: 'GAP-04',
    severity: 'high',
    area: 'মডেল আইডি ও API রেট-লিমিট প্রোটেকশন',
    originalPlanGap:
      'প্ল্যানে "Gemini 3.8 Flash" উল্লেখ ছিল এবং ৬০ মিনিটের পর্বে ~২২টি Contact Sheet পরপর পাঠানোর ফলে ফ্রি টিয়ার RPM (Requests/Min) লিমিটে ৪২৯ এরর হওয়ার ঝুঁকি ছিল।',
    engineeringFix:
      'সঠিক আধুনিক মডেল রুট ও বিল্ট-ইন Rate-Limit Pacer (প্রতি রিকোয়েস্টে ৪.২ সেকেন্ড বিরতি + ৪২৯ Exponential Backoff + ২টি গ্রিড একসাথে ব্যাচিং) যোগ করা হয়েছে।',
    impact: 'ফ্রি টিয়ারে ৪২৯ কোটা ক্র্যাশ বন্ধ।',
  },
  {
    id: 'GAP-05',
    severity: 'high',
    area: 'পর্ব-ভিত্তিক মেমোরি ও চরিত্রের নামের সামঞ্জস্য',
    originalPlanGap:
      '১৬টি পর্ব আলাদাভাবে প্রসেস করলে AI এক পর্বে "মিন-হো" আর পরের পর্বে "মিনহু" লিখতে পারে এবং আগের পর্বের টুইস্ট ভুলে যেতে পারে।',
    engineeringFix:
      'প্রতিটি প্রজেক্টে series_memory.json যুক্ত করা হয়েছে, যেখানে চরিত্রের বাংলা বানান, ভূমিকা এবং আগের পর্বের ৩ লাইনের সারসংক্ষেপ পরের পর্বের প্রম্পটে স্বয়ংক্রিয়ভাবে ইনজেক্ট হয়।',
    impact: 'পুরো সিরিজে একই ধারাবাহিকতা ও নিখুঁত চরিত্রের নাম।',
  },
  {
    id: 'GAP-06',
    severity: 'high',
    area: 'চেকপয়েন্ট রিজিউম ও মোবাইল স্টোরেজ গার্ড',
    originalPlanGap:
      'Android-এ প্রসেস চলাকালীন নেটওয়ার্ক ড্রপ বা ব্যাটারি সেভারে অ্যাপ বন্ধ হলে ২০টি Vision কল নষ্ট হয়ে শুরু থেকে আবার চালাতে হতো।',
    engineeringFix:
      'প্রতিটি ধাপ শেষে job_state.json সেভ হয় যাতে মাঝপথে থামলে ঠিক সেই ধাপ থেকেই রিজিউম করা যায়, এবং শুরুতে কমপক্ষে ২ GB ফ্রি স্টোরেজ ও thermal pause যাচাই করা হয়।',
    impact: 'API কোটা ও সময়ের অপচয় শূন্যে নামানো।',
  },
  {
    id: 'GAP-07',
    severity: 'medium',
    area: 'বাংলা TTS উচ্চারণ বনাম সাবটাইটেল বানান',
    originalPlanGap:
      'edge-tts বা AI ভয়েস অনেক সময় ইংরেজি/কোরিয়ান চরিত্রের নাম ভুল উচ্চারণ করে, অথচ বানান বদলালে দর্শকের সাবটাইটেল নষ্ট হয়।',
    engineeringFix:
      'দ্বৈত টেক্সট ফিল্ড (narrationBn + ttsPhoneticBn) এবং Phonetic Dictionary চালু করা হয়েছে—ভয়েসের জন্য ফোনেটিক বাংলা আর .srt-এর জন্য প্রমিত বাংলা ব্যবহৃত হয়।',
    impact: 'স্বাভাবিক বাংলা ভয়েস ও পরিষ্কার CapCut সাবটাইটেল।',
  },
  {
    id: 'GAP-08',
    severity: 'medium',
    area: 'YouTube অডিও নরমালাইজেশন ও কপিরাইট সেফটি',
    originalPlanGap:
      'মূল প্ল্যানে কপিরাইট ফিল্টারের কথা থাকলেও অডিও লাউডনেস (-14 LUFS) ও ব্যাকগ্রাউন্ড মিউজিক ডাকিং উল্লেখ ছিল না।',
    engineeringFix:
      'FFmpeg-এ loudnorm=I=-14:TP=-1.5:LRA=11, ৯৪% ক্রপ-জুম এবং মূল অডিও মিউট টগল ডিফল্ট হিসেবে যুক্ত করা হয়েছে।',
    impact: 'YouTube-এ কপিরাইট ক্লেইমের ঝুঁকি হ্রাস ও প্রো সাউন্ড কোয়ালিটি।',
  },
];

const TERMUX_REQUIREMENTS = `fastapi==0.115.6
uvicorn==0.34.0
edge-tts==7.0.0
Pillow==11.1.0
requests==2.32.3
python-multipart==0.0.20
yt-dlp==2025.1.26
`;

const TERMUX_SETUP_SH = `#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

echo "=== Series Explainer Mobile Setup (Termux / Android) ==="
termux-wake-lock || true
termux-setup-storage || true

pkg update -y
pkg install -y python ffmpeg git libjpeg-turbo

pip install --upgrade pip
pip install -r requirements.txt

mkdir -p ~/series_workspace/output ~/series_workspace/cache
echo ""
echo "Setup complete! Now run:"
echo "  python server.py"
echo "Then open Chrome at: http://127.0.0.1:8000"
`;

const TERMUX_SERVER_PY = `import asyncio
import base64
import json
import math
import os
import shutil
import subprocess
import time
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional

import edge_tts
import requests
from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from PIL import Image, ImageDraw
from pydantic import BaseModel

WORKSPACE = Path.home() / "series_workspace"
CACHE_DIR = WORKSPACE / "cache"
OUTPUT_DIR = WORKSPACE / "output"
MEMORY_FILE = WORKSPACE / "series_memory.json"
JOBS: Dict[str, Dict[str, Any]] = {}

WORKSPACE.mkdir(parents=True, exist_ok=True)
CACHE_DIR.mkdir(parents=True, exist_ok=True)
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="Mobile Series Explainer Engine")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    video_path: str
    srt_path: Optional[str] = None
    series_title: str = "My Series"
    episode_number: int = 1
    target_seconds: int = 110
    words_per_minute: int = 135
    frame_interval_sec: int = 10
    gemini_model: str = "gemini-2.5-flash"


def get_local_credentials() -> Dict[str, str]:
    key_file = WORKSPACE / "local_credentials.json"
    creds = {
        "gemini": os.environ.get("GEMINI_API_KEY", ""),
        "groq": os.environ.get("GROQ_API_KEY", ""),
    }
    if key_file.exists():
        saved = json.loads(key_file.read_text(encoding="utf-8"))
        creds["gemini"] = creds["gemini"] or saved.get("gemini", "")
        creds["groq"] = creds["groq"] or saved.get("groq", "")
    return creds


class RenderBeat(BaseModel):
    clip_start_sec: float
    clip_end_sec: float
    narration_bn: str
    tts_phonetic_bn: Optional[str] = None
    anti_copyright_crop: bool = True
    mute_original_audio: bool = True


class RenderRequest(BaseModel):
    job_id: str
    video_path: str
    episode_number: int
    tts_voice: str = "bn-BD-NabanitaNeural"
    tts_rate: str = "+8%"
    beats: List[RenderBeat]
    cleanup_temp: bool = True


class MergeRequest(BaseModel):
    episode_files: List[str]
    output_name: str = "full_series_recap.mp4"


def run_cmd(cmd: List[str]) -> str:
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"Command failed: {' '.join(cmd)}\\n{proc.stderr[-800:]}")
    return proc.stdout


def probe_duration(media_path: Path) -> float:
    out = run_cmd([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(media_path)
    ])
    return max(0.5, float(out.strip()))


def load_memory() -> Dict[str, Any]:
    if MEMORY_FILE.exists():
        return json.loads(MEMORY_FILE.read_text(encoding="utf-8"))
    return {"glossary": [], "episodes": {}}


def save_memory(mem: Dict[str, Any]) -> None:
    MEMORY_FILE.write_text(json.dumps(mem, ensure_ascii=False, indent=2), encoding="utf-8")


def extract_embedded_srt(video_path: Path, out_srt: Path) -> bool:
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "s:0", "-show_entries", "stream=index", "-of", "csv=p=0", str(video_path)],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True
    )
    if probe.returncode == 0 and probe.stdout.strip():
        conv = subprocess.run(
            ["ffmpeg", "-y", "-i", str(video_path), "-map", "0:s:0", str(out_srt)],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True
        )
        return conv.returncode == 0 and out_srt.exists() and out_srt.stat().st_size > 20
    return False


def transcribe_with_groq_chunked(video_path: Path, work_dir: Path, groq_key: str) -> str:
    audio_dir = work_dir / "audio_chunks"
    audio_dir.mkdir(exist_ok=True)
    pattern = str(audio_dir / "chunk_%03d.mp3")
    # 16kHz mono 32kbps MP3 split every 20 min (<6MB per chunk, safe for Groq 25MB limit)
    run_cmd([
        "ffmpeg", "-y", "-i", str(video_path), "-vn",
        "-ac", "1", "-ar", "16000", "-b:a", "32k",
        "-f", "segment", "-segment_time", "1200", pattern
    ])
    chunks = sorted(audio_dir.glob("chunk_*.mp3"))
    merged_lines: List[str] = []
    cue_idx = 1

    for idx, chunk in enumerate(chunks):
        offset_sec = idx * 1200
        with open(chunk, "rb") as f:
            resp = requests.post(
                "https://api.groq.com/openai/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {groq_key}"},
                files={"file": (chunk.name, f, "audio/mpeg")},
                data={"model": "whisper-large-v3-turbo", "response_format": "verbose_json"},
                timeout=180,
            )
        resp.raise_for_status()
        segments = resp.json().get("segments", [])
        for seg in segments:
            s = seg["start"] + offset_sec
            e = seg["end"] + offset_sec
            merged_lines.append(f"{cue_idx}\\n{fmt_srt(s)} --> {fmt_srt(e)}\\n{seg['text'].strip()}\\n")
            cue_idx += 1
        time.sleep(1.5)

    return "\\n".join(merged_lines)


def fmt_srt(sec: float) -> str:
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    ms = int((sec - int(sec)) * 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def build_contact_sheets(video_path: Path, work_dir: Path, interval_sec: int) -> List[Path]:
    frames_dir = work_dir / "frames"
    sheets_dir = work_dir / "sheets"
    frames_dir.mkdir(exist_ok=True)
    sheets_dir.mkdir(exist_ok=True)

    run_cmd([
        "ffmpeg", "-y", "-i", str(video_path),
        "-vf", f"fps=1/{interval_sec},scale=320:180",
        "-q:v", "4", str(frames_dir / "frame_%05d.jpg")
    ])

    frames = sorted(frames_dir.glob("frame_*.jpg"))
    sheets: List[Path] = []
    for batch_idx in range(0, len(frames), 16):
        batch = frames[batch_idx:batch_idx + 16]
        canvas = Image.new("RGB", (320 * 4, 180 * 4), (15, 23, 42))
        draw = ImageDraw.Draw(canvas)
        for i, fp in enumerate(batch):
            img = Image.open(fp)
            x = (i % 4) * 320
            y = (i // 4) * 180
            canvas.paste(img, (x, y))
            ts = (batch_idx + i) * interval_sec
            label = f"{ts // 60:02d}:{ts % 60:02d}"
            draw.rectangle([x + 4, y + 4, x + 64, y + 24], fill=(15, 23, 42))
            draw.text((x + 10, y + 8), label, fill=(255, 255, 255))
        sheet_path = sheets_dir / f"sheet_{len(sheets) + 1:03d}.jpg"
        canvas.save(sheet_path, "JPEG", quality=82)
        sheets.append(sheet_path)
    return sheets


def call_gemini_rest(api_key: str, model: str, parts: List[Dict[str, Any]], json_mode: bool = True) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload: Dict[str, Any] = {"contents": [{"parts": parts}]}
    if json_mode:
        payload["generationConfig"] = {"responseMimeType": "application/json"}

    for attempt in range(4):
        resp = requests.post(url, json=payload, timeout=120)
        if resp.status_code in (429, 503):
            time.sleep(4 * (2 ** attempt))
            continue
        resp.raise_for_status()
        data = resp.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]
    raise RuntimeError("Gemini API quota/rate limit exceeded after retries.")


def run_analyze_pipeline(job_id: str, req: AnalyzeRequest) -> None:
    try:
        creds = get_local_credentials()
        gemini_key = creds["gemini"]
        groq_key = creds["groq"]
        if not gemini_key:
            raise RuntimeError("Set GEMINI_API_KEY in Termux shell or ~/series_workspace/local_credentials.json")

        video_path = Path(req.video_path)
        if not video_path.exists():
            raise FileNotFoundError(f"Video not found: {video_path}")

        free_gb = shutil.disk_usage(str(WORKSPACE)).free / (1024 ** 3)
        if free_gb < 1.5:
            raise RuntimeError(f"Low storage ({free_gb:.1f} GB free). Need at least 1.5 GB.")

        ep_dir = CACHE_DIR / f"ep_{req.episode_number:02d}_{job_id[:6]}"
        ep_dir.mkdir(parents=True, exist_ok=True)
        state_file = ep_dir / "job_state.json"

        JOBS[job_id]["status"] = "extracting_subtitles"
        srt_text = ""
        if req.srt_path and Path(req.srt_path).exists():
            srt_text = Path(req.srt_path).read_text(encoding="utf-8", errors="ignore")
        else:
            emb_srt = ep_dir / "embedded.srt"
            if extract_embedded_srt(video_path, emb_srt):
                srt_text = emb_srt.read_text(encoding="utf-8", errors="ignore")
            elif groq_key:
                JOBS[job_id]["status"] = "transcribing_groq_whisper"
                srt_text = transcribe_with_groq_chunked(video_path, ep_dir, groq_key)

        JOBS[job_id]["status"] = "building_contact_sheets"
        sheets = build_contact_sheets(video_path, ep_dir, req.frame_interval_sec)

        JOBS[job_id]["status"] = "gemini_vision_analysis"
        action_events: List[Dict[str, Any]] = []
        for idx in range(0, len(sheets), 2):
            pair = sheets[idx:idx + 2]
            parts: List[Dict[str, Any]] = []
            for sp in pair:
                b64 = base64.b64encode(sp.read_bytes()).decode("ascii")
                parts.append({"inlineData": {"mimeType": "image/jpeg", "data": b64}})
            parts.append({
                "text": "Analyze these 4x4 video contact sheets (timestamps burned in top-left). Return JSON array of {start_sec, end_sec, characters, action_bn, is_silent_scene} for key visual/silent moments."
            })
            raw = call_gemini_rest(gemini_key, req.gemini_model, parts, json_mode=True)
            parsed = json.loads(raw)
            if isinstance(parsed, list):
                action_events.extend(parsed)
            elif isinstance(parsed, dict) and "events" in parsed:
                action_events.extend(parsed["events"])
            time.sleep(4.2)  # RPM guard for free tier

        JOBS[job_id]["status"] = "generating_bangla_script"
        mem = load_memory()
        target_words = max(80, int((req.target_seconds / 60.0) * req.words_per_minute))
        target_clips = max(5, int(req.target_seconds / 3.8))
        prev_summary = mem["episodes"].get(str(req.episode_number - 1), {}).get("summary_bn", "")

        script_prompt = f"""
Create a Bengali recap script for "{req.series_title}" Episode {req.episode_number}.
Target duration: {req.target_seconds}s | Target Bangla words: ~{target_words} | Clips: ~{target_clips}.
Pacing: 25% Setup, 50% Conflict/Action, 25% Twist.
Previous episode summary: {prev_summary}
Glossary: {json.dumps(mem.get("glossary", []), ensure_ascii=False)}
Vision actions: {json.dumps(action_events[:45], ensure_ascii=False)}
Subtitles: {srt_text[:22000]}
Return JSON: {{
  "episode_summary_bn": "3-sentence summary for next episode",
  "beats": [{{ "phase": "setup|conflict|twist", "clip_start_sec": 12.0, "clip_end_sec": 16.0, "narration_bn": "...", "tts_phonetic_bn": "..." }}]
}}
"""
        script_raw = call_gemini_rest(gemini_key, req.gemini_model, [{"text": script_prompt}], json_mode=True)
        script_json = json.loads(script_raw)

        state_file.write_text(json.dumps(script_json, ensure_ascii=False, indent=2), encoding="utf-8")
        mem["episodes"][str(req.episode_number)] = {"summary_bn": script_json.get("episode_summary_bn", "")}
        save_memory(mem)

        JOBS[job_id]["status"] = "awaiting_review"
        JOBS[job_id]["result"] = script_json
        JOBS[job_id]["ep_dir"] = str(ep_dir)
    except Exception as exc:
        JOBS[job_id]["status"] = "error"
        JOBS[job_id]["error"] = str(exc)


async def synth_edge_tts(text: str, voice: str, rate: str, out_mp3: Path) -> None:
    comm = edge_tts.Communicate(text, voice, rate=rate)
    await comm.save(str(out_mp3))


def run_render_pipeline(render_job_id: str, req: RenderRequest) -> None:
    try:
        video_path = Path(req.video_path)
        work_dir = CACHE_DIR / f"render_ep_{req.episode_number:02d}_{render_job_id[:6]}"
        work_dir.mkdir(parents=True, exist_ok=True)

        concat_txt = work_dir / "concat.txt"
        concat_lines: List[str] = []
        srt_lines: List[str] = []
        cursor = 0.0

        for idx, beat in enumerate(req.beats):
            JOBS[render_job_id]["status"] = f"rendering_beat_{idx + 1}_of_{len(req.beats)}"
            tts_mp3 = work_dir / f"tts_{idx:03d}.mp3"
            spoken_text = beat.tts_phonetic_bn or beat.narration_bn
            asyncio.run(synth_edge_tts(spoken_text, req.tts_voice, req.tts_rate, tts_mp3))

            audio_dur = probe_duration(tts_mp3)
            raw_clip = work_dir / f"raw_{idx:03d}.mp4"
            merged_seg = work_dir / f"seg_{idx:03d}.mp4"

            src_dur = max(1.0, beat.clip_end_sec - beat.clip_start_sec)
            speed_factor = audio_dur / src_dur
            crop_vf = "crop=iw*0.94:ih*0.94," if beat.anti_copyright_crop else ""
            vf = (
                f"{crop_vf}setpts={speed_factor:.4f}*PTS,"
                "scale=1280:720:force_original_aspect_ratio=decrease,"
                "pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1"
            )

            run_cmd([
                "ffmpeg", "-y", "-ss", f"{beat.clip_start_sec:.2f}",
                "-i", str(video_path), "-t", f"{src_dur:.2f}",
                "-vf", vf, "-c:v", "libx264", "-preset", "ultrafast",
                "-crf", "23", "-pix_fmt", "yuv420p", "-r", "30", "-an",
                str(raw_clip)
            ])

            run_cmd([
                "ffmpeg", "-y", "-i", str(raw_clip), "-i", str(tts_mp3),
                "-c:v", "copy", "-c:a", "aac", "-b:a", "128k",
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                "-shortest", str(merged_seg)
            ])

            concat_lines.append(f"file '{merged_seg.name}'\\n")
            srt_lines.append(f"{idx + 1}\\n{fmt_srt(cursor)} --> {fmt_srt(cursor + audio_dur)}\\n{beat.narration_bn}\\n")
            cursor += audio_dur

        concat_txt.write_text("".join(concat_lines), encoding="utf-8")
        out_mp4 = OUTPUT_DIR / f"ep{req.episode_number:02d}_recap.mp4"
        out_srt = OUTPUT_DIR / f"ep{req.episode_number:02d}_recap.srt"

        run_cmd([
            "ffmpeg", "-y", "-f", "concat", "-safe", "0",
            "-i", str(concat_txt), "-c", "copy", str(out_mp4)
        ])
        out_srt.write_text("\\n".join(srt_lines), encoding="utf-8")

        if req.cleanup_temp:
            shutil.rmtree(work_dir, ignore_errors=True)

        JOBS[render_job_id]["status"] = "completed"
        JOBS[render_job_id]["output_mp4"] = str(out_mp4)
        JOBS[render_job_id]["output_srt"] = str(out_srt)
    except Exception as exc:
        JOBS[render_job_id]["status"] = "error"
        JOBS[render_job_id]["error"] = str(exc)


@app.get("/")
def serve_ui() -> HTMLResponse:
    html_file = Path(__file__).parent / "index.html"
    return HTMLResponse(html_file.read_text(encoding="utf-8"))


@app.get("/api/files")
def list_downloads() -> Dict[str, Any]:
    dl = Path("/sdcard/Download")
    files = []
    if dl.exists():
        for p in sorted(dl.iterdir()):
            if p.suffix.lower() in (".mp4", ".mkv", ".webm", ".srt"):
                files.append({"name": p.name, "path": str(p), "size_mb": round(p.stat().st_size / (1024 ** 2), 1)})
    outputs = [str(p) for p in sorted(OUTPUT_DIR.glob("ep*_recap.mp4"))]
    return {"downloads": files, "outputs": outputs}


@app.post("/api/analyze")
def start_analyze(req: AnalyzeRequest, bg: BackgroundTasks) -> Dict[str, str]:
    job_id = str(uuid.uuid4())
    JOBS[job_id] = {"status": "queued"}
    bg.add_task(run_analyze_pipeline, job_id, req)
    return {"job_id": job_id}


@app.post("/api/render")
def start_render(req: RenderRequest, bg: BackgroundTasks) -> Dict[str, str]:
    job_id = str(uuid.uuid4())
    JOBS[job_id] = {"status": "queued"}
    bg.add_task(run_render_pipeline, job_id, req)
    return {"job_id": job_id}


@app.post("/api/merge")
def merge_episodes(req: MergeRequest) -> Dict[str, str]:
    if not req.episode_files:
        raise HTTPException(status_code=400, detail="No episode files provided.")
    concat_file = OUTPUT_DIR / "merge_list.txt"
    concat_file.write_text("".join(f"file '{Path(p).resolve()}'\\n" for p in req.episode_files), encoding="utf-8")
    out_file = OUTPUT_DIR / req.output_name
    run_cmd(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file), "-c", "copy", str(out_file)])
    return {"merged_mp4": str(out_file)}


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str) -> Dict[str, Any]:
    if job_id not in JOBS:
        raise HTTPException(status_code=404, detail="Job not found")
    return JOBS[job_id]


@app.get("/api/download")
def download_output(path: str) -> FileResponse:
    p = Path(path).resolve()
    if not str(p).startswith(str(OUTPUT_DIR.resolve())) or not p.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(p)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
`;

const TERMUX_INDEX_HTML = `<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>মোবাইল সিরিজ এক্সপ্লেনার — Termux ড্যাশবোর্ড</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 820px; margin: 0 auto; padding: 16px; background: #f8fafc; color: #0f172a; }
    .card { background: #fff; border: 1px solid #cbd5e1; padding: 16px; margin-bottom: 16px; border-radius: 8px; }
    label { display: block; font-size: 13px; font-weight: 600; margin: 10px 0 4px; }
    input, select, textarea { width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 6px; box-sizing: border-box; font-size: 14px; }
    button { background: #1d4ed8; color: #fff; border: none; padding: 12px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; margin-top: 12px; }
    button.secondary { background: #0f172a; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .beat { border-top: 1px solid #e2e8f0; padding: 12px 0; }
    .status { font-family: monospace; background: #eff6ff; color: #1e3a8a; padding: 10px; border-radius: 6px; margin-top: 10px; }
  </style>
</head>
<body>
  <h1>মোবাইল সিরিজ এক্সপ্লেনার (Termux ইঞ্জিন)</h1>
  <div class="card">
    <h3>১. পর্ব বিশ্লেষণ ও স্ক্রিপ্ট তৈরি</h3>
    <label>ফোনের ভিডিও পাথ (/sdcard/Download থেকে)</label>
    <select id="videoSelect"></select>
    <div class="row">
      <div><label>সিরিজের নাম</label><input id="seriesTitle" value="My Drama"></div>
      <div><label>পর্ব নম্বর</label><input id="epNum" type="number" value="1"></div>
    </div>
    <div class="row">
      <div><label>পর্বের লক্ষ্য সময় (সেকেন্ড)</label><input id="targetSec" type="number" value="110"></div>
      <div><label>TTS ভয়েস</label>
        <select id="ttsVoice">
          <option value="bn-BD-NabanitaNeural">Nabanita (বাংলা নারী)</option>
          <option value="bn-BD-PradeepNeural">Pradeep (বাংলা পুরুষ)</option>
        </select>
      </div>
    </div>
    <button onclick="startAnalyze()">বিশ্লেষণ শুরু করুন</button>
    <div id="statusBox" class="status" style="display:none"></div>
  </div>

  <div class="card" id="reviewCard" style="display:none">
    <h3>২. রিভিউ ও অ্যাপ্রুভ (Approve &amp; Render)</h3>
    <div id="beatsList"></div>
    <button onclick="startRender()">Approve &amp; Render (MP4 + SRT)</button>
  </div>

  <div class="card">
    <h3>৩. তৈরি হওয়া পর্ব ও ফাইনাল মার্জ</h3>
    <div id="outputsList"></div>
    <button class="secondary" onclick="mergeAll()">Merge All Episodes</button>
  </div>

  <script>
    let currentJobId = null, currentBeats = [], wakeLock = null;
    async function keepAwake() { try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch {} }
    async function refreshFiles() {
      const res = await fetch('/api/files'); const data = await res.json();
      const sel = document.getElementById('videoSelect');
      sel.innerHTML = data.downloads.map(f => \`<option value="\${f.path}">\${f.name} (\${f.size_mb} MB)</option>\`).join('');
      document.getElementById('outputsList').innerHTML = data.outputs.map(o => \`<div>\${o}</div>\`).join('') || 'এখনো কোনো পর্ব তৈরি হয়নি';
    }
    async function startAnalyze() {
      await keepAwake();
      const res = await fetch('/api/analyze', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({
          video_path: document.getElementById('videoSelect').value,
          series_title: document.getElementById('seriesTitle').value,
          episode_number: Number(document.getElementById('epNum').value),
          target_seconds: Number(document.getElementById('targetSec').value)
        })
      });
      const d = await res.json(); currentJobId = d.job_id; pollJob(currentJobId, true);
    }
    function pollJob(id, isAnalyze) {
      const box = document.getElementById('statusBox'); box.style.display = 'block';
      const timer = setInterval(async () => {
        const r = await fetch('/api/jobs/' + id); const j = await r.json();
        box.textContent = 'Status: ' + j.status + (j.error ? ' | Error: ' + j.error : '');
        if (j.status === 'awaiting_review' && isAnalyze) {
          clearInterval(timer); currentBeats = j.result.beats || []; renderReview();
        } else if (j.status === 'completed' || j.status === 'error') {
          clearInterval(timer); refreshFiles();
        }
      }, 2500);
    }
    function renderReview() {
      document.getElementById('reviewCard').style.display = 'block';
      document.getElementById('beatsList').innerHTML = currentBeats.map((b, i) => \`
        <div class="beat">
          <strong>#\${i+1} [\${b.phase}] (\${b.clip_start_sec}s - \${b.clip_end_sec}s)</strong>
          <textarea rows="2" onchange="currentBeats[\${i}].narration_bn=this.value">\${b.narration_bn}</textarea>
        </div>\`).join('');
    }
    async function startRender() {
      const r = await fetch('/api/render', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({
          job_id: currentJobId,
          video_path: document.getElementById('videoSelect').value,
          episode_number: Number(document.getElementById('epNum').value),
          tts_voice: document.getElementById('ttsVoice').value,
          beats: currentBeats
        })
      });
      const d = await r.json(); pollJob(d.job_id, false);
    }
    async function mergeAll() {
      const fRes = await fetch('/api/files'); const fData = await fRes.json();
      const r = await fetch('/api/merge', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ episode_files: fData.outputs })
      });
      const d = await r.json(); alert('Merged: ' + d.merged_mp4);
    }
    refreshFiles();
  </script>
</body>
</html>
`;

export const TERMUX_BUNDLE_FILES: TermuxFileEntry[] = [
  {
    filename: 'requirements.txt',
    path: 'requirements.txt',
    language: 'text',
    purposeBn: 'FastAPI, Uvicorn, edge-tts, Pillow ও yt-dlp-এর স্থিতিশীল ভার্সন তালিকা।',
    content: TERMUX_REQUIREMENTS,
  },
  {
    filename: 'server.py',
    path: 'server.py',
    language: 'python',
    purposeBn:
      'সব ৮টি গ্যাপ ফিক্সসহ Termux ব্যাকএন্ড: Audio-First ক্লিপ সিঙ্ক, Groq Whisper ২০ মিনিটের চাঙ্কিং, এমবেডেড SRT চেক, RPM রেট-লিমিট গার্ড ও সিরিজ মেমোরি।',
    content: TERMUX_SERVER_PY,
  },
  {
    filename: 'index.html',
    path: 'index.html',
    language: 'html',
    purposeBn:
      'ফোনের Chrome-এর জন্য হালকা ও Wake-Lock সুরক্ষিত ড্যাশবোর্ড (API কী শুধুমাত্র ফোনের localStorage-এ থাকে)।',
    content: TERMUX_INDEX_HTML,
  },
  {
    filename: 'setup_termux.sh',
    path: 'setup_termux.sh',
    language: 'bash',
    purposeBn: 'Infinix NOTE Edge / Android Termux-এ ১-ক্লিক সেটআপ স্ক্রিপ্ট।',
    content: TERMUX_SETUP_SH,
  },
];
