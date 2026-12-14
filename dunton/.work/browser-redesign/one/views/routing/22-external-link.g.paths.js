Dunton.paths('22-external-link','g',{
 'links.external':[{id:'external-placement',state:'default',layout: 'any',primaryMoment:true,doing:'Open links from other apps as tabs.',surface:'overlay',entry:'Links from other apps below the Glance address',
  path:[{click:'role=button[name="Links from other apps"]'},{click:'role=button[name="How links open"]'},{click:'role=button[name="Links from other apps open as: A tab"]'}],
  keys:['Control+L','Shift+F6',{tabTo:'role=button[name="Links from other apps"]'},'Enter',{tabTo:'role=button[name="How links open"]'},'Enter',{tabTo:'role=button[name="Links from other apps open as: A tab"]'},'Enter'],expect:{value:'tab',scope:'browser'},undo:[{click:'role=button[name="Undo"]'}]}],
 'links.externalSpace':[{id:'external-destination',state:'default',layout: 'any',primaryMoment:true,doing:'Slack links should open in Studio.',surface:'overlay',entry:'Links from other apps below the Glance address',
  path:[{click:'role=button[name="Links from other apps"]'},{click:'role=button[name="Where links open"]'},{click:'role=button[name="Links from other apps open in: General · Studio Profile"]'}],
  keys:['Control+L','Shift+F6',{tabTo:'role=button[name="Links from other apps"]'},'Enter',{tabTo:'role=button[name="Where links open"]'},'Enter',{tabTo:'role=button[name="Links from other apps open in: General · Studio Profile"]'},'Enter'],expect:{value:'studio-general',scope:'browser'},undo:[{click:'role=button[name="Undo"]'}]}]
});
