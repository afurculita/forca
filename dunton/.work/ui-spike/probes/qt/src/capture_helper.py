# Runs in the terminal (which has Screen Recording permission) next to QtProbe.
# Follows run/results.log. "HOLD <path> x,y,w,h" -> full-screen capture of the main display,
# cropped with sips to the app's content rect (points, top-left origin); the full image is deleted.
# "ACTIVATE" -> `open` the running bundle so macOS makes it the active app.
import os, subprocess, sys, time
log, bundle = sys.argv[1], sys.argv[2]
pos, screen_w = 0, None
deadline = time.time() + 590
def px(path, key):
    out = subprocess.run(['sips', '-g', key, path], capture_output=True, text=True).stdout
    return int(out.split()[-1])
while time.time() < deadline:
    if os.path.exists(log):
        with open(log) as f:
            f.seek(pos); chunk = f.read(); pos = f.tell()
        for line in chunk.splitlines():
            parts = line.split()
            if parts[:1] == ['SCREEN']:
                screen_w = float(parts[1].split('=')[1].split('x')[0])
            elif parts[:1] == ['HOLD']:
                path = parts[1]
                x, y, w, h = (float(v) for v in parts[2].split(','))
                full = path + '.full.png'
                rc = subprocess.call(['screencapture', '-x', '-m', full])
                if rc == 0 and os.path.exists(full):
                    scale = px(full, 'pixelWidth') / screen_w
                    subprocess.call(['sips', '-c', str(int(h * scale)), str(int(w * scale)), '--cropOffset', str(int(y * scale)), str(int(x * scale)), full, '--out', path + '.tmp.png'], stdout=subprocess.DEVNULL)
                    os.remove(full)
                    if os.path.exists(path + '.tmp.png'): os.rename(path + '.tmp.png', path)
                print('captured', os.path.basename(path), 'rc', rc, 'exists', os.path.exists(path), flush=True)
            elif parts[:1] == ['ACTIVATE']:
                print('activate rc', subprocess.call(['open', bundle]), flush=True)
            elif parts[:1] and parts[0] == 'DONE':
                sys.exit(0)
    time.sleep(0.15)
