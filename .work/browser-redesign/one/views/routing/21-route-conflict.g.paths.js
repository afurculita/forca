Dunton.paths('21-route-conflict','g',{
  routes:[{id:'remember-exact-site',state:'remember',layout: 'any',primaryMoment:true,
    doing:'Always open this site in the named space after seeing the exact scope.',surface:'dialog',entry:'Exact site and destination preview',
    path:[{click:'role=button[name="Where links open: Save rule"]'}],keys:[{tabTo:'role=button[name="Where links open: Save rule"]'},'Enter'],
    expect:{value:'personal-general',scope:'site',site:'figma.com'},undo:[{click:'role=button[name="Undo"]'}]}]
});
