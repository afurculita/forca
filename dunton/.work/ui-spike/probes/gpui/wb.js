ObjC.import('CoreGraphics'); ObjC.import('Foundation');
function run(argv) {
  var want = parseInt(argv[0]);
  var list = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(0, 0)));
  for (var w of list) if (w.kCGWindowNumber === want) { var b = w.kCGWindowBounds; return b.X + "," + b.Y + "," + b.Width + "," + b.Height; }
  return "notfound " + list.length;
}
