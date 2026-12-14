// 02 Browser chrome · C Frame chip (Fable), ported as a frame look (core/API.md § 15). Round 1: 02-frame/c-frame-chip.html.
// The page gets the window. The toolbar is a 40 px glass band on the window frame; the identity plate is one bordered
// chip with two segments, Profile | space; the address sits centred in the mono face like a window title. In the
// Sidebar frame the column is glass and the page runs edge to edge. CSS only: the frame's controls are untouched.
Dunton.frameLook({ id: 'frame-chip', variant: 'c', name: 'C · Frame chip', layouts: ['strip', 'vtabs', 'onerow', 'sidebar'] });
