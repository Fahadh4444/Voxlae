/** Deterministic synthetic browser contract: no SDK endpoint is contacted. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source = fs.readFileSync('src/lib/public-analytics.ts', 'utf8');
const code = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function fixture({url='https://voxlae.com/',referrer='',gpc=false,dnt='',optout=false,signedIn=false,storageFails=false}={}) {
  const listeners=new Map(), scripts=[], calls=[], navigations=[];
  const location=new URL(url); location.assign=value=>navigations.push(['assign',value]); location.replace=value=>navigations.push(['replace',value]);
  class Element { closest(){return this;} }
  class HTMLAnchorElement extends Element { constructor(href){super();this.href=href;} }
  const storage=new Map([['vx-analytics-opt-out',optout?'true':'false'],['accessToken',signedIn?'synthetic-session':'']]);
  const history={pushState(_state,_unused,value){if(value)location.href=new URL(value,location.href).href;},replaceState(_state,_unused,value){if(value)location.href=new URL(value,location.href).href;}};
  const window={addEventListener(name,callback){const l=listeners.get(name)||[];l.push(callback);listeners.set(name,l);},history,location};
  const document={referrer,createElement(){return {remove(){this.removed=true;}};},head:{appendChild(script){scripts.push(script);}}};
  const context={module:{exports:{}},exports:{},window,document,location,history,navigator:{globalPrivacyControl:gpc,doNotTrack:dnt},localStorage:{getItem(key){if(storageFails)throw Error('unavailable');return storage.get(key);}},Element,HTMLAnchorElement,URL,Set};
  context.exports=context.module.exports;vm.runInNewContext(code,context);
  const api=context.module.exports;
  const fire=(name,event={})=>(listeners.get(name)||[]).forEach(fn=>fn(event));
  return {api,window,history,location,scripts,calls,navigations,storage,fire,HTMLAnchorElement};
}
const policy=fixture().api;
for(const path of ['/','/about','/privacy','/pricing','/tools/engagement-rate-calculator','/guides/instagram-comment-to-dm','/compare/voxlae-vs-linkdm','/#creator-page'])assert.equal(policy.publicAnalyticsUrl(`https://voxlae.com${path}`),true,path);
for(const path of ['/signin','/signup','/email-verification','/account','/admin','/influencer/dashboard','/brand','/freelancer','/s/creator','/s/creator/offer/item','/f/legacy','/api/auth','/webhooks/instagram','/oauth/callback','/media/file','/future-page','/pricing?token=synthetic','/#access_token=synthetic','/tools/../account'])assert.equal(policy.publicAnalyticsUrl(`https://voxlae.com${path}`),false,path);
for(const origin of ['http://voxlae.com','https://www.voxlae.com','http://localhost:3000','http://127.0.0.1:3000','https://preview.workers.dev','https://voxlae.com.evil.test'])assert.equal(policy.publicAnalyticsUrl(`${origin}/`),false,origin);
for(const referrer of ['https://voxlae.com/signin','https://voxlae.com/s/creator','https://external.test/?token=synthetic','https://external.test/#secret','https://external.test/private/token-path','not-a-url'])assert.equal(policy.safeAnalyticsReferrer(referrer),false,referrer);
assert.equal(policy.safeAnalyticsReferrer('https://example.test/'),true);
for(const id of ['',"abc';alert(1)",'abcdef/123','UPPERCASE','short','a'.repeat(21)])assert.equal(policy.validClarityId(id),false);
for(const options of [{url:'http://localhost:3000/'},{url:'https://preview.workers.dev/'},{url:'https://voxlae.com/signin'},{url:'https://voxlae.com/?invite=synthetic'},{gpc:true},{dnt:'1'},{dnt:'yes'},{optout:true},{signedIn:true},{storageFails:true},{referrer:'https://voxlae.com/account'}]){const f=fixture(options);f.api.startPublicAnalytics('synthetic1',true);assert.equal(f.scripts.length,0,JSON.stringify(options));}
for(const [id,production]of [['',true],['synthetic1',false]]){const f=fixture();f.api.startPublicAnalytics(id,production);assert.equal(f.scripts.length,0);}
{
 const f=fixture();f.api.startPublicAnalytics('synthetic1',true);f.api.startPublicAnalytics('synthetic1',true);
 assert.equal(f.scripts.length,1);assert.equal(f.scripts[0].src,'https://www.clarity.ms/tag/synthetic1');assert.equal(f.scripts[0].async,true);assert.equal(f.scripts[0].referrerPolicy,'no-referrer');
 assert.equal(f.window.clarity.q,undefined,'No synthetic consent signal or custom identity is queued');
 f.window.clarity=(...args)=>f.calls.push(args);
 f.history.pushState({},'','/influencer/dashboard');assert.deepEqual(f.calls,[['stop']]);assert.equal(f.location.pathname,'/');assert.equal(f.navigations[0][1],'https://voxlae.com/influencer/dashboard');assert.equal(f.scripts[0].removed,true);assert.equal(f.window.clarity.v,'voxlae-disabled');
}
for(const target of ['/pricing?token=synthetic','/about','/signin']){const f=fixture();f.api.startPublicAnalytics('synthetic1',true);f.window.clarity=(...args)=>f.calls.push(args);f.history.replaceState({},'',target);assert.deepEqual(f.calls,[['stop']]);assert.equal(f.location.href,'https://voxlae.com/');assert.equal(f.navigations.length,1);}
for(const name of ['popstate','hashchange']){const f=fixture();f.api.startPublicAnalytics('synthetic1',true);f.window.clarity=(...args)=>f.calls.push(args);f.location.href='https://voxlae.com/#token=synthetic';f.fire(name);assert.deepEqual(f.calls,[['stop']]);}
for(const name of ['click','contextmenu']){const f=fixture();f.api.startPublicAnalytics('synthetic1',true);f.window.clarity=(...args)=>f.calls.push(args);f.fire(name,{target:new f.HTMLAnchorElement('https://external.test/?token=synthetic')});assert.deepEqual(f.calls,[['stop']]);}
for(const name of ['storage','focus']){const f=fixture();f.api.startPublicAnalytics('synthetic1',true);f.window.clarity=(...args)=>f.calls.push(args);f.storage.set('vx-analytics-opt-out','true');f.fire(name);assert.deepEqual(f.calls,[['stop']]);}
{
 const f=fixture();const stop=f.api.startPublicAnalytics('synthetic1',true);f.window.clarity=(...args)=>f.calls.push(args);f.fire('vx-analytics-opt-out');stop();assert.deepEqual(f.calls,[['stop']]);
}
assert.match(fs.readFileSync('src/components/layout/DocumentLayout.tsx','utf8'),/data-clarity-mask="true"/);
assert.doesNotMatch(fs.readFileSync('src/app/(product)/layout.tsx','utf8'),/PublicAnalytics/);
assert.match(fs.readFileSync('src/app/(marketing)/layout.tsx','utf8'),/<PublicAnalytics/);
console.log('PASS: public routes/hosts/config, URL/referrer exclusions, one loader, private navigation, query/hash/history, opt-out, GPC/DNT, masking boundary; no external analytics calls.');

// Replay the real loader's duplicate guard after stopping: no delayed tag/core can install.
{
 const f=fixture();const stop=f.api.startPublicAnalytics('synthetic1',true);stop();
 let appended=false,processed=false;
 const delayedTag=()=>{f.window.clarity('metadata',()=>{});if(f.window.clarity.v||f.window.clarity.t)return;appended=true;};
 const delayedCore=()=>{if(f.window.clarity?.v)return;processed=true;};
 delayedTag();delayedCore();assert.equal(appended,false);assert.equal(processed,false);
}
// The actual opt-out click must stop the SDK even when reads work but writes hit quota.
{
 let stopEvents=0,reloaded=false;
 const window={dispatchEvent(){stopEvents++;},location:{reload(){reloaded=true;}}};
 const nativeReact={...await import('react'),useState:()=>[false,()=>{}],useSyncExternalStore:()=>false};
 const loaded={exports:{}};
 const output=ts.transpileModule(fs.readFileSync('src/components/analytics/AnalyticsPreference.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const nativeRequire=(await import('node:module')).createRequire(import.meta.url);
 const require=name=>name==='react'?nativeReact:name==='@/lib/public-analytics'?{ANALYTICS_OPTOUT_KEY:'vx-analytics-opt-out'}:nativeRequire(name);
 vm.runInNewContext(output,{module:loaded,exports:loaded.exports,require,window,Event:class {},localStorage:{setItem(){throw Error('quota');}}});
 const tree=loaded.exports.default();const button=tree.props.children.find(child=>child?.type==='button');button.props.onClick();
 assert.equal(stopEvents,1);assert.equal(reloaded,false);
}
console.log('PASS: delayed tag/core cannot restart after shutdown; storage quota cannot bypass the opt-out control.');
