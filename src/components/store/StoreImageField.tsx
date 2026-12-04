/* eslint-disable @next/next/no-img-element -- Small creator images are processed locally; no server image fetches. */
'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { StoreField } from './StoreField';
import { cropRectangle } from '@/domains/store/images';
import { isStoreMediaPath, MAX_MEDIA_BYTES } from '@/domains/store/media-path';
import { uploadStoreImage } from '@/api/store';

type Props={label:string;value:string;onChange:(value:string)=>boolean|void;kind:'avatar'|'cover'|'item';error?:string;fieldKey:string;onBlur?:()=>void;placeholder?:string};
const Camera=()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.8A1.5 1.5 0 0 1 10.5 3.5h3a1.5 1.5 0 0 1 1.2.7L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.2"/></svg>;
const Picture=()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 9"/></svg>;
const OUTPUT={avatar:[512,512],cover:[1200,500],item:[800,800]} as const;

export default function StoreImageField({label,value,onChange,kind,error,fieldKey,onBlur,placeholder}:Props) {
  const id=useId();const canvas=useRef<HTMLCanvasElement>(null);const picker=useRef<HTMLInputElement>(null);
  const [image,setImage]=useState<HTMLImageElement|null>(null);const [objectUrl,setObjectUrl]=useState<string|null>(null);
  const [zoom,setZoom]=useState(1);const [x,setX]=useState(50);const [y,setY]=useState(50);
  const [problem,setProblem]=useState<string|null>(null);const [loading,setLoading]=useState(false);const [applying,setApplying]=useState(false);
  const selection=useRef(0);const editor=useRef<HTMLDivElement>(null);
  // Appended after the existing hooks: the editor test drives this component by hook order.
  const [showUrl,setShowUrl]=useState(false);
  const [width,height]=OUTPUT[kind];const inline=value.startsWith('data:')||isStoreMediaPath(value);
  useEffect(()=>()=>{selection.current++;},[]);
  useEffect(()=>()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);},[objectUrl]);
  useEffect(()=>{
    if(!image||!canvas.current)return;
    const context=canvas.current.getContext('2d');if(!context)return;
    const crop=cropRectangle(image.naturalWidth,image.naturalHeight,width/height,zoom,x,y);
    context.fillStyle='#ffffff';context.fillRect(0,0,width,height);
    context.drawImage(image,crop.x,crop.y,crop.width,crop.height,0,0,width,height);
  },[image,zoom,x,y,width,height]);
  useEffect(()=>{if(image)editor.current?.focus();},[image]);
  const cancel=()=>{selection.current++;setImage(null);setObjectUrl(null);setLoading(false);picker.current?.focus();};
  const choose=async(file:File|undefined)=>{
    if(!file)return;
    const attempt=++selection.current;setProblem(null);setImage(null);
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024){setProblem('Choose a JPEG, PNG or WebP photo under 15 MB.');setLoading(false);return;}
    setLoading(true);const url=URL.createObjectURL(file);setObjectUrl(url);
    const photo=new Image();photo.decoding='async';photo.src=url;
    try {
      await photo.decode();if(attempt!==selection.current)return;
      if(photo.naturalWidth>12000||photo.naturalHeight>12000||photo.naturalWidth*photo.naturalHeight>50_000_000)throw new Error('This photo is too large. Choose a photo below 50 megapixels and 12,000 pixels per side.');
      setZoom(1);setX(50);setY(50);setImage(photo);
    }catch(error){if(attempt===selection.current){setProblem(error instanceof Error&&error.message.startsWith('This photo')?error.message:'This photo could not be opened. Try another JPEG, PNG or WebP image.');setObjectUrl(null);}}
    finally{if(attempt===selection.current)setLoading(false);}
  };
  const apply=async()=>{
    const source=canvas.current;if(!source)return;setApplying(true);setProblem(null);
    try{
      // Canvas re-encoding strips metadata and keeps only the selected crop. The photo goes to Voxlae's
      // photo storage; the Store keeps just its /media link.
      const encode=(type:string,quality:number)=>new Promise<Blob|null>(resolve=>source.toBlob(resolve,type,quality));
      let photo:Blob|null=null;
      for(const quality of [.86,.74,.6]){
        photo=await encode('image/webp',quality);
        if(photo&&photo.type!=='image/webp')photo=await encode('image/jpeg',quality);
        if(photo&&photo.size<=MAX_MEDIA_BYTES)break;
      }
      if(!photo)throw new Error('Image processing is unavailable in this browser. Use an image URL instead.');
      if(photo.size>MAX_MEDIA_BYTES)throw new Error('This crop is still too large. Zoom in further or choose a simpler photo.');
      const {url}=await uploadStoreImage(photo,kind);
      if(onChange(url)===false){setProblem('This photo couldn’t be added to your Store. Try again.');return;}
      cancel();
    }catch(error){setProblem(error instanceof Error?error.message:'Could not upload this photo. Try again.');}
    finally{setApplying(false);}
  };
  const urlVisible=showUrl||Boolean(error)||(Boolean(value)&&!inline);
  const busy=loading||applying;
  const fileInput=<input id={id} ref={picker} className="st-visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby={`${id}-help`} disabled={busy} onChange={event=>{void choose(event.target.files?.[0]);event.currentTarget.value='';}}/>;
  const urlLink=!urlVisible&&<button type="button" className="st-text-button" onClick={()=>setShowUrl(true)}>Use an image URL</button>;
  const removeButton=value&&<button type="button" className="st-text-button" onClick={()=>onChange('')}>Remove</button>;
  return <div className={`st-image-field st-image-field--${kind}`}>
    {kind==='cover'?<>
      <span className="st-visually-hidden" id={`${id}-label`}>{label}</span>
      <div className={`st-cover${value?'':' st-cover--empty'}`}>
        {value&&<img src={value} alt={`${label} preview`}/>}
        <div className="st-cover__actions">
          <span className="st-cover__buttons">
            <label className="st-photo-chip" htmlFor={id}><Camera/>{value?'Change cover':'Add cover photo'}{fileInput}</label>
            {value&&<button type="button" className="st-photo-chip" onClick={()=>onChange('')}>Remove</button>}
          </span>
          <p className={value?'st-visually-hidden':'st-cover__hint'} id={`${id}-help`}>A wide photo, about 1200 × 500{!value&&urlLink?<> · {urlLink}</>:'.'}</p>
        </div>
      </div>
    </>:kind==='avatar'?<div className="st-avatar-row">
      <label className="st-avatar-picker" htmlFor={id} aria-hidden="true">
        {value?<img src={value} alt=""/>:<span className="st-avatar-picker__initial">{placeholder||<Picture/>}</span>}
        <span className="st-avatar-picker__badge"><Camera/></span>
      </label>
      <div className="st-image-actions">
        <span className="st-image-field__label" id={`${id}-label`}>{label}</span>
        <div className="st-image-buttons">
          <label className="st-upload-button" htmlFor={id}>{value?'Change photo':'Upload photo'}{fileInput}</label>
          {removeButton}{urlLink}
        </div>
        <p className="st-image-help" id={`${id}-help`}>A square photo of you or your logo.</p>
      </div>
    </div>:<>
      <span className="st-image-field__label" id={`${id}-label`}>{label}</span>
      <div className="st-image-row">
        {value?<img className="st-image-thumbnail" src={value} alt={`${label} preview`}/>:<span className="st-image-thumbnail st-image-thumbnail--empty" aria-hidden="true"><Picture/></span>}
        <div className="st-image-actions">
          <div className="st-image-buttons">
            <label className="st-upload-button" htmlFor={id}>{value?'Replace':'Upload'}{fileInput}</label>
            {removeButton}{urlLink}
          </div>
          <p className="st-image-help" id={`${id}-help`}>JPG, PNG or WebP. You can crop it before it’s saved.</p>
        </div>
      </div>
    </>}
    {loading&&<p className="st-image-help" role="status">Opening photo…</p>}
    {image&&<div className="st-image-editor" ref={editor} tabIndex={-1} aria-label={`Crop ${label.toLowerCase()}`}>
      <canvas ref={canvas} width={width} height={height} aria-label="Selected crop preview" role="img"/>
      <label htmlFor={`${id}-zoom`}>Zoom <output>{zoom.toFixed(1)}×</output></label><input id={`${id}-zoom`} type="range" min="1" max="3" step=".05" value={zoom} onChange={event=>setZoom(Number(event.target.value))}/>
      <label htmlFor={`${id}-horizontal`}>Horizontal position</label><input id={`${id}-horizontal`} type="range" min="0" max="100" value={x} onChange={event=>setX(Number(event.target.value))}/>
      <label htmlFor={`${id}-vertical`}>Vertical position</label><input id={`${id}-vertical`} type="range" min="0" max="100" value={y} onChange={event=>setY(Number(event.target.value))}/>
      <div className="st-recovery-actions"><button type="button" className="ws-button ws-button--primary" onClick={apply} disabled={applying}>{applying?'Uploading…':'Use this crop'}</button><button type="button" className="ws-button ws-button--subtle" onClick={cancel}>Cancel crop</button></div>
    </div>}
    {problem&&<p className="st-field-error" role="alert">{problem}</p>}
    {urlVisible&&<StoreField label={`${label} URL`} type="url" fieldKey={fieldKey} value={inline?'':value} error={error} onBlur={onBlur} placeholder={inline?'Or replace your uploaded photo with https://…':'https://…'} onChange={event=>onChange(event.target.value)} hint={inline?'A cropped photo is selected. Enter a URL to replace it.':undefined}/>}
  </div>;
}
