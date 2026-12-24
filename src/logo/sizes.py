# Every size of the logo in icons/, from src/icon.png and src/icon-round.png. Needs Pillow. Build the page afterwards.
from pathlib import Path

from PIL import Image

SRC = Path(__file__).resolve().parent.parent
OUT = SRC.parent / 'icons'
logo = Image.open(SRC / 'icon.png').convert('RGB')
for name, size in (('apple-touch-icon', 180), ('icon-192', 192), ('icon-512', 512)):
    logo.resize((size, size), Image.LANCZOS).save(OUT / f'{name}.png', optimize=True)
Image.open(SRC / 'icon-round.png').convert('RGB').save(OUT / 'icon-round.png', optimize=True)
