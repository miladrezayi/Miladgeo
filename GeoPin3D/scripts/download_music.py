#!/usr/bin/env python3
"""Download the selected Pixabay MP3 tracks into the Android assets directory.

The source pages identify each track as free under the Pixabay Content License.
We resolve each page's AudioObject.contentUrl at build time instead of hard-coding
short-lived URLs, and verify that each downloaded file is a real MP3.
"""
from __future__ import annotations

import html
import json
import re
import sys
import time
from pathlib import Path
from urllib.request import Request, urlopen

TRACKS = [
    {
        "filename": "01-chill-out-music.mp3",
        "page": "https://pixabay.com/music/beats-chill-out-music-3943/",
        "title": "Chill Out Music",
    },
    {
        "filename": "02-awakening.mp3",
        "page": "https://pixabay.com/music/ambient-awakening-chill-out-music-1295/",
        "title": "Awakening",
    },
    {
        "filename": "03-piano-waves.mp3",
        "page": "https://pixabay.com/music/ambient-piano-waves-ambient-piano-chill-out-music-3552/",
        "title": "Piano Waves",
    },
]

USER_AGENT = "Mozilla/5.0 (compatible; GeogussrPro/2.5.0; +https://github.com/miladrezayi/Miladgeo)"
CDN_PATTERN = re.compile(r"""https?://cdn[.]pixabay[.]com/audio/[^\\s\"'<>]+?[.]mp3(?:[?][^\\s\"'<>]*)?""", re.I)


def walk_json(value):
    if isinstance(value, dict):
        content_url = value.get("contentUrl")
        if isinstance(content_url, str):
            yield content_url
        for child in value.values():
            yield from walk_json(child)
    elif isinstance(value, list):
        for child in value:
            yield from walk_json(child)


def extract_audio_url(page_text: str) -> str:
    decoded = html.unescape(page_text).replace("\\/", "/").replace("\\u0026", "&")
    scripts = re.findall(
        r"""<script[^>]*type=["']application/ld[+]json["'][^>]*>(.*?)</script>""",
        decoded,
        flags=re.I | re.S,
    )
    for script_text in scripts:
        try:
            payload = json.loads(script_text)
        except json.JSONDecodeError:
            continue
        for candidate in walk_json(payload):
            if candidate.startswith("https://cdn.pixabay.com/audio/") and ".mp3" in candidate.lower():
                return candidate
    matches = CDN_PATTERN.findall(decoded)
    for candidate in matches:
        candidate = candidate.rstrip(chr(92))
        if candidate.startswith("https://cdn.pixabay.com/audio/"):
            return candidate
    raise RuntimeError("Pixabay MP3 contentUrl not found in track page")


def request_bytes(url: str, referer: str) -> tuple[bytes, str]:
    request = Request(url, headers={
        "User-Agent": USER_AGENT,
        "Referer": referer,
        "Accept": "text/html,audio/mpeg,*/*",
    })
    with urlopen(request, timeout=60) as response:
        return response.read(), response.headers.get("Content-Type", "")


def main() -> None:
    output = Path(sys.argv[1] if len(sys.argv) > 1 else "app/src/main/assets/music")
    output.mkdir(parents=True, exist_ok=True)
    manifest = []
    for track in TRACKS:
        page_bytes = None
        last_error = None
        for attempt in range(3):
            try:
                page_bytes, _ = request_bytes(track["page"], "https://pixabay.com/music/")
                break
            except Exception as error:
                last_error = error
                time.sleep(2 * (attempt + 1))
        if page_bytes is None:
            raise RuntimeError(f"Cannot open Pixabay page for {track['title']}: {last_error}")
        audio_url = extract_audio_url(page_bytes.decode("utf-8", errors="replace"))

        audio_bytes = None
        content_type = ""
        last_error = None
        for attempt in range(3):
            try:
                audio_bytes, content_type = request_bytes(audio_url, track["page"])
                break
            except Exception as error:
                last_error = error
                time.sleep(2 * (attempt + 1))
        if audio_bytes is None:
            raise RuntimeError(f"Cannot download {track['title']}: {last_error}")
        valid_mp3_header = (
            audio_bytes.startswith(b"ID3") or
            audio_bytes.startswith(bytes.fromhex("fffb")) or
            audio_bytes.startswith(bytes.fromhex("fff3")) or
            audio_bytes.startswith(bytes.fromhex("fff2"))
        )
        if len(audio_bytes) < 30_000 or not valid_mp3_header:
            raise RuntimeError(f"Downloaded file is not a valid MP3: {track['title']} ({content_type}, {len(audio_bytes)} bytes)")
        target = output / track["filename"]
        target.write_bytes(audio_bytes)
        manifest.append({
            "title": track["title"],
            "artist": "JuliusH",
            "source": track["page"],
            "license": "Pixabay Content License",
            "file": track["filename"],
            "bytes": len(audio_bytes),
        })
        print(f"Downloaded {track['title']}: {len(audio_bytes):,} bytes")
    (output / "credits.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Bundled {len(manifest)} Pixabay MP3 tracks in {output}")


if __name__ == "__main__":
    main()
