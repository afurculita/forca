Dunton.paths('23-route-announce','g',{
  routes:[{id:'unexpected-destination',state:'cross-profile',layout: 'any',primaryMoment:true,
    doing:'Why did this open here? Ask before opening links from this site.',surface:'band',entry:'Why here? Change rule',
    path:[{click:'role=button[name="Why here? Change rule"]'},{click:'role=button[name="Where links open: Ask each time"]'}],
    keys:['Control+L','Shift+F6','Shift+F6',{tabTo:'role=button[name="Why here? Change rule"]'},'Enter',{tabTo:'role=button[name="Where links open: Ask each time"]'},'Enter'],
    expect:{value:'ask',scope:'site',site:'figma.com'},undo:[{click:'role=button[name="Undo"]'}]}]
});
