// Prüft den Worker in der echten Cloudflare-Laufzeit (miniflare@4) mit nachgebildetem OpenRouter.
// Aufruf: NODE_PATH=<Ordner mit miniflare>/node_modules node tests/worker.test.js
const {Miniflare,Response}=require('miniflare'),fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
  const seen=[];let reply=()=>Response.json({choices:[{message:{content:'{"erkannt":true}'}}],usage:{cost:.0004}});
  const mk=(b)=>new Miniflare({modules:[{type:'ESModule',path:'worker.js',contents:fs.readFileSync(path.join(__dirname,'../worker/worker.js'),'utf8')}],compatibilityDate:'2026-08-01',
    durableObjects:{GUARD:{className:'Guard',useSQLite:true}},bindings:b,
    outboundService:async r=>{seen.push({url:r.url,auth:r.headers.get('authorization'),body:await r.json()});return reply()}});
  const O='https://wschmitza.github.io',mf=mk({OPENROUTER_API_KEY:'sk-test',ACCESS_CODE:'geheim-äöü-123'});
  const call=async(p,b={},{code='geheim-äöü-123',origin=O,ip='1.1.1.1',m=mf,method='POST'}={})=>{const r=await m.dispatchFetch('https://x'+p,{method,headers:{Origin:origin,'X-Code':encodeURIComponent(code),'CF-Connecting-IP':ip,'Content-Type':'application/json'},...(method==='POST'?{body:JSON.stringify(b)}:{})});return {st:r.status,cors:r.headers.get('access-control-allow-origin'),d:method==='OPTIONS'?0:await r.json()}};
  const model='anthropic/claude-haiku-5.5',image='data:image/jpeg;base64,AAAA';
  assert.equal((await call('/login')).st,200);
  assert.equal((await call('/login',{}, {origin:'https://boese.example'})).st,403);
  assert.equal((await call('/see',{},{method:'OPTIONS'})).cors,O);
  assert.equal((await call('/see',{model:'openai/gpt-6.3-astra',image})).d.error,'model');
  assert.equal((await call('/see',{model,image:'https://intern/x.jpg'})).d.error,'body');
  assert.equal((await call('/see',{model,image:'data:image/jpeg;base64,'+'A'.repeat(800000)})).st,413);
  assert.equal(seen.length,0,'bis hier kein bezahlter Aufruf');
  let r=await call('/see',{model,image,now:'Tasse',names:['Tasse',7]});assert.equal(r.st,200);assert.equal(r.d.kosten,.0004);
  assert.equal(seen[0].auth,'Bearer sk-test');assert.equal(seen[0].body.response_format.json_schema.strict,true);assert.ok(!JSON.stringify(r).includes('sk-test'));
  reply=()=>Response.json({choices:[{message:{content:'Text {"wert":{"wert":"1 €"}}',annotations:[{type:'url_citation',url_citation:{url:'https://a.de/x',title:'A'}}]}}]});
  r=await call('/facts',{model,name:'Tasse',kategorie:'Geschirr'});assert.deepEqual(r.d.quellen,[{url:'https://a.de/x',title:'A'}]);assert.equal(seen[1].body.tools[0].parameters.max_uses,2);
  for(const [st,e] of [[401,'key'],[402,'credits'],[429,'busy'],[500,'upstream']]){reply=()=>Response.json({error:{code:st,message:'x'}},{status:st});assert.equal((await call('/facts',{model,name:'T'})).d.error,e)}
  // Tageslimit Suchen: 5 verbraucht, weitere 55 frei; Minutenlimit greift zuerst
  const many=await Promise.all(Array.from({length:70},()=>call('/facts',{model,name:'T'})));
  assert.ok(many.some(x=>x.d.error==='minute'||x.d.error==='day'));assert.ok(seen.length<=61,'höchstens 60 bezahlte Aufrufe je Minute, waren '+seen.length);
  // Falscher Code: nach 5 Versuchen gesperrt, auch für den richtigen; andere Adresse bleibt frei
  for(let i=0;i<5;i++)assert.equal((await call('/login',{},{code:'falsch',ip:'2.2.2.2'})).st,401);
  assert.equal((await call('/login',{},{ip:'2.2.2.2'})).d.error,'locked');assert.equal((await call('/login')).st,200);
  const roh=mk({});assert.equal((await call('/login',{},{m:roh})).d.error,'setup');
  await mf.dispose();await roh.dispose();console.log('Worker: alle Prüfungen bestanden');
})().catch(e=>{console.error(e);process.exit(1)});
