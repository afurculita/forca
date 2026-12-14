// 02 Browser chrome · B Hairline + rail (Fable), ported as a frame look (core/API.md § 15). Round 1: 02-frame/b-hairline-rail.html.
// The top bar becomes a 32 px glass hairline: back · forward · reload, then Profile ▸ space ▸ the address in the mono
// face. Tabs stay where the frame puts them; at 960 the tab column narrows to a favicon rail that widens over the
// page on hover. In the Sidebar frame the column itself is the glass panel. CSS only: the frame's controls are untouched.
Dunton.frameLook({ id: 'hairline-rail', variant: 'b', name: 'B · Hairline + rail', layouts: ['strip', 'vtabs', 'onerow', 'sidebar'] });
