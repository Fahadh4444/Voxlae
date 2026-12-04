/** Deterministic editor/recovery/image boundary checks. No database, browser or services. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
const require=createRequire(import.meta.url),root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),cache=new Map();
// Use the installed TypeScript compiler; keep this script runnable with plain node.
function load(path,substitutions){
  const filename=resolve(root,/\.tsx?$/.test(path)?path:`${path}.ts`);if(!substitutions&&cache.has(filename))return cache.get(filename).exports;
  const loaded={exports:{}};if(!substitutions)cache.set(filename,loaded);
  const output=ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  new Function('require','module','exports',output)(name=>substitutions&&Object.hasOwn(substitutions,name)?substitutions[name]:name.startsWith('.')?load(resolve(dirname(filename),name)):require(name),loaded,loaded.exports);
  return loaded.exports;
}
const {newStoreDocument}=load('src/domains/store/types');
const {documentSchema,recoverableDocumentSchema}=load('src/domains/store/validation');
const {recoverDraft,restoreRemovedItem,validationField}=load('src/domains/store/draft');
const {cropRectangle,isStoreImageDataUrl,MAX_IMAGE_DATA_URL_LENGTH,MAX_STORE_DOCUMENT_BYTES,MAX_STORE_REQUEST_BYTES,jsonBytes}=load('src/domains/store/images');
const {readStoreRequest,StoreRequestTooLarge}=load('src/domains/store/request');
const item=(id='00000000-0000-4000-8000-000000000001')=>({id,type:'link',title:'',description:'',url:'https://',imageUrl:'',priceLabel:'',visible:true});
const server={id:'store',version:4,draft:newStoreDocument('Saved creator')};
const unfinished={...server.draft,displayName:'  work in progress  ',items:[item()],appearance:{...server.draft.appearance,accent:'#12'},socials:[{platform:'Instagram',url:'https://insta'}]};
assert.equal(documentSchema.safeParse(unfinished).success,false,'incomplete content cannot be saved/published');
assert.equal(recoverableDocumentSchema.safeParse(unfinished).success,true);
let recovery=recoverDraft(server,JSON.stringify({version:4,document:unfinished}));
assert.deepEqual(recovery.document,unfinished,'recover incomplete text without trimming or dropping it');assert.equal(recovery.conflict,false);assert.equal(recovery.recovered,true);
recovery=recoverDraft({...server,version:5},JSON.stringify({version:4,document:unfinished}));
assert.deepEqual(recovery.document,unfinished);assert.equal(recovery.version,4,'never silently advance a stale local version');assert.equal(recovery.conflict,true);
for(const raw of [null,'{','null',JSON.stringify({version:4,document:{items:[]}}),JSON.stringify({version:0,document:unfinished})])assert.deepEqual(recoverDraft(server,raw).document,server.draft);
assert.equal(validationField(['items',0,'url'],unfinished),`item-${unfinished.items[0].id}-url`);
assert.equal(validationField(['socials',0,'url'],unfinished),'social-Instagram');assert.equal(validationField(['appearance','accent'],unfinished),'appearance.accent');
const first=item(),second=item('00000000-0000-4000-8000-000000000002'),third=item('00000000-0000-4000-8000-000000000003');
assert.deepEqual(restoreRemovedItem([first,third],{item:second,index:1}),[first,second,third]);
assert.equal(restoreRemovedItem([first],{item:first,index:0}).length,1,'undo never duplicates IDs');
assert.equal(restoreRemovedItem(Array.from({length:100},(_,i)=>({...first,id:String(i)})),{item:second,index:2}).length,100);
assert.deepEqual(cropRectangle(1600,800,1,1,50,50),{x:400,y:0,width:800,height:800});
assert.deepEqual(cropRectangle(1600,800,1,2,100,100),{x:1200,y:400,width:400,height:400});
assert.deepEqual(cropRectangle(800,1600,2,1,0,100),{x:0,y:1200,width:800,height:400});
// Real 1×1 JPEG and WebP raster fixtures. Signatures/mime/size are checked separately.
const jpeg='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=';
const webp='data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';
assert.ok(isStoreImageDataUrl(jpeg));assert.ok(isStoreImageDataUrl(webp));
// Exercise the real crop button handler with controlled React hooks and a canvas boundary.
// A rejected Store update must preserve the selected source/crop so the creator can retry.
async function cropSubmission(accepted){
  const source={naturalWidth:800,naturalHeight:800};const states=[];let stateIndex=0,refIndex=0,focuses=0;const submitted=[];const uploads=[];
  const canvasElement={toBlob:(done,type)=>done(new Blob(['photo'],{type}))};
  const refs=[{current:canvasElement},{current:{focus:()=>focuses++}},{current:0},{current:null}];
  const hooks={useId:()=> 'crop-check',useEffect:()=>{},useRef:()=>refs[refIndex++],useState:initial=>{const at=stateIndex++;states[at]=at===0?source:at===1?'blob:photo':initial;return [states[at],value=>{states[at]=typeof value==='function'?value(states[at]):value;}];}};
  const hosted='/media/00000000-0000-4000-8000-000000000001.webp';
  const ImageField=load('src/components/store/StoreImageField.tsx',{'react':hooks,'./StoreField':{StoreField:()=>null},'@/domains/store/images':load('src/domains/store/images'),'@/domains/store/media-path':load('src/domains/store/media-path'),'@/api/store':{uploadStoreImage:async(photo,kind)=>{uploads.push([photo.type,kind]);return {url:hosted};}}}).default;
  const tree=ImageField({label:'Profile image',kind:'avatar',value:'',fieldKey:'avatarUrl',onChange:value=>{submitted.push(value);return accepted;}});
  const findCrop=element=>{if(!element||typeof element!=='object')return null;if(element.type==='button'&&element.props.children==='Use this crop')return element;for(const child of [element.props?.children].flat(Infinity)){const found=findCrop(child);if(found)return found;}return null;};
  const cropButton=findCrop(tree);assert.ok(cropButton,'real component exposes its crop action');await cropButton.props.onClick();
  assert.deepEqual(uploads,[['image/webp','avatar']],'the crop is uploaded as WebP');
  assert.deepEqual(submitted,[hosted],'the Store keeps only the hosted photo path');assert.equal(states[7],false,'processing completes after either result');
  return {image:states[0],objectUrl:states[1],problem:states[5],focuses,source};
}
const rejectedCrop=await cropSubmission(false);assert.equal(rejectedCrop.image,rejectedCrop.source,'rejection keeps the selected image');assert.equal(rejectedCrop.objectUrl,'blob:photo','rejection keeps the preview source');assert.match(rejectedCrop.problem,/couldn’t be added/);assert.equal(rejectedCrop.focuses,0,'rejection does not cancel the crop editor');
for(const accepted of [true,undefined]){const savedCrop=await cropSubmission(accepted);assert.equal(savedCrop.image,null);assert.equal(savedCrop.objectUrl,null);assert.equal(savedCrop.problem,null);assert.equal(savedCrop.focuses,1,'accepted crop closes and restores picker focus');}
// Hosted photo paths are accepted; look-alikes are not.
for(const path of ['/media/00000000-0000-4000-8000-000000000001.webp','/media/00000000-0000-4000-8000-000000000001.jpg'])assert.equal(documentSchema.safeParse({...server.draft,avatarUrl:path}).success,true,path);
for(const path of ['/media/../etc/passwd','/media/x.webp','/media/00000000-0000-4000-8000-000000000001.png','/mediaX/00000000-0000-4000-8000-000000000001.webp','//evil.com/a.webp'])assert.equal(documentSchema.safeParse({...server.draft,avatarUrl:path}).success,false,path);
{const {uploadedImageType}=load('src/domains/store/images');assert.equal(uploadedImageType(Buffer.from(webp.split(',')[1],'base64')),'webp');assert.equal(uploadedImageType(Buffer.from(jpeg.split(',')[1],'base64')),'jpeg');assert.equal(uploadedImageType(Buffer.from('<svg></svg>')),null);}

assert.equal(documentSchema.safeParse({...server.draft,avatarUrl:jpeg,coverUrl:webp,items:[{...first,title:'Image link',url:'https://example.com',imageUrl:webp}]}).success,true);
for(const url of ['data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=','data:text/html;base64,PGgxPng8L2gxPg==','data:image/png;base64,aGVsbG8=','data:image/jpeg;base64,aGVsbG8=',jpeg.replace('image/jpeg','image/webp'),webp+'\n',jpeg+'A'.repeat(MAX_IMAGE_DATA_URL_LENGTH),'javascript:alert(1)','https://user:pass@example.com/img.jpg'])assert.equal(documentSchema.safeParse({...server.draft,avatarUrl:url}).success,false,url.slice(0,50));
assert.equal(documentSchema.safeParse({...server.draft,avatarUrl:'https://example.com/photo.jpg'}).success,true);
// Exact encoded-image cap uses a valid JPEG with an inert COM segment before the image data.
function paddedJpeg(targetLength){const data=Buffer.from(jpeg.split(',')[1],'base64');const chunks=[data.subarray(0,2)];let left=targetLength-data.length;while(left>=4){const segment=Math.min(left,65537);const comment=Buffer.alloc(segment);comment[0]=255;comment[1]=254;comment.writeUInt16BE(segment-2,2);chunks.push(comment);left-=segment;}assert.equal(left,0);chunks.push(data.subarray(2));return 'data:image/jpeg;base64,'+Buffer.concat(chunks).toString('base64');}
const imageAtLimit=paddedJpeg(Math.floor((MAX_IMAGE_DATA_URL_LENGTH-'data:image/jpeg;base64,'.length)/4)*3);
assert.ok(isStoreImageDataUrl(imageAtLimit));assert.equal(isStoreImageDataUrl(imageAtLimit+'AAAA'),false);
// Total byte budget includes multibyte text and every inline image.
const big={...server.draft,items:Array.from({length:7},(_,i)=>({...first,id:`00000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`,title:'Working link',url:'https://example.com',imageUrl:imageAtLimit}))};
assert.ok(jsonBytes(big)>MAX_STORE_DOCUMENT_BYTES);assert.equal(documentSchema.safeParse(big).success,false);
const exact={...big,items:big.items.slice(0,6),bio:''};
const remaining=MAX_STORE_DOCUMENT_BYTES-jsonBytes({...exact,coverUrl:''});
// A JPEG data URL length advances by 4; the bio supplies the remaining 0–3 bytes.
const desired=Math.floor((remaining-'data:image/jpeg;base64,'.length)/4)*3;
exact.coverUrl=paddedJpeg(desired);exact.bio='a'.repeat(MAX_STORE_DOCUMENT_BYTES-jsonBytes(exact));
assert.equal(jsonBytes(exact),MAX_STORE_DOCUMENT_BYTES);assert.equal(documentSchema.safeParse(exact).success,true,'exact document cap is accepted');
assert.equal(documentSchema.safeParse({...exact,bio:exact.bio+'a'}).success,false,'next document byte is rejected');
const oversized=Buffer.from(jpeg.split(',')[1],'base64');const sof=oversized.indexOf(Buffer.from([255,192]));assert.ok(sof>0);oversized.writeUInt16BE(2049,sof+5);
assert.equal(isStoreImageDataUrl('data:image/jpeg;base64,'+oversized.toString('base64')),false,'image dimensions are bounded');

assert.equal(jsonBytes({text:'é'}),13);
assert.deepEqual(await readStoreRequest(new Request('http://local',{method:'PUT',body:'{"version":1}'})),{version:1});
await assert.rejects(()=>readStoreRequest(new Request('http://local',{method:'PUT',body:'{'})),SyntaxError);
await assert.rejects(()=>readStoreRequest(new Request('http://local',{method:'PUT',headers:{'content-length':String(MAX_STORE_REQUEST_BYTES+1)},body:'{}'})),StoreRequestTooLarge);
// No Content-Length: count chunked bytes, accept exact cap, reject the next byte.
const body='"'+'a'.repeat(MAX_STORE_REQUEST_BYTES-2)+'"';assert.equal((await readStoreRequest(new Request('http://local',{method:'PUT',body}))).length,MAX_STORE_REQUEST_BYTES-2);
await assert.rejects(()=>readStoreRequest(new Request('http://local',{method:'PUT',body:body+' '})),StoreRequestTooLarge);

// Offers: digital products and 1:1 sessions.
const {newOffer,formatPrice,offerAction,isOfferType}=load('src/domains/store/types');
const {offerKindLabel,checkoutHost,includesList}=load('src/domains/store/offers');
const {offerStructuredData,storeIndexingIssues}=load('src/domains/store/seo');
const {parsePrice,priceText}=load('src/components/store/StoreItemFields.tsx',{'react':{useId:()=>'id',useState:v=>[typeof v==='function'?v():v,()=>{}]},'./StoreField':{},'./StoreImageField':{default:()=>null},'@/domains/store/types':load('src/domains/store/types')});
const offerItem=(type,patch={})=>({...first,type,title:'Preset pack',url:'https://rzp.io/l/abc',offer:{...newOffer(type),price:49900,...patch}});
assert.equal(documentSchema.safeParse({...server.draft,items:[offerItem('digital')]}).success,true,'priced digital product is valid');
assert.equal(documentSchema.safeParse({...server.draft,items:[offerItem('session')]}).success,true,'session with default 30 minutes is valid');
assert.equal(documentSchema.safeParse({...server.draft,items:[offerItem('digital',{price:0})]}).success,true,'free offers are allowed');
const offerIssue=(item)=>{const result=documentSchema.safeParse({...server.draft,items:[item]});assert.equal(result.success,false);return result.error.issues[0];};
let issue=offerIssue(offerItem('digital',{price:null}));assert.deepEqual(issue.path,['items',0,'offer','price']);assert.match(issue.message,/Add a price/);
assert.equal(validationField(issue.path,{items:[first]}),`item-${first.id}-offer.price`,'nested offer fields map to their editor field');
for(const price of [-1,12.5,50_000_001])assert.equal(documentSchema.safeParse({...server.draft,items:[offerItem('digital',{price})]}).success,false,`price ${price}`);
issue=offerIssue({...offerItem('digital'),url:''});assert.deepEqual(issue.path,['items',0,'url']);assert.match(issue.message,/checkout link/);
issue=offerIssue({...offerItem('session'),url:''});assert.match(issue.message,/booking/);
issue=offerIssue(offerItem('session',{durationMinutes:null}));assert.deepEqual(issue.path,['items',0,'offer','durationMinutes']);
assert.equal(documentSchema.safeParse({...server.draft,items:[offerItem('session',{durationMinutes:37})]}).success,false,'only listed session lengths');
assert.equal(documentSchema.safeParse({...server.draft,items:[offerItem('digital',{durationMinutes:30})]}).success,false,'products have no session length');
assert.equal(documentSchema.safeParse({...server.draft,items:[offerItem('digital',{currency:'EUR'})]}).success,false,'only supported currencies');
assert.equal(documentSchema.safeParse({...server.draft,items:[{...offerItem('digital'),offer:undefined}]}).success,false,'offers need offer details');
assert.equal(documentSchema.safeParse({...server.draft,items:[{...first,title:'Link',url:'https://example.com',offer:newOffer('digital')}]}).success,false,'links cannot carry a price');
assert.equal(documentSchema.safeParse({...server.draft,items:[{...first,title:'Old link',url:'https://example.com'}]}).success,true,'saved documents without offers stay valid');
assert.equal(recoverableDocumentSchema.safeParse({...server.draft,items:[{...first,type:'session',offer:{...newOffer('session'),price:null,durationMinutes:null}}]}).success,true,'incomplete offers can be recovered');
assert.equal(formatPrice(49900,'INR'),'₹499');assert.equal(formatPrice(49950,'INR'),'₹499.50');assert.equal(formatPrice(150000000,'INR'),'₹15,00,000');assert.equal(formatPrice(1999,'USD'),'$19.99');assert.equal(formatPrice(0,'INR'),'Free');assert.equal(formatPrice(null,'INR'),'');
assert.equal(offerAction({type:'digital',offer:newOffer('digital')}),'Buy now');assert.equal(offerAction({type:'session',offer:{...newOffer('session'),price:0}}),'Book for free');assert.equal(offerAction({type:'session',offer:{...newOffer('session'),buttonLabel:' Grab a slot '}}),'Grab a slot');
assert.equal(offerKindLabel({type:'session',offer:newOffer('session')}),'1:1 session · 30 min');assert.equal(offerKindLabel({type:'digital',offer:{...newOffer('digital'),format:'PDF'}}),'Digital product · PDF');
assert.equal(checkoutHost('https://www.rzp.io/l/x'),'rzp.io');assert.equal(checkoutHost('javascript:alert(1)'),'');assert.equal(checkoutHost('not a url'),'');
assert.deepEqual(includesList('• One\n\n- Two \n  * Three'),['One','Two','Three']);
assert.equal(isOfferType('digital')&&isOfferType('session')&&!isOfferType('product'),true);
for(const [text,amount] of [['499',49900],['499.5',49950],['1,499.99',149999],['₹ 99',9900],['',null],['0',0]])assert.equal(parsePrice(text),amount,text);
for(const [text,amount] of [['1,000',100000],['15,00,000',150000000],['1,50,000.50',15000050]])assert.equal(parsePrice(text),amount,text);
for(const text of ['abc','1.234','-5','1e3','4,99','1,2345','12,34'])assert.ok(Number.isNaN(parsePrice(text)),text);
assert.equal(priceText(49900),'499');assert.equal(priceText(49950),'499.50');assert.equal(priceText(null),'');
const published={id:'s',slug:'creator',indexable:true,publishedAt:'2026-12-04T00:00:00.000Z',document:{...server.draft,displayName:'Creator',bio:'A bio that is long enough to count.',items:[offerItem('digital'),offerItem('session',{price:0}),{...first,id:'00000000-0000-4000-8000-000000000009',title:'Link',url:'https://example.com'}]}};
const product=offerStructuredData(published,published.document.items[0],'https://voxlae.com');
assert.equal(product['@type'],'Product');assert.equal(product.offers.price,'499.00');assert.equal(product.offers.priceCurrency,'INR');assert.equal(product.url,`https://voxlae.com/s/creator/o/${first.id}`);
assert.equal(offerStructuredData(published,published.document.items[1],'https://voxlae.com')['@type'],'Service');
assert.equal(offerStructuredData(published,{...offerItem('digital'),imageUrl:webp},'https://voxlae.com').image,undefined,'inline images are not emitted as structured-data URLs');
assert.deepEqual(storeIndexingIssues(published.document,true),[],'offers count toward search eligibility');
console.log('PASS: offer validation/pricing/labels/structured data, unfinished/stale draft recovery, field paths, undo ordering/limits, crop geometry/rejected-update retention, raster image validation, image/document budgets and streamed request caps.');
