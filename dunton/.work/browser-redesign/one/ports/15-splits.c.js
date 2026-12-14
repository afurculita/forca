// 15 Splits · C Layout deck (Fable), ported. Round 1: 15-splits/c-layout-deck.html.
// A layout button on the stage line opens a picker: five arrangements (keys 1–5), numbered panes, an honest empty pane
// with its own "pick a View", and a device-local "Remember this layout" switch. Keys: ⌃⌥\ layout · ⌘\ next View into
// a pane · ⌥⌘\ swap · ⌃⌥←/→ focus · ⌘⇧T reopen a pane.
FableSplits.register('c', 'Layout deck', 'new', ['Control+Alt+Backslash']);
