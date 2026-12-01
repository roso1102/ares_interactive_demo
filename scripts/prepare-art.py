"""Encode the approved artwork and draw geographic QA overlays (not shipped)."""
from PIL import Image, ImageDraw
from pathlib import Path
import json
root = Path(__file__).resolve().parent.parent
source = root / 'docs/ares-blimp-design-source.png'
with Image.open(source) as image:
    image.thumbnail((960, 640))
    image.save(root / 'public/art/ares.webp', 'WEBP', quality=88, method=6)
data = json.loads((root / 'docs/alignment-data.json').read_text())
with Image.open(root / 'public/data/s2_post.jpg') as image:
    image = image.convert('RGB').resize((1100, 1100))
    size = image.width
    def point(x, y):
        return ((x / data['S'] + .5) * size, (.5 - y / data['S']) * size)
    overlay = Image.new('RGBA', image.size)
    draw = ImageDraw.Draw(overlay)
    for k, cls in enumerate(data['cls']):
        if cls != 2: continue
        x = (k % data['G']) / (data['G'] - 1) * size
        y = (1 - (k // data['G']) / (data['G'] - 1)) * size
        draw.rectangle((x-2,y-2,x+2,y+2), fill=(255,50,20,80))
    image = Image.alpha_composite(image.convert('RGBA'), overlay)
    draw = ImageDraw.Draw(image)
    for x, y in data['sites']:
        a,b=point(x,y); draw.ellipse((a-2,b-2,a+2,b+2), fill='#57ffd1', outline='#12352e')
    for x, y, why in data['rejected']:
        if why != 'Active debris / scour': continue
        a,b=point(x,y); draw.line((a-3,b-3,a+3,b+3), fill='#ff4a22',width=2); draw.line((a-3,b+3,a+3,b-3),fill='#ff4a22',width=2)
    for label in data['labels']:
        a,b=point(label['x'],label['y'])
        if 0 < a < size and 0 < b < size: draw.text((a,b),label['t'],fill='white',stroke_width=2,stroke_fill='#172536')
    draw.rectangle((8,8,980,42),fill='#152738')
    draw.text((18,18),'NORTH UP | green: valid engine sites | red crosses: rejected debris sites | tint: debris class',fill='white')
    image.convert('RGB').save(root / 'docs/alignment-check.jpg', quality=92)
print('Encoded art and wrote docs/alignment-check.jpg')
