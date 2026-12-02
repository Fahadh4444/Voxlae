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
function cropSubmission(accepted){
  const source={naturalWidth:800,naturalHeight:800};const states=[];let stateIndex=0,refIndex=0,focuses=0;const submitted=[];
  const refs=[{current:{}},{current:{focus:()=>focuses++}},{current:0},{current:null}];
  const hooks={useId:()=> 'crop-check',useEffect:()=>{},useRef:()=>refs[refIndex++],useState:initial=>{const at=stateIndex++;states[at]=at===0?source:at===1?'blob:photo':initial;return [states[at],value=>{states[at]=typeof value==='function'?value(states[at]):value;}];}};
  const ImageField=load('src/components/store/StoreImageField.tsx',{'react':hooks,'./StoreField':{StoreField:()=>null},'@/domains/store/images':load('src/domains/store/images')}).default;
  const previous=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>({drawImage:()=>{}}),toDataURL:()=>webp})};
  try{
    const tree=ImageField({label:'Profile image',kind:'avatar',value:'',fieldKey:'avatarUrl',onChange:value=>{submitted.push(value);return accepted;}});
    const findCrop=element=>{if(!element||typeof element!=='object')return null;if(element.type==='button'&&element.props.children==='Use this crop')return element;for(const child of [element.props?.children].flat(Infinity)){const found=findCrop(child);if(found)return found;}return null;};
    const cropButton=findCrop(tree);assert.ok(cropButton,'real component exposes its crop action');cropButton.props.onClick();
  }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
  assert.deepEqual(submitted,[webp]);assert.equal(states[7],false,'processing completes after either result');
  return {image:states[0],objectUrl:states[1],problem:states[5],focuses,source};
}
const rejectedCrop=cropSubmission(false);assert.equal(rejectedCrop.image,rejectedCrop.source,'rejection keeps the selected image');assert.equal(rejectedCrop.objectUrl,'blob:photo','rejection keeps the preview source');assert.match(rejectedCrop.problem,/1\.5 MB/);assert.equal(rejectedCrop.focuses,0,'rejection does not cancel the crop editor');
for(const accepted of [true,undefined]){const savedCrop=cropSubmission(accepted);assert.equal(savedCrop.image,null);assert.equal(savedCrop.objectUrl,null);assert.equal(savedCrop.problem,null);assert.equal(savedCrop.focuses,1,'accepted crop closes and restores picker focus');}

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
console.log('PASS: unfinished/stale draft recovery, field paths, undo ordering/limits, crop geometry/rejected-update retention, raster image validation, image/document budgets and streamed request caps.');
