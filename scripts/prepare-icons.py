from pathlib import Path
from PIL import Image
assets = Path(__file__).resolve().parent.parent / "assets"
source = Image.open(assets / "icon.webp").convert("RGB")
source.resize((1024, 1024), Image.Resampling.LANCZOS).save(assets / "icon.png")
foreground = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
tile = source.resize((600, 600), Image.Resampling.LANCZOS).convert("RGBA")
foreground.alpha_composite(tile, (212, 212))
foreground.save(assets / "adaptive-icon.png")
