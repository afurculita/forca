import json, subprocess, sys
def lin(c):
    c/=255
    return c/12.92 if c<=.03928 else ((c+.055)/1.055)**2.4
def L(r,g,b): return .2126*lin(r)+.7152*lin(g)+.0722*lin(b)
cols={'#pencil':(51,41,31),'#add':(255,247,236)}
for tag,jf in (('d','cd.json'),('m','cm.json')):
    for e in json.load(open(jf)):
        sec=e['sec']; tl=L(*cols[sec]); allc=[]
        for x,y,w,h in e['rects']:
            x,y,w,h=int(x),int(y),int(w+.999),int(h+.999)
            raw=subprocess.run(['magick',f'c{tag}-{sec[1:]}.png','-crop',f'{w}x{h}+{x}+{y}','+repage','-depth','8','rgb:-'],capture_output=True).stdout
            for i in range(0,len(raw)-2,3):
                bl=L(raw[i],raw[i+1],raw[i+2]); hi,lo=max(bl,tl),min(bl,tl); allc.append((hi+.05)/(lo+.05))
        allc.sort()
        n=len(allc); print(tag,sec,'worst px %.2f'%allc[0],'p1 %.2f'%allc[n//100],'median %.2f'%allc[n//2],n)
