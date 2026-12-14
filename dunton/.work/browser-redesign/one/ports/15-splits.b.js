// 15 Splits · B Follow focus (Fable), ported. Round 1: 15-splits/b-follow-focus.html.
// One glass line floats over the top of every pane; its menu and close sit over the focused pane and the accent wash
// slides there when focus moves. The frame's address field shows the focused pane's URL. Command and keyboard first:
// ⌘\ split with the next View · ⌥⌘\ swap · ⌃⌥←/→ focus · ⌃⌥⇧←/→ widen or narrow · ⌃⌥= equal · ⌘⇧T reopen a pane.
FableSplits.register('b', 'Follow focus', 'chrome', ['Control+Alt+Shift+ArrowLeft', 'Control+Alt+Shift+ArrowRight', 'Control+Alt+Equal']);
