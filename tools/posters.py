# The small pictures of the films. A poster (assets/video/<film>/<language>.jpg) is 720x1280 and weighs 110 to 175 KB; a
# page shows it 60 pixels wide on a paper card and 264 to 300 in an essay. From each this writes <language>-180.webp and
# <language>-540.webp beside it. Run it after a film has been added and commit what it writes:
#   pip install pillow && python tools/posters.py
# tools/check_site.py fails the build when one is missing.
from pathlib import Path

from PIL import Image

FILMS = Path(__file__).resolve().parents[1] / "assets" / "video"
for poster in sorted(FILMS.glob("*/*.jpg")):
    for wide, quality in ((180, 70), (540, 72)):
        small = poster.with_name(f"{poster.stem}-{wide}.webp")
        if small.exists() and small.stat().st_mtime >= poster.stat().st_mtime:
            continue
        with Image.open(poster) as im:
            im.convert("RGB").resize((wide, round(wide * im.height / im.width)), Image.LANCZOS).save(small, quality=quality, method=6)
        print(f"{small.relative_to(FILMS)}: {small.stat().st_size} bytes, from {poster.stat().st_size}")
