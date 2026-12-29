"""Arrange the 10 unedited screenshots of each orientation in reading order."""
from PIL import Image
from pathlib import Path
import sys
src=Path(sys.argv[1])
dest=Path(sys.argv[2])
dest.mkdir(exist_ok=True,parents=True)
for first in sorted(src.glob('*-1.jpg')):
    prefix=first.stem[:-2]
    files=[src/f'{prefix}-{i}.jpg' for i in range(1,11)]
    if not all(f.exists() for f in files):continue
    if (dest/(prefix+".jpg")).exists() and (dest/(prefix+".jpg")).stat().st_mtime>=max(f.stat().st_mtime for f in files):continue
    cols,w,h=(5,198,352) if prefix.endswith('-p') else (2,490,214)
    sheet=Image.new('RGB',((w+4)*cols,(h+4)*(10//cols)),'#222222')
    for i,f in enumerate(files):
        sheet.paste(Image.open(f).resize((w,h),Image.Resampling.LANCZOS),((i%cols)*(w+4),(i//cols)*(h+4)))
    sheet.save(dest/(prefix+'.jpg'),quality=86)
