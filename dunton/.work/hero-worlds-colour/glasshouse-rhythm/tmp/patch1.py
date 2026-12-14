import re
p='src/hero.js'
s=open(p).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a,s.count(a))
    s=s.replace(a,b)
# whitewash panes cover any crop height
rep("var ww = paint(back), cw = 112, ch = 136, gx = 1110 - 56 - cw * Math.ceil((1110 - 56 - X0) / cw);\n  for (y = 160 - ch * 2; y < 760; y += ch)",
    "var ww = paint(back), cw = 112, ch = 136, gx = 1110 - 56 - cw * Math.ceil((1110 - 56 - X0) / cw), gy = 160 - ch * Math.max(2, Math.ceil((160 - Y0) / ch));\n  for (y = gy; y < 760; y += ch)")
rep("for (y = 160 - ch * 2; y < 760; y += ch) bars","for (y = gy; y < 760; y += ch) bars")
# bench and pots from the crop
rep("bench(L, band ? 40 : 610, 880, 676, yB, r);","bench(L, F.bench || (band ? 40 : 610), 880, 676, yB, r);")
rep("(band ? [[150, 62, 56], [300, 70, 62], [450, 58, 52], [600, 72, 64], [760, 66, 60]] : [[705, 64, 58], [800, 72, 64]]).forEach",
    "(F.pots || (band ? [[150, 62, 56], [300, 70, 62], [450, 58, 52], [600, 72, 64], [760, 66, 60]] : [[705, 64, 58], [800, 72, 64]])).forEach")
# no frame outline for the full-bleed band (the page draws its own lead came)
rep("  var lw = o.lw || 10;\n  el('path', {d:frameD(F.x, F.y, F.w, F.h, F.ry), fill:'none', stroke:LEAD, 'stroke-width':fx(lw * 2)}, root);\n  el('path', {d:frameD(F.x + lw * .5, F.y + lw * .5, F.w - lw, F.h - lw, F.ry ? F.ry - lw * .5 : 0), fill:'none', stroke:SHEEN, 'stroke-width':fx(Math.max(1, lw * .16)), opacity:.6}, root);",
    "  var lw = o.lw || 10;\n  if (!o.noFrame){\n    el('path', {d:frameD(F.x, F.y, F.w, F.h, F.ry), fill:'none', stroke:LEAD, 'stroke-width':fx(lw * 2)}, root);\n    el('path', {d:frameD(F.x + lw * .5, F.y + lw * .5, F.w - lw, F.h - lw, F.ry ? F.ry - lw * .5 : 0), fill:'none', stroke:SHEEN, 'stroke-width':fx(Math.max(1, lw * .16)), opacity:.6}, root);\n  }")
def rep2(a,b):
    global s
    assert s.count(a)==2
    s=s.replace(a,b,1)
# set + breathe
rep("  return {set:function(t){\n    var e = Math.sin(Math.PI * t), az = 2 * t - 1;\n    var fy = .14 + .28 * (1 - e), sh = -az * fy * .55;\n    pool.set(floorMatrix(yB, fy, sh, GH.VP[0]), .86 + .14 * e);",
    "  var lastT = 0;\n  function draw(t, b){\n    lastT = t;\n    var e = Math.sin(Math.PI * t), az = 2 * t - 1;\n    var fy = (.14 + .28 * (1 - e)) * (1 + .06 * b), sh = -az * fy * .55;\n    pool.set(floorMatrix(yB, fy, sh, GH.VP[0]), Math.min(1, (.86 + .14 * e) * (1 + .07 * b)));")
rep2("c.lit.setAttribute('opacity', fx3(.03 + .08 * e + .42 * Math.exp(-(dx * dx + dy * dy) / 16000))); });",
    "c.lit.setAttribute('opacity', fx3((.03 + .08 * e + .42 * Math.exp(-(dx * dx + dy * dy) / 16000)) * (1 + .3 * b))); });")
open(p,'w').write(s)
