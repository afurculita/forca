// Tour: an afternoon in Studio. Typical Heft (measure.cjs --tours) is the seconds-weighted mean over these steps,
// so the steps follow a real afternoon: mostly reading pages, a few short trips to Home, the palette and a full strip.
Dunton.tour({
  id: 'afternoon', title: 'An afternoon in Studio', persona: 'Ilinca, designer, back from lunch with six Halden tabs open',
  steps: [
    { go: '02-frame', state: 'rest', narration: 'Ilinca is back at her desk. Her Halden tabs are where she left them.', seconds: 12 },
    { go: '03-home', state: 'reentry', narration: 'She opens Home to see what changed while she was away.', seconds: 3 },
    { press: 'Control+T', narration: 'A new tab. Home answers, and one line offers the palette instead.', seconds: 2 },
    { mustSee: 'role=button[name="Use the palette over my page instead"]' },
    { go: '02-frame', state: 'rest', narration: 'Back to reading.', seconds: 10 },
    { press: 'Control+K', narration: 'She jumps to a page with the palette.', seconds: 1 },
    { mustSee: 'role=listbox' },
    { go: '02-frame', state: 'overflow', narration: 'Forty tabs later the strip is full.', seconds: 4 },
    { click: 'role=button[name="Vertical tabs everywhere"]', narration: 'The strip offers the side once. One click, with Undo.', seconds: 1 },
    { mustSee: 'role=tablist[name="Tabs"]' },
    { go: '02-frame', state: 'rest', narration: 'Reading again, tabs on the side.', seconds: 8 },
  ],
});
