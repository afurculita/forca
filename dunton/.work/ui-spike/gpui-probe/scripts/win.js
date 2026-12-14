// Spike helper: list on-screen windows of a process: "id x,y,w,h layer name".
ObjC.import('CoreGraphics'); ObjC.import('Foundation');
function run(argv) {
  var pid = parseInt(argv[0]);
  var list = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(0, 0)));
  var out = [];
  for (var w of list) if (w.kCGWindowOwnerPID === pid) { var b = w.kCGWindowBounds; out.push(w.kCGWindowNumber + " " + b.X + "," + b.Y + "," + b.Width + "," + b.Height + " " + w.kCGWindowLayer + " " + (w.kCGWindowName||"")); }
  return out.join("\n");
}
