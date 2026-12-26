#!/usr/bin/env python3
"""The music: makes public/music/<name>.mp3 from the composer's files.   build.py <folder with the .ogg files (searched whole)> [name,name]
Every piece: the same loudness (-20 LUFS, like the narrator's clips), quiet and loud parts nearer to each other, a little less where the Spanish lives (1.5 to 4 kHz), a soft beginning and end."""
import subprocess, sys, os, glob
H = os.path.dirname(os.path.abspath(__file__)); OUT = f'{H}/../../public/music'; os.makedirs(OUT, exist_ok=True)
src = {os.path.basename(f)[:-4]: f for f in glob.glob(sys.argv[1] + '/**/*.ogg', recursive=True)}; only = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
for l in open(f'{H}/pieces.txt', encoding='utf8'):
    if not l.strip() or l[0] == '#': continue
    name, f, a, n = [x.strip() for x in l.split('|')]
    if only and name not in only: continue
    n = float(n); cut = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src[f]], capture_output=True, text=True).stdout; whole = float(cut) - float(a) <= n + 1; n = min(n, float(cut) - float(a))
    af = f'highpass=f=70,equalizer=f=2500:t=o:w=1.6:g=-5,acompressor=threshold=0.06:ratio=3:attack=60:release=900:makeup=2,loudnorm=I=-20:TP=-3:LRA=7,afade=t=in:d=0.8,afade=t=out:st={n - (1.5 if whole else 6):.2f}:d={1.5 if whole else 6},aresample=24000'
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', a, '-t', str(n), '-i', src[f], '-ac', '1', '-af', af, '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '40k', '-id3v2_version', '0', f'{OUT}/{name}.mp3'], check=True)
    print(name, f'{n:.0f}s', os.path.getsize(f'{OUT}/{name}.mp3') // 1024, 'KB', '' if whole else '(faded out)', flush=True)
