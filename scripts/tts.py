"""Tạo giọng đọc + mốc thời gian từng từ (cho phụ đề karaoke).

Ưu tiên ElevenLabs nếu có ELEVENLABS_API_KEY; lỗi (hết credit, mạng...) thì tự
quay về edge-tts để pipeline không chết.

Kiểm tra nhanh:  python -m doctest scripts/tts.py
"""
import asyncio
import base64
import json
import os
import sys
import urllib.request

EDGE_VOICE = "vi-VN-HoaiMyNeural"


def chars_to_words(chars, starts, ends):
    """Gộp mốc thời gian từng ký tự (ElevenLabs) thành từng từ.

    >>> chars_to_words(list("Xin chào"), [0,.1,.2,.3,.4,.5,.6,.7], [.1,.2,.3,.4,.5,.6,.7,.8])
    [{'word': 'Xin', 'start': 0, 'end': 0.3}, {'word': 'chào', 'start': 0.4, 'end': 0.8}]
    """
    words, cur = [], None
    for c, s, e in zip(chars, starts, ends):
        if c.isspace():
            cur = None
            continue
        if cur is None:
            cur = {"word": "", "start": round(s, 3), "end": 0}
            words.append(cur)
        cur["word"] += c
        cur["end"] = round(e, 3)
    return words


def elevenlabs_tts(text, output_file, api_key):
    # Mặc định: Sarah (giọng premade, gói Free gọi được qua API).
    # Vy (zwB61aWIjhEvaXX7RPAC, giọng Hà Nội) là giọng Voice Library -> 402 nếu chưa trả phí.
    voice = os.environ.get("ELEVENLABS_VOICE_ID") or "EXAVITQu4vr4xnSDxMaL"
    model = os.environ.get("ELEVENLABS_MODEL") or "eleven_flash_v2_5"
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps",
        data=json.dumps({"text": text, "model_id": model, "language_code": "vi"}).encode(),
        headers={"xi-api-key": api_key, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        data = json.load(r)
    with open(output_file, "wb") as f:
        f.write(base64.b64decode(data["audio_base64"]))
    a = data.get("alignment") or data.get("normalized_alignment") or {}
    return chars_to_words(
        a.get("characters", []),
        a.get("character_start_times_seconds", []),
        a.get("character_end_times_seconds", []),
    )


async def edge_tts_words(text, output_file):
    import edge_tts

    # edge-tts >= 7 mặc định chỉ gửi SentenceBoundary -> chia đều thời gian câu cho từng từ làm phụ đề trôi
    # lệch giọng (nhất là qua dấu phẩy). Xin WordBoundary để có mốc thật của từng từ.
    communicate = edge_tts.Communicate(text, EDGE_VOICE, rate="+5%", pitch="+0Hz", boundary="WordBoundary")
    word_boundaries = []
    sentence_boundaries = []

    with open(output_file, "wb") as file:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                file.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start_sec = chunk["offset"] / 10_000_000
                dur_sec = chunk["duration"] / 10_000_000
                word_boundaries.append({
                    "word": chunk["text"],
                    "start": round(start_sec, 3),
                    "end": round(start_sec + dur_sec, 3)
                })
            elif chunk["type"] == "SentenceBoundary":
                s_start = chunk["offset"] / 10_000_000
                s_dur = chunk["duration"] / 10_000_000
                s_words = chunk["text"].split()
                if s_words:
                    total_chars = sum(len(w) for w in s_words)
                    curr_time = s_start
                    for w in s_words:
                        w_dur = (len(w) / max(1, total_chars)) * s_dur
                        sentence_boundaries.append({
                            "word": w,
                            "start": round(curr_time, 3),
                            "end": round(curr_time + w_dur, 3)
                        })
                        curr_time += w_dur

    # Ưu tiên word_boundaries nếu có, nếu không thì dùng sentence_boundaries
    return word_boundaries if word_boundaries else sentence_boundaries


async def main():
    if len(sys.argv) < 3:
        print("Usage: python tts.py <text_file> <output_file> [subtitles_file]")
        sys.exit(1)

    text_file = sys.argv[1]
    output_file = sys.argv[2]
    subtitles_file = sys.argv[3] if len(sys.argv) > 3 else "public/subtitles.json"

    with open(text_file, "r", encoding="utf-8") as f:
        text = f.read().strip()

    final_words = None
    api_key = os.environ.get("ELEVENLABS_API_KEY")
    if api_key:
        try:
            final_words = elevenlabs_tts(text, output_file, api_key)
            print(f"ElevenLabs OK ({len(text)} ky tu)")
        except Exception as e:  # hết credit / lỗi mạng -> edge-tts
            body = e.read().decode("utf-8", "replace")[:300] if hasattr(e, "read") else ""
            print(f"ElevenLabs loi ({e}) {body} -> chuyen sang edge-tts")
    if not final_words:
        final_words = await edge_tts_words(text, output_file)

    # Dự phòng khẩn cấp nếu API không trả về boundaries
    if not final_words:
        all_words = text.split()
        avg_w_dur = 0.35
        curr = 0.5
        for w in all_words:
            final_words.append({
                "word": w,
                "start": round(curr, 3),
                "end": round(curr + avg_w_dur, 3)
            })
            curr += avg_w_dur

    with open(subtitles_file, "w", encoding="utf-8") as f:
        json.dump(final_words, f, ensure_ascii=False, indent=2)

    print(f"Generated voice and {len(final_words)} karaoke words successfully.")

if __name__ == "__main__":
    asyncio.run(main())
