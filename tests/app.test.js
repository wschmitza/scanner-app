// Vollbild-App mit Schein-Kamera und nachgebildetem Worker. Aufruf: node tests/app.test.js [Ordner für Screenshots]
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const out=process.argv[2],root=path.join(__dirname,'..'),T={html:'text/html',js:'text/javascript',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2',webmanifest:'application/manifest+json'};
(async()=>{
  const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url);if(!f.startsWith(root)||!fs.existsSync(f)){r.statusCode=404;return r.end()}r.setHeader('content-type',T[f.split('.').pop()]||'text/plain');r.end(fs.readFileSync(f))}).listen(0);
  const url='http://localhost:'+srv.address().port+'/';
  const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  const OBJ={erkannt:true,gleich:false,name:'Espressokocher Moka Express',kategorie:'Küchengerät',material:'Aluminium',sicherheit:'hoch',person:false,box:[.2,.2,.55,.3]};
  const FACT={material:{wert:'Aluminiumguss',status:'belegt',quelle:'https://www.beispiel.de/kanne/'},herkunft:{wert:'Italien',status:'belegt',quelle:'https://erfunden.example/x'},alter:{wert:'Entwurf von 1933',status:'schaetzung',quelle:null},wert:{wert:'25 bis 40 Euro neu',status:'belegt',quelle:'https://beispiel.de/kanne'}};
  const fresh=async({auto='1',code='test-code-123',see,facts,ms=150}={})=>{
    const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();
    p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>/Content Security/.test(m.text())&&p.errs.push(m.text()));
    const t=p.T={login:0,see:0,facts:0,active:0,max:0,now:[],bodies:[]};
    await p.route('https://film-scanner.wschmitza.workers.dev/**',async r=>{const q=r.request();const h={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
      if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:h});
      const k=new URL(q.url()).pathname.slice(1),bd=q.postDataJSON();t[k]++;t.active++;t.max=Math.max(t.max,t.active);t.bodies.push(bd);if(k==='see')t.now.push(bd.now);
      await new Promise(x=>setTimeout(x,ms));t.active--;
      const d=q.headers()['x-code']!=='test-code-123'?{error:'code'}:k==='login'?{ok:true}:k==='see'?(see?see(t.see,bd):{raw:{...OBJ,gleich:bd.now===OBJ.name},kosten:.0004}):facts?facts(t.facts):{raw:FACT,kosten:.018,quellen:[{url:'https://beispiel.de/kanne',title:'<img src=x onerror=window.XSS=1> Kanne'},{url:'javascript:alert(1)',title:'böse'}]};
      await r.fulfill({status:d.error?502:200,headers:h,contentType:'application/json',body:JSON.stringify(d)}).catch(()=>{})});
    await p.addInitScript(([a,k])=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('filmscanner.app.v1.auto',a);if(k)localStorage.setItem('filmscanner.app.v1.code',k)},[auto,code]);
    await p.goto(url);return p};
  const shot=(p,n)=>out&&p.screenshot({path:path.join(out,n+'.png')}),wait=ms=>new Promise(r=>setTimeout(r,ms));
  const cam=async p=>{await p.click('#go');await p.waitForSelector('#view:not([hidden])')},cls=(p,k)=>p.$eval('#f-'+k,e=>e.className);
  const until=async(f,m)=>{for(let i=0;i<120;i++){if(await f())return;await wait(100)}assert.fail(m)};
  const jobs=[async()=>{ // Zugangscode
    const p=await fresh({code:''});await shot(p,'a-code');assert.equal(await p.isVisible('#go'),false);
    await p.fill('#code','falsch');await p.click('#enter');await until(async()=>/stimmt nicht/.test(await p.textContent('#msg0')),'falscher Code');assert.equal(await p.isVisible('#go'),false);
    await p.fill('#code','test-code-123');await p.click('#enter');await p.waitForSelector('#go');await wait(400);await shot(p,'b-start');assert.deepEqual(p.errs,[]);
  },async()=>{ // Dauer-Scan
    const p=await fresh();await cam(p);await until(async()=>p.T.facts===1&&await p.$('#f-wert.ok'),'Fakten');
    assert.equal(p.T.see,2,'neues Objekt erst nach zwei gleichen Erkennungen');await wait(900);await shot(p,'c-auto');
    assert.equal(await cls(p,'herkunft'),'unk','erfundene Quelle');assert.equal(await cls(p,'alter'),'est');assert.equal(await p.locator('#src a').count(),1);assert.equal(await p.evaluate(()=>window.XSS),undefined);
    await until(()=>p.T.see>=4,'läuft weiter');assert.equal(p.T.facts,1,'gleiches Objekt: keine zweite Suche');assert.equal(p.T.max,1,'nie parallel');
    assert.equal(p.T.now.at(-1),OBJ.name);await p.click('#close');const n=p.T.see;await until(()=>p.T.see>n+1,'weiter');assert.equal(await p.isVisible('#panel'),false,'geschlossen bleibt zu');
    await p.click('#stop');const m=p.T.see;await wait(2500);assert.equal(p.T.see,m,'nach Stopp keine Aufrufe');assert.deepEqual(p.errs,[]);
  },async()=>{ // wechselndes Objekt löst zweite Suche aus, wackelnde Namen nicht
    const p=await fresh({see:n=>({raw:{...OBJ,name:n<=2?'Tasse':n<=5?'Ding '+n:'Buch'}})});await cam(p);await until(()=>p.T.see>=6,'6 Bilder');assert.equal(p.T.facts,1);await until(()=>p.T.facts===2,'Buch');assert.equal(p.T.max,1);
  },async()=>{ // von Hand
    const p=await fresh({auto:'0'});await cam(p);await wait(2500);assert.equal(p.T.see,0,'ohne Auto kein Aufruf');await p.click('#scan');await until(()=>p.$('#f-wert.ok'),'Fakten');assert.equal(p.T.see,1);
    await p.click('#scan');await wait(900);assert.equal(p.T.facts,1,'Speicher');await p.click('#auto');await until(()=>p.T.see>=3,'Auto an');
  },async()=>{ // Handscan während stillem Auto-Bild
    const p=await fresh({ms:900});await cam(p);await until(()=>p.T.see===1,'Bild');await p.click('#scan');await until(()=>p.$('#f-wert.ok'),'Fakten');assert.equal(p.T.facts,1);
  },async()=>{ // Guthaben leer
    const p=await fresh({see:()=>({error:'credits'})});await cam(p);await until(async()=>/aufgebraucht/.test(await p.textContent('#msg')),'Meldung');await wait(2500);assert.equal(p.T.see,1,'keine Endlosschleife');assert.equal(await p.textContent('#auto'),'Auto aus');await shot(p,'d-guthaben');
  },async()=>{ // vorübergehende Störung
    const p=await fresh({see:()=>({error:'upstream'})});await cam(p);await until(async()=>await p.textContent('#auto')==='Auto aus','nach 3 Fehlern');assert.equal(p.T.see,3);
  },async()=>{ // Person
    const p=await fresh({see:()=>({raw:{...OBJ,name:'Person',person:true}})});await cam(p);await p.waitForSelector('#panel:not([hidden])');await wait(500);assert.equal(p.T.facts,0);
  },async()=>{ // Auto-Stopp trotz laufendem Dauer-Scan
    const p=await fresh();await p.clock.install();await p.reload();await cam(p);for(let i=0;i<80&&!/Automatisch/.test(await p.textContent('#msg'));i++){await p.clock.runFor(2000);await wait(30)}
    assert.match(await p.textContent('#msg'),/Automatisch/);await p.click('#scan');await p.waitForSelector('#view:not([hidden])');
    const v=await p.evaluate(()=>{const c=document.getElementById('view'),r=c.getBoundingClientRect();return [r.width===innerWidth,r.height===innerHeight]});assert.deepEqual(v,[true,true]);
  },async()=>{ // Installierte App: Wurzel 100vh (den iOS-Fehler selbst kann Chromium nicht nachstellen), Rahmen unter den Messwerten
    const p=await fresh({auto:'0'}),c=await p.context().newCDPSession(p);await c.send('Emulation.setEmulatedMedia',{features:[{name:'display-mode',value:'standalone'}]});
    assert.ok(await p.evaluate(()=>[...document.styleSheets].some(s=>[...s.cssRules].some(r=>/display-mode: ?standalone/.test(r.conditionText||'')&&/100vh/.test(r.cssText)))));
    await p.setViewportSize({width:393,height:793});await cam(p);await p.setViewportSize({width:393,height:852});await wait(500);
    const v=await p.evaluate(()=>{const g=i=>document.getElementById(i).getBoundingClientRect();return [g('view').bottom,document.getElementById('view').height,g('ret').top>g('tele').bottom,g('scan').bottom>800]});
    assert.deepEqual(v,[852,1704,true,true],'Bild wächst mit, wenn iOS die App vergrößert');assert.deepEqual(p.errs,[]);
  },async()=>{ // Foto
    const p=await fresh();await p.setInputFiles('#file',path.join(root,'icons/icon-512.png'));await until(()=>p.$('#f-wert.ok'),'Fakten');assert.equal(p.T.see,1);assert.deepEqual(p.errs,[]);
  }];
  await Promise.all(jobs.map(j=>j()));await b.close();srv.close();console.log('App: alle Prüfungen bestanden');
})().catch(e=>{console.error(e);process.exit(1)});
