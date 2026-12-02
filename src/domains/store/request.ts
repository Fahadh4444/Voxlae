import { MAX_STORE_REQUEST_BYTES } from './images';

export class StoreRequestTooLarge extends Error {}
/** Count streamed bytes too: Content-Length can be missing or untrusted. */
export async function readStoreRequest(request: Request): Promise<unknown> {
  const length=request.headers.get('content-length');
  if(length&&Number(length)>MAX_STORE_REQUEST_BYTES)throw new StoreRequestTooLarge();
  const reader=request.body?.getReader();if(!reader)throw new SyntaxError('Missing JSON');
  const chunks:Uint8Array[]=[];let size=0;
  try {
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_STORE_REQUEST_BYTES){await reader.cancel().catch(()=>{});throw new StoreRequestTooLarge();}chunks.push(value);}
  }finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
