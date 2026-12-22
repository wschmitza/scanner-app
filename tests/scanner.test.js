// Lokaler Test mit Schein-Kamera und nachgebildetem window.claude (kein echter Claude-Aufruf).
// Aufruf: node tests/scanner.test.js [Ordner für Screenshots]
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const out=process.argv[2];
(async()=>{
  const html=fs.readFileSync(path.join(__dirname,'../artifact/index.html'));
  const srv=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(html)}).listen(0);
  const url='http://localhost:'+srv.address().port;
  const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  const fresh=async(cfg={},perm=true)=>{
    const c=await b.newContext({viewport:{width:393,height:595},deviceScaleFactor:2,hasTouch:true});
    const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
    await p.route(/fonts\.g/,r=>r.abort());
    await p.addInitScript(({cfg,perm})=>{
      window.T={see:0,web:0,active:0,max:0,opts:[],...cfg};
      const slow=(ms,sg)=>new Promise((r,j)=>{const t=setTimeout(r,ms);sg?.addEventListener('abort',()=>{clearTimeout(t);j({code:'cancelled'})})});
      const wrap=async(o,f)=>{T.opts.push({...o,signal:0,images:o.images?.type});T.active++;T.max=Math.max(T.max,T.active);try{return await f()}finally{T.active--}};
      const sample=(q,o)=>wrap(o,async()=>{T.web++;await slow(T.ms||300,o.signal);
        return {text:'Hier: '+JSON.stringify({material:{wert:'Edelstahl 18/10',status:'belegt',quelle:'https://www.beispiel.de/kanne/'},herkunft:{wert:'Italien, Bialetti',status:'belegt',quelle:'https://erfunden.example/x'},alter:{wert:'Entwurf von 1933',status:'schaetzung',quelle:null},wert:{wert:'etwa 25 bis 40 Euro neu',status:'belegt',quelle:'https://beispiel.de/kanne'}}),
        sources:[{url:'https://beispiel.de/kanne',title:'<img src=x onerror=window.XSS=1> Kanne'},{url:'javascript:alert(1)',title:'böse'}]}});
      sample.json=(q,o)=>wrap(o,async()=>{T.see++;await slow(T.ms||300,o.signal);if(T.fail)throw{code:T.fail};return T.obj||{erkannt:true,name:'Espressokocher Moka Express',kategorie:'Küchengerät',material:'Aluminium',sicherheit:'hoch',person:false,box:[.2,.2,.55,.3]}});
      sample.limits=async()=>({images:{maxCount:5},webSearch:true});
      window.claude={use:async n=>n==='sample'?sample:null};
      if(!perm)navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('no','NotAllowedError')};
    },{cfg,perm});
    await p.goto(url);return p};
  const shot=async(p,n)=>out&&p.screenshot({path:path.join(out,n+'.png')});
  const idle=p=>p.waitForFunction(()=>!document.querySelector('.busy'));

  const jobs=[async()=>{let p=await fresh();await p.waitForTimeout(300);await shot(p,'1-start');
  await p.click('#go');await p.waitForFunction(()=>document.getElementById('video').videoWidth>0);await p.waitForTimeout(1500);await shot(p,'2-kamera');
  assert.equal(await p.evaluate(()=>T.see),0,'ohne Tippen kein Claude-Aufruf');
  await p.click('#scan');assert.match(await p.textContent('#prog'),/Erkenne Objekt|Verbinde/);await p.waitForSelector('#panel:not([hidden])');await p.waitForTimeout(150);await shot(p,'3-erkannt');
  await idle(p);assert.equal(await p.isHidden('#prog'),true);await p.waitForTimeout(900);await shot(p,'4-fakten');
  const cls=k=>p.$eval('#f-'+k,e=>e.className);
  assert.equal(await cls('material'),'ok');assert.equal(await cls('herkunft'),'unk','erfundene Quelle zählt nicht');
  assert.equal(await cls('alter'),'est');assert.equal(await cls('wert'),'ok');
  assert.equal(await p.locator('#src a').count(),1,'nur http(s)-Quellen');assert.equal(await p.evaluate(()=>window.XSS),undefined);
  await p.click('#scan');await idle(p);
  let t=await p.evaluate(()=>T);assert.deepEqual([t.see,t.web,t.max],[2,1,1],'bekanntes Objekt: keine zweite Websuche, nie parallel');
  assert.ok(t.opts.every(o=>o.model==='claude-haiku-5-5'));assert.equal(t.opts[0].images,'image/jpeg');
  await p.click('#stop');assert.equal(await p.evaluate(()=>document.getElementById('video').srcObject),null);await shot(p,'5-gestoppt');
  assert.deepEqual(p.errs,[]);
  },async()=>{
  let p=await fresh({ms:4000});await p.click('#go');await p.waitForTimeout(900);await p.click('#scan');await p.waitForTimeout(200);await p.click('#scan');await idle(p);
  assert.equal(await p.textContent('#scan'),'Scannen','Abbrechen');
  },async()=>{
  let p=await fresh({fail:'rate_limited'});await p.click('#go');await p.waitForTimeout(900);await p.click('#scan');await idle(p);await p.waitForTimeout(50);
  assert.match(await p.textContent('#msg'),/Kontingent/);await p.click('#scan');assert.equal(await p.evaluate(()=>T.see),1,'Pause nach Limit');
  },async()=>{
  let p=await fresh({obj:{erkannt:true,name:'Person',person:true}});await p.click('#go');await p.waitForTimeout(900);await p.click('#scan');await p.waitForSelector('#panel:not([hidden])');await idle(p);
  assert.equal(await p.evaluate(()=>T.web),0,'keine Suche zu Personen');
  },async()=>{
  let p=await fresh({},false);await p.click('#go');await p.waitForTimeout(100);assert.match(await p.textContent('#msg0'),/Safari/);await shot(p,'6-gesperrt');
  const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=600;const g=c.getContext('2d');g.fillStyle='#998';g.fillRect(0,0,800,600);return c.toDataURL('image/png').split(',')[1]});
  await p.setInputFiles('#file',{name:'a.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await p.waitForSelector('#panel:not([hidden])');await idle(p);await p.waitForTimeout(700);await shot(p,'7-foto');
  assert.equal(await p.evaluate(()=>T.web),1);assert.deepEqual(p.errs,[]);
  // Auto-Stopp mit vorgestellter Uhr
  },async()=>{
  let p=await fresh();await p.clock.install();await p.reload();await p.click('#go');await p.waitForFunction(()=>document.getElementById('video').videoWidth>0);
  await p.clock.runFor(61000);assert.match(await p.textContent('#msg'),/Automatisch/);
  },async()=>{
  // Neustart der Kamera: Bild füllt weiterhin die ganze Fläche
  let p=await fresh();
  for(let i=0;i<2;i++){
    await p.click('#go');await p.waitForSelector('#view:not([hidden])');await p.waitForTimeout(300);
    const v=await p.evaluate(()=>{const c=document.getElementById('view'),b=c.getBoundingClientRect(),g=c.getContext('2d'),a=(x,y)=>g.getImageData(x,y,1,1).data[3];
      return [b.width===innerWidth,b.height===innerHeight,a(0,0),a(c.width-1,0),a(0,c.height-1),a(c.width-1,c.height-1)]});
    assert.deepEqual(v,[true,true,255,255,255,255]);
    if(i)await shot(p,'8-neustart');
    await p.click('#stop');assert.equal(await p.isHidden('#view'),true);assert.equal(await p.isVisible('#still'),true);await p.click('#stop');
  }
  assert.deepEqual(p.errs,[]);
  }];await Promise.all(jobs.map(j=>j()));
  await b.close();srv.close();console.log('Alle Prüfungen bestanden');
})().catch(e=>{console.error(e);process.exit(1)});
