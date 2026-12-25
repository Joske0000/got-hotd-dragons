#!/usr/bin/env python3
"""Fetch real HBO/TV reference images for GoT & HotD dragons from open editorial dragon guides."""

import html as html_lib
import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"

DRAGON_SLUGS = [
    "balerion", "vhagar", "vermithor", "silverwing", "dreamfyre",
    "caraxes", "meleys", "sheepstealer", "drogon", "syrax",
    "rhaegal", "viserion", "seasmoke", "sunfyre", "tessarion",
    "vermax", "arrax", "moondancer", "tyraxes", "stormcloud",
]

# Open, non-Cloudflare-challenged editorial guides with official HBO dragon stills
GUIDE_PAGES = [
    "https://www.thewrap.com/house-of-the-dragon-dragons-explained/",
    "https://www.marieclaire.com/culture/tv-shows/all-dragons-house-of-the-dragon-explained/",
    "https://www.radiotimes.com/tv/fantasy/dragon-guide-house-of-the-dragon/",
    "https://www.denofgeek.com/tv/a-guide-to-every-dragon-in-house-of-the-dragon/",
    "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG9pf1oqeVysCTJnyVYQPzmZO3FW1QKi0c2ZqKof56ubXCxXLd8m2wUIwVkugqFmlABTCyJ-Q0axLL4oFiAxFaRJNsAWI3QzqBv_DOEu5a6ruRWGcml46f1JtRaGhCvUlKOUpITUtX15QIX2To4",
    "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFoLYZmlpEs3b4k6NNX9nblMdRzL5Z7C1t8fxoYf7tm5gDUK9DewfxBcTr2-wGXgMKdyhNtpPxIJ9Jfr-CmaRQPHWBlfvmc_Y3ok4zSygkgUDkaiseEZxYEeUgf0cSl8_qNh3l9ScuA0XAtrSJ3l3lo4NxzlIrUoh52FiqHKdYIj8yWdJABRek=",
    "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEtRUgH4bIUjh93m_gd3pIo187kvMpnNx_AxbRMEbwC5lBwPDZ-AFs44LDF6Yp0FWqFyOuOvX-wXDNVjPoDNa9wQDBY5DKlVTAlHo4qlkqmgalK4Mdar2pK7acmsXzzzfnYtmY-PiBcoEKfFoohVd_nnPqPFbU4xGvV-HbcsHcnlEQSzae_LPnsvQh3ljdohP4JeANJcxS0FstHkmxJ",
    "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFH-86ClyNAHvFz935xJmdetCjwAqrAVtOBIxI3onmbvwcjsLw_PXihK51Mqf9kQ3Roog_X5Vok7Q3hfVl6T30aQNf-LUju6x2nzJyfuFraZQMNpxy3qEK-WplK6-WZQ1zEQOnyUo4bVlc3cA==",
    "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE0qoai4_wQ2Dwrwenqzhw8aqy5X651AxfWN_I1CAltGbfAgoyPAxuqvCGnUUI6PwFImSfHAqFOLJQgrfgvR8iiR0vucbVSn5_K7O1FhfByswJKM-yPfzJX60N_QTAYUGIFqx_KxkZJZHrY9EDarEoxCulwz8Dju8qOJZiNtIYX4_O4wHgcMdn4pSggnqJl405YTS-o637EJz4IGA8WqwaQTUT3ebtAz8hPy0869wsYtQ==",
]

BAD_IMG_WORDS = [
    "logo", "favicon", "avatar", "icon", "sprite", "placeholder", "pixel",
    "badge", "button", "symbol", "author", "profile", "subscribe", "newsletter",
    "320-80", "360-80", "415-80", "150x150", "300x", "gravatar", "doubleclick",
]


def fetch_html(url: str) -> tuple[str, str]:
    req = urllib.request.Request(url, headers={
        "User-Agent": USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    })
    with urllib.request.urlopen(req, timeout=18) as resp:
        return resp.geturl(), resp.read().decode("utf-8", "ignore")


def clean_img_url(u: str) -> str:
    u = html_lib.unescape(u.strip())
    if u.startswith("//"):
        u = "https:" + u
    return u


def is_good_img_url(u: str) -> bool:
    low = u.lower()
    if not low.startswith("https://"):
        return False
    if any(b in low for b in BAD_IMG_WORDS):
        return False
    if not re.search(r"\.(jpg|jpeg|png|webp)(\?|$)", low):
        return False
    return True


def normalize_futurecdn(u: str) -> str:
    # FutureCDN serves -320-80.jpg, -1080-80.jpg, -1200-80.jpg; prefer 1080 or 1200
    return re.sub(r"-\d{3,4}-\d{2}\.(jpg|jpeg|png|webp)$", r"-1080-80.\1", u, flags=re.I)


def extract_dragon_images_from_html(page_url: str, page_html: str) -> dict[str, list[dict]]:
    found: dict[str, list[dict]] = {s: [] for s in DRAGON_SLUGS}

    # Split document into heading-anchored chunks so images right below a dragon's heading map accurately
    # Also inspect <img ... src=... alt=...> directly
    img_tags = list(re.finditer(r"<img\b[^>]+>", page_html, re.I))
    heading_positions = []
    for hm in re.finditer(r"<h[1-4][^>]*>(.*?)</h[1-4]>", page_html, re.I | re.S):
        htext = re.sub(r"<[^>]+>", " ", hm.group(1)).lower()
        matched_slugs = [s for s in DRAGON_SLUGS if re.search(rf"\b{s}\b", htext)]
        if len(matched_slugs) == 1:
            heading_positions.append((hm.start(), hm.end(), matched_slugs[0]))

    for m in img_tags:
        tag = m.group(0)
        pos = m.start()
        # Extract best URL from data-src / src / srcset
        candidates = []
        for attr in ("data-original", "data-lazy-src", "data-src", "src"):
            am = re.search(rf'{attr}=["\']([^"\']+)["\']', tag, re.I)
            if am:
                candidates.append(clean_img_url(am.group(1)))
        srcset_m = re.search(r'srcset=["\']([^"\']+)["\']', tag, re.I)
        if srcset_m:
            parts = [p.strip().split()[0] for p in srcset_m.group(1).split(",") if p.strip()]
            if parts:
                candidates.append(clean_img_url(parts[-1]))

        img_url = None
        for c in candidates:
            if is_good_img_url(c):
                img_url = normalize_futurecdn(c) if "futurecdn.net" in c else c
                break
        if not img_url:
            continue

        alt_m = re.search(r'alt=["\']([^"\']*)["\']', tag, re.I)
        alt_text = html_lib.unescape(alt_m.group(1)).lower() if alt_m else ""
        url_low = img_url.lower()

        # Priority 1: filename or alt explicitly names a single dragon
        direct_matches = [s for s in DRAGON_SLUGS if re.search(rf"(^|[^a-z]){s}([^a-z]|$)", url_low) or re.search(rf"\b{s}\b", alt_text)]
        if len(direct_matches) == 1:
            found[direct_matches[0]].append({"url": img_url, "alt": alt_text, "page": page_url, "score": 100})
            continue

        # Priority 2: image appears within 2500 chars after a single-dragon heading
        best_heading = None
        for h_start, h_end, h_slug in heading_positions:
            if 0 <= (pos - h_end) <= 2500:
                best_heading = (pos - h_end, h_slug)
        if best_heading:
            _, slug = best_heading
            found[slug].append({"url": img_url, "alt": alt_text, "page": page_url, "score": 70})

    return found


def download_image(url: str, dest: Path) -> bool:
    try:
        res = subprocess.run(
            [
                "curl", "-sL", "--fail", "--max-time", "20",
                "-A", USER_AGENT,
                "-o", str(dest),
                url,
            ],
            capture_output=True,
        )
        if res.returncode == 0 and dest.exists() and dest.stat().st_size >= 8000:
            head = dest.read_bytes()[:64].lower()
            if b"<html" not in head and b"<!doctype" not in head and b"<svg" not in head:
                return True
        if dest.exists():
            dest.unlink()
    except Exception:
        pass
    return False


def guess_ext(url: str) -> str:
    low = url.lower().split("?")[0]
    if low.endswith(".png"):
        return ".png"
    if low.endswith(".webp"):
        return ".webp"
    return ".jpg"


def main():
    repo_root = Path(__file__).resolve().parent.parent
    ref_images_dir = repo_root / "reference-images"

    pool: dict[str, list[dict]] = {s: [] for s in DRAGON_SLUGS}

    for url in GUIDE_PAGES:
        try:
            final_url, page_html = fetch_html(url)
            print(f"[PAGE] {final_url[:90]} ({len(page_html)} bytes)")
            extracted = extract_dragon_images_from_html(final_url, page_html)
            for s, items in extracted.items():
                pool[s].extend(items)
        except Exception as e:
            print(f"[PAGE ERR] {url[:70]} -> {e}", file=sys.stderr)

    print("\n=== DOWNLOADING IMAGES ===")
    for slug in DRAGON_SLUGS:
        img_dir = ref_images_dir / slug
        img_dir.mkdir(parents=True, exist_ok=True)

        # Deduplicate and sort by score
        seen = set()
        candidates = []
        for item in sorted(pool[slug], key=lambda x: x["score"], reverse=True):
            key = item["url"].split("?")[0]
            if key not in seen:
                seen.add(key)
                candidates.append(item)

        saved = []
        for item in candidates:
            if len(saved) >= 3:
                break
            idx = len(saved) + 1
            ext = guess_ext(item["url"])
            fname = f"{idx:02d}_{'main' if idx == 1 else f'ref_{idx-1}'}{ext}"
            dest = img_dir / fname
            if download_image(item["url"], dest):
                size_kb = round(dest.stat().st_size / 1024, 1)
                saved.append({
                    "file": fname,
                    "source_url": item["url"],
                    "source_page": item["page"],
                    "alt": item.get("alt", ""),
                    "size_kb": size_kb,
                })
                print(f"  [{slug:12s}] -> {fname} ({size_kb} KB)")

        (img_dir / "manifest.json").write_text(
            json.dumps({
                "dragon": slug,
                "wiki_page": f"https://gameofthrones.fandom.com/wiki/{slug.capitalize()}",
                "images": saved,
            }, indent=2),
            encoding="utf-8",
        )

    print("\n=== SUMMARY ===")
    missing = []
    for slug in DRAGON_SLUGS:
        m = json.loads((ref_images_dir / slug / "manifest.json").read_text())
        n = len(m["images"])
        print(f"  {slug:14s}: {n} images")
        if n == 0:
            missing.append(slug)
    if missing:
        print("Missing images for:", ", ".join(missing))


if __name__ == "__main__":
    main()
