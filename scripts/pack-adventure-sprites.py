"""Pack original generated 4×2 transparent contact sheets into registered game frames.
Usage: python scripts/pack-adventure-sprites.py <locomotion> <air> <attack> <guardian>
Input source sheets are retained unchanged. Requires Pillow, only for authoring.
"""
import sys
from pathlib import Path
from PIL import Image

CELL = 256
OUT = Path(__file__).resolve().parents[1] / 'public/art/adventure'
OUT.mkdir(parents=True, exist_ok=True)
# Feet baseline / torso center positions per source cell, normalized using a
# fixed scale across every pose rather than stretching each pose to fill.
ANCHORS = {
    'locomotion': ([.46,.46,.46,.46,.47,.48,.47,.48], [0]*8),
    'air': ([.46,.48,.48,.49,.46,.47,.48,.48], [0,0,12,0,0,0,0,0]),
    'attack': ([.47,.51,.50,.47,.47,.48,.47,.47], [0]*8),
    'guardian': ([.50]*8, [0]*8),
}
for name, source in zip(ANCHORS, sys.argv[1:], strict=True):
    source = Image.open(source).convert('RGBA')
    sheet = Image.new('RGBA', (CELL*4, CELL*2))
    centers, lifts = ANCHORS[name]
    for i in range(8):
        x0, x1 = round((i%4)*source.width/4), round((i%4+1)*source.width/4)
        y0, y1 = round((i//4)*source.height/2), round((i//4+1)*source.height/2)
        frame = source.crop((x0,y0,x1,y1))
        # Suppress the extremely faint generated matte; retain soft silhouette.
        alpha = frame.getchannel('A').point(lambda p: 0 if p < 34 else round((p-34)*255/221))
        frame.putalpha(alpha)
        bounds = alpha.point(lambda p:255 if p > 110 else 0).getbbox()
        if not bounds: raise ValueError(f'{name} frame {i}: empty')
        scale = 218 / max(frame.width,frame.height)
        scaled = frame.resize((round(frame.width*scale),round(frame.height*scale)),Image.Resampling.LANCZOS)
        tile = Image.new('RGBA',(CELL,CELL))
        x=round(128-frame.width*centers[i]*scale)
        y=round(242-bounds[3]*scale-lifts[i])
        tile.alpha_composite(scaled,(x,y))
        sheet.alpha_composite(tile,(CELL*(i%4),CELL*(i//4)))
    sheet.save(OUT/f'anim-{name}.webp',format='WEBP',quality=84,method=4,exact=True)
    print(name, sheet.size, (OUT/f'anim-{name}.webp').stat().st_size)
