#!/usr/bin/env python3
"""Bundle three redistributable MP3 tracks for Geogussr Pro.

Sources and licenses:
- Chopin Nocturne Op. 9 No. 2 recording: CC0 1.0 (Wikimedia Commons / Musopen)
- Clair de Lune, Wright Brass / USAF Band of Flight: Public Domain (US federal work)
- Gymnopedie No. 1, Kevin MacLeod: CC BY 3.0 (attribution stored in credits.json)

Direct file URLs are used to avoid scraping pages that block automated access.
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path
from urllib.request import Request, urlopen

TRACKS = [
    {
        "filename": "01-nocturne-chopin.mp3",
        "title": "Nocturne Op. 9 No. 2",
        "artist": "Frédéric Chopin",
        "url": "https://upload.wikimedia.org/wikipedia/commons/5/50/Nocturne_Op._9_no._2_in_E_flat_major.mp3",
        "source": "https://commons.wikimedia.org/wiki/File:Nocturne_Op._9_no._2_in_E_flat_major.mp3",
        "license": "CC0 1.0",
        "attribution": "Recording dedicated to the public domain under CC0 1.0.",
    },
    {
        "filename": "02-clair-de-lune.mp3",
        "title": "Clair de Lune",
        "artist": "Wright Brass · United States Air Force Band of Flight",
        "url": "https://upload.wikimedia.org/wikipedia/commons/6/63/Clair_de_Lune_-_Wright_Brass_-_United_States_Air_Force_Band_of_Flight.mp3",
        "source": "https://commons.wikimedia.org/wiki/File:Clair_de_Lune_-_Wright_Brass_-_United_States_Air_Force_Band_of_Flight.mp3",
        "license": "Public Domain Mark 1.0 (US federal government work)",
        "attribution": "Composition by Claude Debussy; performance and recording by the United States Air Force Band of Flight, Wright Brass.",
    },
    {
        "filename": "03-gymnopedie-no-1.mp3",
        "title": "Gymnopédie No. 1",
        "artist": "Erik Satie · performance by Kevin MacLeod",
        "url": "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Gymnopedie%20No%201.mp3",
        "source": "https://commons.wikimedia.org/wiki/File:Gymnopedie_No._1_(ISRC_USUAN1100787).mp3",
        "license": "CC BY 3.0",
        "attribution": "Gymnopedie No. 1 — Kevin MacLeod (incompetech.com). Licensed under Creative Commons Attribution 3.0. https://creativecommons.org/licenses/by/3.0/",
    },
]

USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"


def download(url: str, referer: str) -> tuple[bytes, str]:
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "audio/mpeg,application/octet-stream,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Referer": referer,
    }
    request = Request(url, headers=headers)
    with urlopen(request, timeout=90) as response:
        return response.read(), response.headers.get("Content-Type", "")


def is_mp3(data: bytes) -> bool:
    return (
        data.startswith(b"ID3")
        or data.startswith(bytes.fromhex("fffb"))
        or data.startswith(bytes.fromhex("fff3"))
        or data.startswith(bytes.fromhex("fff2"))
    )


def main() -> None:
    output = Path(sys.argv[1] if len(sys.argv) > 1 else "app/src/main/assets/music")
    output.mkdir(parents=True, exist_ok=True)
    manifest = []
    for track in TRACKS:
        data = None
        content_type = ""
        last_error = None
        for attempt in range(3):
            try:
                data, content_type = download(track["url"], track["source"])
                break
            except Exception as error:
                last_error = error
                time.sleep(2 * (attempt + 1))
        if data is None:
            raise RuntimeError(f"Cannot download {track['title']}: {last_error}")
        if len(data) < 30_000 or not is_mp3(data):
            raise RuntimeError(
                f"Invalid MP3 for {track['title']}: content-type={content_type}, bytes={len(data)}"
            )
        target = output / track["filename"]
        target.write_bytes(data)
        manifest.append({
            "title": track["title"],
            "artist": track["artist"],
            "source": track["source"],
            "license": track["license"],
            "attribution": track["attribution"],
            "file": track["filename"],
            "bytes": len(data),
        })
        print(f"Downloaded {track['title']}: {len(data):,} bytes")
    (output / "credits.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"Bundled {len(manifest)} MP3 tracks in {output}")


if __name__ == "__main__":
    main()
