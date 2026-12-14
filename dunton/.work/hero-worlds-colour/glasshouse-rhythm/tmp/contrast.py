import sys, json
from PIL import Image
def lin(c):
    c/=255
    return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
def L(p): return .2126*lin(p[0])+.7152*lin(p[1])+.0722*lin(p[2])
ink=(0x33,0x29,0x1F); Li=L(ink)
img=Image.open(sys.argv[1]).convert('RGB')
x,y,w,h=[float(v) for v in sys.argv[2:6]]
dpr=img.size[0]/float(sys.argv[6])
box=tuple(int(v*dpr) for v in (x,y,x+w,y+h))
c=img.crop(box); px=list(c.getdata())
Ls=sorted(L(p) for p in px)
worst=(Ls[-1]*0+ (Ls[0]+.05)/(Li+.05)) # darkest pixel behind ink text
p1=(Ls[int(len(Ls)*.01)]+.05)/(Li+.05)
print('worst', round(worst,2), 'p1', round(p1,2), 'median', round((Ls[len(Ls)//2]+.05)/(Li+.05),2))
