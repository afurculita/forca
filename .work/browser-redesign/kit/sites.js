// Dunton Browser prototypes — stand-in web pages to show inside the browser's content area.
// Usage: el.innerHTML = Sites.render('persona-pricing')
// Kinds: persona-pricing · github-issue · figma-flows · idealista-listing · gmail-inbox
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
  };
  let injected = false;
  window.Sites = {
    kinds: Object.keys(pages),
    render(kind) {
      if (!injected) {
        const s = document.createElement('style');
        s.textContent = css;
        document.head.append(s);
        injected = true;
      }
      return (pages[kind] ?? pages['persona-pricing'])();
    },
  };
})();
