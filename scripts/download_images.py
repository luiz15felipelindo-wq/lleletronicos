#!/usr/bin/env python3
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCES = (ROOT / "products.js", ROOT / "styles.css")
ASSETS = ROOT / "assets"
PHOTO_ID = re.compile(r"photo-[A-Za-z0-9-]+")
MAX_BYTES = 8 * 1024 * 1024


def main():
    ids = sorted({photo for source in SOURCES for photo in PHOTO_ID.findall(source.read_text())})
    ASSETS.mkdir(exist_ok=True)
    failures = []

    for photo in ids:
        destination = ASSETS / f"{photo}.jpg"
        if destination.is_file() and destination.stat().st_size:
            continue
        url = f"https://images.unsplash.com/{photo}?fit=crop&w=1000&q=82&fm=jpg"
        request = urllib.request.Request(url, headers={"User-Agent": "LLE-Demo-Storefront/1.0"})
        try:
            with urllib.request.urlopen(request, timeout=25) as response:
                content_type = response.headers.get_content_type()
                if content_type != "image/jpeg":
                    raise ValueError(f"unexpected content type {content_type}")
                image = response.read(MAX_BYTES + 1)
                if len(image) > MAX_BYTES:
                    raise ValueError("image exceeds 8 MB")
                if not image.startswith(b"\xff\xd8\xff"):
                    raise ValueError("response is not a JPEG image")
                destination.write_bytes(image)
        except (urllib.error.URLError, TimeoutError, ValueError, OSError) as error:
            failures.append((photo, str(error)))
            print(f"Warning: could not download {photo}: {error}", file=sys.stderr)

    successful = len(ids) - len(failures)
    print(f"Prepared {successful}/{len(ids)} reference photos in assets/.")
    if successful == 0:
        print("Warning: the storefront will use its built-in image fallbacks.")


if __name__ == "__main__":
    main()
