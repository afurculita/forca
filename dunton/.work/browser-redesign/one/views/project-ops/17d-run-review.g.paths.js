// This view turns Acts off in place and never turns it on. Turning Acts on belongs to Settings only, so no moment here claims it.
Dunton.paths('17d-run-review','g',{
  'ai.acts':[
    {id:'before-start',state:'rest',layout: 'any',primaryMoment:true,config:'heaviest',doing:'Nothing runs on its own in this Project',surface:'page',entry:'Run options before the composer',
      path:[{click:'role=button[name="Run options"]'},{click:'role=menuitem[name="Turn off Runs for this Project"]'}],
      keys:['F6','F6','F6',{tabTo:'role=button[name="Run options"]'},'Enter','Enter'],expect:{value:false,scope:'project'}},
    {id:'during-work',state:'running',layout: 'any',config:'heaviest',doing:'Turn off Runs for all Projects using Studio',surface:'page',entry:'Run options before live progress',
      path:[{click:'role=button[name="Run options"]'},{click:'role=menuitem[name="Turn off Runs for Studio"]'}],
      keys:['F6','F6','F6',{tabTo:'role=button[name="Run options"]'},'Enter','ArrowDown','Enter'],expect:{value:false,scope:'profile'}},
  ],
});
