# Pasa los renders de Blender (PNG con transparencia) a WebP para la web: assets/3d/
import os, sys, glob
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__))
W = sys.argv[1]
dest = os.path.join(W, 'assets', '3d'); os.makedirs(os.path.join(dest, 'mancuerna'), exist_ok=True)
for p, tam in [('pesa', 560), ('discos', 600), ('pin', 420)]:
    f = os.path.join(D, 'out', f'{p}.png')
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGBA'); im = im.crop(im.getbbox())
    im.thumbnail((tam, tam), Image.LANCZOS)
    im.save(os.path.join(dest, f'{p}.webp'), 'WEBP', quality=84, method=6)
    print(p, im.size, os.path.getsize(os.path.join(dest, f'{p}.webp')) // 1024, 'KB')
fotos = sorted(glob.glob(os.path.join(D, 'out', 'giro', 'm_*.png')))
total = 0
for i, f in enumerate(fotos, 1):
    im = Image.open(f).convert('RGBA').resize((760, 471), Image.LANCZOS)
    o = os.path.join(dest, 'mancuerna', f'm-{i:02d}.webp'); im.save(o, 'WEBP', quality=80, method=6); total += os.path.getsize(o)
print(len(fotos), 'fotogramas', total // 1024, 'KB')
