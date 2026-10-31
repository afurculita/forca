// Dunton Browser prototypes — stand-in web pages to show inside the browser's content area.
// Usage: el.innerHTML = Sites.render('persona-pricing')
// Kinds: persona-pricing · github-issue · figma-flows · idealista-listing · gmail-inbox · onfido-docs · drive-pdf ·
//   linear-issue · confluence-page · provider-thread · youtube-watch · article (generic; pass { title, url, site }).
// Every page root carries data-site="<kind>": the Heft probe never measures web content.
// Pages built for one/ set <html data-sites-first>: site styles then go first so page styles can override them.
// Round-1 files keep the old order (site styles last).
// Narrow layouts: each page is a size container and reflows under 700 px.
// These are other companies' pages, so they use their own neutral web look, not Dunton tokens.
// They fill their container (width/height 100%) and scroll inside it.
(() => {
  const css = `
  .site{height:100%;width:100%;overflow:auto;background:#fff;color:#1f2328;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}
  .site *{box-sizing:border-box}
  .site-nav{display:flex;align-items:center;gap:22px;padding:14px 32px;border-bottom:1px solid #e6e6ef;font-size:13px;color:#4b4f63}
  .site-nav b{color:#111;font-size:16px;margin-right:12px}
  .site-wrap{max-width:1040px;margin:0 auto;padding:32px}
  .persona h1{font-size:34px;line-height:1.15;margin:12px 0 8px;letter-spacing:-.01em}
  .persona .tiers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:28px}
  .persona .tier{border:1px solid #e3e4f2;border-radius:12px;padding:20px}
  .persona .tier h3{margin:0 0 6px;font-size:16px}
  .persona .price{font-size:26px;font-weight:700;margin:10px 0}
  .persona .tier li{margin:6px 0;color:#454a5e}
  .persona .tier.hl{border-color:#3d4bdb;box-shadow:0 0 0 1px #3d4bdb}
  .gh{background:#fff}
  .gh .site-nav{background:#f6f8fa}
  .gh h1{font-size:26px;font-weight:400;margin:0 0 8px}
  .gh h1 span{color:#59636e}
  .gh .open{display:inline-block;background:#1f883d;color:#fff;border-radius:2em;padding:4px 12px;font-size:13px;font-weight:600;margin-right:8px}
  .gh .cmt{border:1px solid #d1d9e0;border-radius:6px;margin-top:16px}
  .gh .cmt header{background:#f6f8fa;border-bottom:1px solid #d1d9e0;padding:8px 14px;font-size:13px;color:#59636e}
  .gh .cmt div{padding:12px 14px}
  .gh pre{background:#f6f8fa;border-radius:6px;padding:10px;font:12px/1.45 ui-monospace,Menlo,monospace;overflow:auto}
  .fg{background:#2c2c2c;color:#e6e6e6;display:grid;grid-template-columns:220px 1fr;font-size:12px}
  .fg aside{background:#1e1e1e;border-right:1px solid #383838;padding:12px}
  .fg aside p{margin:6px 0;color:#b3b3b3}
  .fg .canvas{position:relative;overflow:hidden;background:#e5e5e5}
  .fg .frame{position:absolute;width:150px;height:300px;background:#fff;border-radius:18px;box-shadow:0 2px 10px rgba(0,0,0,.12);padding:14px;color:#222;font-size:11px}
  .fg .frame b{display:block;font-size:13px;margin:22px 0 8px}
  .fg .frame i{display:block;height:28px;border-radius:8px;background:#eef0f4;margin:8px 0}
  .fg .frame i.btn{background:#0b5cff;margin-top:120px}
  .fg .lbl{position:absolute;font-size:11px;color:#555;transform:translateY(-18px)}
  .fg .arrow{position:absolute;height:2px;background:#0b5cff}
  .ide h1{font-size:22px;margin:4px 0}
  .ide .gal{display:grid;grid-template-columns:2fr 1fr;gap:8px;height:300px;margin:16px 0}
  .ide .gal div{border-radius:6px;background:linear-gradient(135deg,#d9cbb3,#a99272)}
  .ide .gal div+div{background:linear-gradient(135deg,#c7d3d9,#8aa1ad)}
  .ide .price{font-size:26px;font-weight:700}
  .ide .facts{display:flex;gap:20px;color:#555;margin:6px 0 14px}
  .gm{display:grid;grid-template-columns:200px 1fr;background:#f6f8fc}
  .gm aside{padding:16px 10px;font-size:13px}
  .gm aside p{margin:2px 0;padding:6px 14px;border-radius:0 16px 16px 0}
  .gm aside p.on{background:#d3e3fd;font-weight:600}
  .gm main{background:#fff;border-radius:16px;margin:8px 16px 8px 0;overflow:hidden}
  .gm .row{display:grid;grid-template-columns:180px 1fr 70px;gap:12px;padding:9px 16px;border-bottom:1px solid #f0f0f0;font-size:13px}
  .gm .row.u{font-weight:700}
  .gm .row span:last-child{text-align:right;color:#5f6368}

  .site{container-type:inline-size}
  .onf .site-nav{background:#f7f7fb}.onf h1{font-size:30px;margin:8px 0}.onf .steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:22px}.onf .steps div{border:1px solid #e2e3ef;border-radius:10px;padding:16px}.onf .steps b{display:block;margin-bottom:6px}
  .pdf{background:#525659;display:flex;justify-content:center;padding:24px}.pdf .sheet{width:min(720px,100%);background:#fff;color:#222;padding:48px 56px;box-shadow:0 2px 12px rgba(0,0,0,.3);font:14px/1.6 Georgia,serif}.pdf h1{font:700 22px/1.3 Helvetica,Arial,sans-serif;margin:0 0 14px}.pdf h2{font:700 15px/1.3 Helvetica,Arial,sans-serif;margin:22px 0 6px}
  .lin{background:#fbfbfc;color:#282a30}.lin .site-wrap{max-width:860px}.lin h1{font-size:22px;margin:4px 0 12px}.lin .meta{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:#6b6f76}.lin .meta span{border:1px solid #e1e2e6;border-radius:6px;padding:2px 8px}
  .cfl h1{font-size:26px;margin:6px 0 12px}.cfl .panel{border-left:3px solid #1868db;background:#f4f7ff;padding:10px 14px;margin:14px 0}
  .thr{background:#faf9f5;color:#2d2b27}.thr .site-wrap{max-width:760px}.thr .msg{margin:18px 0;line-height:1.6}.thr .msg.me{background:#efeadf;border-radius:14px;padding:12px 16px;margin-left:80px}.thr .ask{position:sticky;bottom:12px;border:1px solid #ddd8cc;border-radius:16px;background:#fff;padding:14px 16px;color:#8a857a}
  .yt{background:#0f0f0f;color:#f1f1f1}.yt .site-nav{border-color:#272727;color:#aaa}.yt .site-nav b{color:#fff}.yt .player{aspect-ratio:16/9;max-height:62vh;background:#1c1c1c;border-radius:12px;display:grid;place-items:center;color:#777;font-size:40px}.yt h1{font-size:20px;margin:14px 0 4px}.yt p{color:#aaa;margin:0}
  .art .site-wrap{max-width:720px}.art h1{font-size:30px;line-height:1.2;margin:8px 0 10px}.art .src{color:#6a6f78;font-size:13px}.art p{font-size:16px;line-height:1.65}
  @container (max-width:700px){.site-nav{gap:12px;padding:12px 16px;overflow:hidden}.site-wrap{padding:18px}.persona .tiers,.onf .steps{grid-template-columns:1fr}.fg,.gm{grid-template-columns:1fr}.fg aside,.gm aside{display:none}.gm .row{grid-template-columns:110px 1fr 50px}.ide .gal{height:180px}.thr .msg.me{margin-left:24px}.pdf .sheet{padding:28px}}
  .wk{background:#fff;color:#202122;font-family:"Linux Libertine",Georgia,Times,serif}.wk .site-nav{font-family:-apple-system,"Segoe UI",Arial,sans-serif}.wk .site-wrap{max-width:860px}.wk h1{font:400 30px/1.2 "Linux Libertine",Georgia,serif;border-bottom:1px solid #a2a9b1;margin:4px 0 12px}.wk h2{font:400 22px/1.3 "Linux Libertine",Georgia,serif;border-bottom:1px solid #c8ccd1;margin:22px 0 8px}.wk p{font-size:15px;line-height:1.6;margin:8px 0}.wk .hat{font:italic 13px/1.4 Georgia,serif;color:#54595d}
  .hn{background:#f6f6ef;color:#000;font:13px/1.45 Verdana,Geneva,sans-serif}.hn .site-nav{background:#ff6600;color:#000;padding:4px 12px;gap:12px;border:0}.hn .site-nav b{font-size:13px;margin:0}.hn .site-wrap{max-width:900px;padding:14px}.hn h1{font:15px/1.3 Verdana,sans-serif;margin:0 0 2px}.hn .sub{color:#828282;font-size:11px;margin-bottom:14px}.hn .c{margin:12px 0}.hn .c.l1{margin-left:28px}.hn .c.l2{margin-left:56px}.hn .by{color:#828282;font-size:11px}.hn .c p{margin:3px 0}
  .sl{background:#fff;color:#1d1c1d;display:grid;grid-template-columns:64px 220px 1fr;font:14px/1.45 -apple-system,"Segoe UI",sans-serif}.sl .rail{background:#3f0e40;color:#fff;padding:12px;text-align:center}.sl .chan{background:#4a154b;color:#d1c4d2;padding:14px}.sl .chan p{margin:5px 0}.sl .chan p.on{background:#1164a3;color:#fff;border-radius:6px;padding:2px 8px}.sl .feed{padding:16px 20px}.sl .m{margin:14px 0}.sl .m b{margin-right:8px}.sl .m i{color:#616061;font-style:normal;font-size:12px}.sl .link{display:block;text-decoration:none;border-left:4px solid #ddd;padding:2px 10px;margin-top:4px;color:#1264a3}
  .frm{background:#f2f4f6;color:#1b1b1b;font:15px/1.5 Arial,Helvetica,sans-serif}.frm .site-nav{background:#002b7f;color:#fff;border:0}.frm .site-nav b{color:#fff}.frm .site-wrap{max-width:680px}.frm .card{background:#fff;border:1px solid #d0d5da;border-radius:4px;padding:22px;margin-top:14px}.frm label{display:block;font-weight:700;margin:14px 0 4px}.frm .fld{border:1px solid #6b7580;border-radius:3px;padding:8px 10px;background:#fff;color:#444}.frm .go{display:inline-block;margin-top:18px;background:#002b7f;color:#fff;border-radius:3px;padding:9px 20px;font-weight:700}
  .nat{background:#fff;color:#222;font:17px/1.65 Georgia,serif}.nat .site-nav{font-family:Arial,sans-serif;border-bottom:4px solid #0a8a8a}.nat .site-wrap{max-width:740px}.nat .kick{font:700 12px Arial,sans-serif;color:#0a6a6a;text-transform:uppercase;letter-spacing:.06em}.nat h1{font:700 32px/1.2 Georgia,serif;margin:6px 0 10px}.nat .au{font:13px Arial,sans-serif;color:#555;margin-bottom:14px}.nat .abs{background:#f4f8f8;border-left:4px solid #0a8a8a;padding:10px 16px;margin:14px 0}.nat h2{font:700 20px Arial,sans-serif;margin:22px 0 6px}
  @container (max-width:700px){.sl{grid-template-columns:1fr}.sl .rail,.sl .chan{display:none}.hn .c.l1{margin-left:14px}.hn .c.l2{margin-left:28px}}
  `;
  const pages = {
    'persona-pricing': () => `<div class="site persona">
      <nav class="site-nav"><b>Persona</b><span>Products</span><span>Solutions</span><span>Pricing</span><span>Docs</span></nav>
      <div class="site-wrap"><p style="color:#3d4bdb;font-weight:600;margin:0">Pricing</p>
      <h1>Verify identities with a plan that grows with you</h1>
      <p style="color:#4b4f63;max-width:620px">Start free, then pay per verification. Volume discounts start at 5,000 verifications a month.</p>
      <div class="tiers">
        <div class="tier"><h3>Starter</h3><div class="price">Free</div><ul><li>Up to 500 verifications a month</li><li>Government ID and selfie</li><li>Hosted flow</li></ul></div>
        <div class="tier hl"><h3>Growth</h3><div class="price">$1.50 <small style="font-size:14px;font-weight:400">/ verification</small></div><ul><li>Above 500 a month</li><li>Liveness checks</li><li>Document check in 200+ countries</li><li>Monthly billing</li></ul></div>
        <div class="tier"><h3>Enterprise</h3><div class="price">Custom</div><ul><li>Volume pricing</li><li>EU data residency</li><li>Dedicated support</li></ul></div>
      </div></div></div>`,
    'github-issue': () => `<div class="site gh">
      <nav class="site-nav"><b>tokio-rs / tokio</b><span>Code</span><span>Issues 312</span><span>Pull requests 64</span><span>Discussions</span></nav>
      <div class="site-wrap"><h1>Task starvation under heavy IO <span>#6431</span></h1>
      <p><span class="open">Open</span><span style="color:#59636e">opened on 2 Oct by a runtime contributor · 41 comments</span></p>
      <div class="cmt"><header>Original post · 2 Oct</header><div><p>With 10k concurrent sockets, some spawned tasks wait over 300 ms before their first poll. The cooperative budget does not seem to apply to the IO driver.</p><pre>tokio = { version = "1.47", features = ["full"] }
RUSTFLAGS="--cfg tokio_unstable" cargo run --release --example starve</pre></div></div>
      <div class="cmt"><header>Reply · 4 Oct</header><div><p>Confirmed on 1.47. A per-worker LIFO slot makes it worse; disabling it brings p99 back to 40 ms.</p></div></div>
      </div></div>`,
    'figma-flows': () => `<div class="site fg">
      <aside><p style="color:#fff;font-weight:600">Onboarding v3</p><p>Pages</p><p style="color:#fff">· Flows</p><p>· Components</p><p style="margin-top:16px">Layers</p><p>Welcome</p><p>Phone number</p><p>Document check</p><p>Selfie</p><p>Done</p></aside>
      <div class="canvas">
        <span class="lbl" style="left:40px;top:60px">1 · Welcome</span><div class="frame" style="left:40px;top:60px"><b>Open your Halden account</b><i></i><i></i><i class="btn"></i></div>
        <div class="arrow" style="left:194px;top:200px;width:46px"></div>
        <span class="lbl" style="left:240px;top:60px">2 · Document check</span><div class="frame" style="left:240px;top:60px"><b>Scan your ID</b><i style="height:110px"></i><i class="btn" style="margin-top:44px"></i></div>
        <div class="arrow" style="left:394px;top:200px;width:46px"></div>
        <span class="lbl" style="left:440px;top:60px">3 · Selfie</span><div class="frame" style="left:440px;top:60px"><b>Take a selfie</b><i style="height:130px;border-radius:50%"></i><i class="btn" style="margin-top:24px"></i></div>
      </div></div>`,
    'idealista-listing': () => `<div class="site ide">
      <nav class="site-nav"><b style="color:#5a6b00">idealista</b><span>Rent</span><span>Buy</span><span>Lisbon › Arroios</span></nav>
      <div class="site-wrap"><h1>T2 apartment in Rua Morais Soares, Arroios</h1>
      <div class="price">€1,450 /month <small style="font-size:13px;color:#2e7d32;font-weight:600">↓ €100 since Friday</small></div>
      <div class="facts"><span>78 m²</span><span>2 bedrooms</span><span>3rd floor with lift</span><span>Available 1 Dec</span></div>
      <div class="gal"><div></div><div></div></div>
      <p>Bright apartment, renovated in 2024, ten minutes from Arroios metro. Furnished kitchen, double glazing, no pets.</p></div></div>`,
    'gmail-inbox': () => `<div class="site gm">
      <aside><p class="on">Inbox 12</p><p>Starred</p><p>Snoozed</p><p>Sent</p><p>Drafts 2</p></aside>
      <main>
        <div class="row u"><span>Halden · Andrei P.</span><span>Vendor decision needed by Friday — compliance call moved</span><span>14:58</span></div>
        <div class="row u"><span>Persona Sales</span><span>Your Growth plan quote for Halden Bank</span><span>13:20</span></div>
        <div class="row"><span>Linear</span><span>HAL-212 moved to In review</span><span>11:04</span></div>
        <div class="row"><span>GitHub</span><span>[tessellate/halden-app] Add passkey step-up flow (#418)</span><span>10:51</span></div>
        <div class="row"><span>Calendar</span><span>Halden weekly · Thu 29 Oct 10:00</span><span>09:30</span></div>
      </main></div>`,
    'onfido-docs': () => `<div class="site onf">
      <nav class="site-nav"><b>Onfido</b><span>Platform</span><span>Solutions</span><span>Pricing</span><span>Docs</span></nav>
      <div class="site-wrap"><p style="color:#353ff4;font-weight:600;margin:0">Document verification</p>
      <h1>Verify identity documents from 195 countries</h1>
      <p style="color:#555;max-width:640px">Check that a passport, ID card or driving licence is genuine, then match it to a selfie in one flow.</p>
      <div class="steps"><div><b>1 · Capture</b>The SDK guides the customer to a sharp photo.</div><div><b>2 · Check</b>Fonts, holograms and data fields are compared.</div><div><b>3 · Match</b>A selfie is matched to the document photo.</div></div></div></div>`,
    'drive-pdf': () => `<div class="site pdf"><div class="sheet">
      <h1>Halden KYC requirements v2</h1><p>Halden Bank · Compliance · 19 October 2026</p>
      <h2>1. Identity check</h2><p>Every new customer passes a document check and a liveness check before the account opens. The check runs again on every new device.</p>
      <h2>2. Data residency</h2><p>Images and extracted data stay in the European Union. A vendor outside the EU needs written approval from the data protection officer.</p>
      <h2>3. Retention</h2><p>Consent receipts are kept for seven years. Document images are deleted after 90 days.</p></div></div>`,
    'linear-issue': () => `<div class="site lin">
      <nav class="site-nav"><b>Tessellate</b><span>Halden app</span><span>Issues</span><span>Cycles</span></nav>
      <div class="site-wrap"><h1>HAL-212 Step-up auth with passkeys</h1>
      <div class="meta"><span>In progress</span><span>High</span><span>Ilinca Radu</span><span>Cycle 14</span></div>
      <p>When a customer adds a payee or raises a limit, ask for a passkey instead of an SMS code. Fall back to the code only on devices without passkeys.</p>
      <p style="color:#6b6f76">Andrei P. · 2 days ago — Halden security signed off the fallback rule.</p></div></div>`,
    'confluence-page': () => `<div class="site cfl">
      <nav class="site-nav"><b>Confluence</b><span>MOB · Mobile onboarding</span><span>Pages</span></nav>
      <div class="site-wrap"><h1>Mobile onboarding · compliance notes</h1>
      <div class="panel">A liveness check is required on every new device, not only at account opening.</div>
      <p>Owner: Halden compliance · Last updated 20 October 2026</p></div></div>`,
    'provider-thread': () => `<div class="site thr">
      <nav class="site-nav"><b>Claude</b><span>KYC vendor comparison</span></nav>
      <div class="site-wrap"><div class="msg me">Compare Persona and Onfido for Halden: price per check above 500 a month, contract length, EU data residency.</div>
      <div class="msg">Persona charges $1.50 per verification above 500 a month and bills monthly. Onfido's pricing page now lists monthly plans; the 12-month minimum applies only to the enterprise tier. Both offer EU data residency.</div>
      <div class="ask">Reply to Claude…</div></div></div>`,
    'youtube-watch': () => `<div class="site yt">
      <nav class="site-nav"><b>YouTube</b><span>Home</span><span>Subscriptions</span></nav>
      <div class="site-wrap"><div class="player">▶</div><h1>Lisbon neighbourhoods, an honest guide</h1><p>Lisbon Lowdown · 214K views · 3 weeks ago</p></div></div>`,
    'wikipedia-article': () => `<div class="site wk">
      <nav class="site-nav"><b>Wikipedia</b><span>Article</span><span>Talk</span><span>Read</span></nav>
      <div class="site-wrap"><h1>Octopus</h1><p class="hat">From Wikipedia, the free encyclopedia</p>
      <p>An octopus is a soft-bodied, eight-limbed mollusc of the order Octopoda. About 300 species are known, living in every ocean, from shallow reefs to the deep sea.</p>
      <p>Like other cephalopods, an octopus is bilaterally symmetric, with a mouth at the centre of its arms and a hard beak. Its soft body can squeeze through very small gaps, and it has no outer shell.</p>
      <h2>Anatomy and physiology</h2>
      <p>An octopus has three hearts. Two pump blood through the gills, and one pumps it to the rest of the body. Its blood is blue because it carries oxygen with copper-rich haemocyanin.</p>
      <p>About two thirds of its neurons sit in the arms, so each arm can taste, touch and act with some independence from the brain.</p>
      <p>Skin cells called chromatophores let an octopus change colour and texture in a fraction of a second, to hide from predators or to signal.</p>
      <h2>Behaviour and intelligence</h2>
      <p>Octopuses are solitary hunters. They eat crabs, shrimp and fish, and some species can open shellfish by drilling through the shell.</p>
      <p>In captivity they solve mazes, open jars from the inside and recognise individual keepers. Wild animals have been seen carrying coconut shells to use as shelter.</p>
      <p>Most species live only one to two years. Females guard their eggs and stop eating until the eggs hatch.</p></div></div>`,
    'hn-thread': () => `<div class="site hn">
      <nav class="site-nav"><b>Y</b><b>Hacker News</b><span>new</span><span>past</span><span>ask</span><span>show</span></nav>
      <div class="site-wrap"><h1>Local-first software: you own your data, in spite of the cloud</h1>
      <div class="sub">412 points by mkellner 5 hours ago | 188 comments</div>
      <div class="c"><div class="by">tjansen 4 hours ago</div><p>Sync is the hard part. Everyone loves the idea until two phones edit the same paragraph offline.</p></div>
      <div class="c l1"><div class="by">mkellner 4 hours ago</div><p>CRDTs solve the merge. They do not solve the part where users want to know why their text changed.</p></div>
      <div class="c"><div class="by">anouk_dev 3 hours ago</div><p>I moved my notes to plain files plus a sync folder. Boring, and it has worked for three years.</p></div>
      <div class="c l1"><div class="by">pfeiffer 3 hours ago</div><p>Plain files work until you need sharing. Then you rebuild a server anyway.</p></div>
      <div class="c"><div class="by">lowlevel_li 2 hours ago</div><p>The business model is the real problem. Who pays for software that never needs your server?</p></div>
      <div class="c l2"><div class="by">tjansen 1 hour ago</div><p>Paid apps and support contracts, the way it used to be.</p></div></div></div>`,
    'slack-app': () => `<div class="site sl">
      <div class="rail">T</div>
      <div class="chan"><p style="color:#fff;font-weight:700">Tessellate</p><p>Channels</p><p class="on"># halden-squad</p><p># design-crit</p><p># general</p><p style="margin-top:12px">Direct messages</p><p>Andrei P.</p><p>Mara Ionescu</p></div>
      <div class="feed"><b># halden-squad</b>
      <div class="m"><b>Andrei P.</b><i>14:58</i><br>Vendor decision needed by Friday. Compliance moved the call.</div>
      <div class="m"><b>Mara Ionescu</b><i>15:08</i><br>Here is the form we have to fill for the tax office.<a class="link" href="https://formulare.gov.ro/certificat-fiscal">forms.gov.ro · Declaratie unica</a></div>
      <div class="m"><b>Andrei P.</b><i>15:12</i><br>Also see the Octopus article the research team keeps quoting.<a class="link" href="https://en.wikipedia.org/wiki/Octopus">en.wikipedia.org/wiki/Octopus</a></div></div></div>`,
    'forms-gov-ro': () => `<div class="site frm">
      <nav class="site-nav"><b>Guvernul Romaniei</b><span>Servicii publice</span><span>Formulare</span></nav>
      <div class="site-wrap"><h1 style="font-size:26px;margin:6px 0">Cerere pentru certificat fiscal</h1>
      <p style="color:#4b535b">Completati campurile de mai jos. Toate sunt obligatorii.</p>
      <div class="card"><label>Nume si prenume</label><div class="fld">Radu Ilinca</div>
      <label>Cod numeric personal (CNP)</label><div class="fld">Introduceti 13 cifre</div>
      <label>Adresa de e-mail</label><div class="fld">ilinca.radu@gmail.com</div>
      <label>Motivul cererii</label><div class="fld">Selectati din lista</div>
      <span class="go">Trimite cererea</span></div></div></div>`,
    'nature-paper': () => `<div class="site nat">
      <nav class="site-nav"><b style="font-family:Georgia,serif">nature</b><span>Research</span><span>News</span><span>Careers</span></nav>
      <div class="site-wrap"><p class="kick">Article</p>
      <h1>Distributed arm control shapes decision-making in octopus foraging</h1>
      <div class="au">Marta Quental, Jonas Ek, Priya Raman · Published 21 October 2026</div>
      <div class="abs"><b>Abstract.</b> Octopus arms hold most of the animal's neurons. We recorded arm and brain activity during foraging and show that arms choose reach paths before the brain signals a goal.</div>
      <h2>Main</h2>
      <p>Soft-bodied animals face a control problem that rigid animals do not. We tracked eight arms across 120 foraging trials in the lab.</p>
      <p>In 74 per cent of trials, the first arm movement began before any measured change in central brain activity.</p></div></div>`,
    article: (o = {}) => `<div class="site art">
      <nav class="site-nav"><b>${String(o.siteName ?? 'Article').replace(/</g, '&lt;')}</b></nav>
      <div class="site-wrap"><h1>${String(o.title ?? 'Untitled page').replace(/</g, '&lt;')}</h1><p class="src">${String(o.url ?? '').replace(/</g, '&lt;')}</p>
      <p>This page stands in for the site at the address above. Its content is not part of the prototype.</p></div></div>`,
  };
  let injected = false;
  window.Sites = {
    kinds: Object.keys(pages),
    render(kind, opts) {
      if (!injected) {
        const s = document.createElement('style');
        s.textContent = css;
        if (document.documentElement.hasAttribute('data-sites-first')) document.head.prepend(s);
        else document.head.append(s);
        injected = true;
      }
      const k = pages[kind] ? kind : 'persona-pricing';
      return pages[k](opts).replace('<div class="site', `<div data-site="${k}" class="site`);
    },
    // The page for one DN view: { site, title, url }.
    forView(view) {
      const kind = window.DN?.siteKinds?.[view.site];
      return this.render(kind ?? 'article', { title: view.title, url: view.url, siteName: window.DN?.sites?.[view.site]?.name });
    },
  };
})();
