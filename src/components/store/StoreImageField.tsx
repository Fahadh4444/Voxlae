/* eslint-disable @next/next/no-img-element -- Small creator images are processed locally; no server image fetches. */
'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { StoreField } from './StoreField';
import { cropRectangle, isStoreImageDataUrl, MAX_IMAGE_DATA_URL_LENGTH } from '@/domains/store/images';

type Props={label:string;value:string;onChange:(value:string)=>boolean|void;kind:'avatar'|'cover'|'item';error?:string;fieldKey:string;onBlur?:()=>void};
const OUTPUT={avatar:[512,512],cover:[1200,500],item:[800,800]} as const;

export default function StoreImageField({label,value,onChange,kind,error,fieldKey,onBlur}:Props) {
  const id=useId();const canvas=useRef<HTMLCanvasElement>(null);const picker=useRef<HTMLInputElement>(null);
  const [image,setImage]=useState<HTMLImageElement|null>(null);const [objectUrl,setObjectUrl]=useState<string|null>(null);
  const [zoom,setZoom]=useState(1);const [x,setX]=useState(50);const [y,setY]=useState(50);
  const [problem,setProblem]=useState<string|null>(null);const [loading,setLoading]=useState(false);const [applying,setApplying]=useState(false);
  const selection=useRef(0);const editor=useRef<HTMLDivElement>(null);
  const [width,height]=OUTPUT[kind];const inline=value.startsWith('data:');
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
  const apply=()=>{
    const source=canvas.current;if(!source)return;setApplying(true);setProblem(null);
    try{
      // Canvas re-encoding strips metadata and saves only the selected crop.
      let result='';
      for(const scale of [1,.8,.6]){
        const output=globalThis.document.createElement('canvas');output.width=Math.round(width*scale);output.height=Math.round(height*scale);
        const context=output.getContext('2d');if(!context)throw new Error('Image processing is unavailable in this browser. Use an image URL instead.');
        context.drawImage(source,0,0,output.width,output.height);
        for(const quality of [.82,.68,.5]){
          result=output.toDataURL('image/webp',quality);
          if(!result.startsWith('data:image/webp;'))result=output.toDataURL('image/jpeg',quality);
          if(result.length<=MAX_IMAGE_DATA_URL_LENGTH&&isStoreImageDataUrl(result))break;
        }
        if(result.length<=MAX_IMAGE_DATA_URL_LENGTH&&isStoreImageDataUrl(result))break;
      }
      if(!isStoreImageDataUrl(result))throw new Error('This crop is still too large. Zoom in further or choose a simpler photo.');
      if(onChange(result)===false){setProblem('This image would exceed the 1.5 MB store limit. Remove another image or use an image URL first.');return;}cancel();
    }catch(error){setProblem(error instanceof Error?error.message:'Could not process this photo. Try another image.');}
    finally{setApplying(false);}
  };
  return <div className="st-image-field">
    <div className="st-image-field__heading"><span>{label}</span>{value&&<button type="button" onClick={()=>onChange('')}>Remove image</button>}</div>
    {value&&<img className={`st-image-thumbnail st-image-thumbnail--${kind}`} src={value} alt={`${label} preview`}/>}
    <label className="st-image-picker" htmlFor={id}>Choose {label.toLowerCase()}<input id={id} ref={picker} type="file" accept="image/jpeg,image/png,image/webp" disabled={loading||applying} onChange={event=>{void choose(event.target.files?.[0]);event.currentTarget.value='';}}/></label>
    <p className="st-muted">Crop on your device. Saved as JPEG or WebP, up to 240 KB per image. Store total: 1.5 MB.</p>
    {loading&&<p role="status">Opening photo…</p>}
    {image&&<div className="st-image-editor" ref={editor} tabIndex={-1} aria-label={`Crop ${label.toLowerCase()}`}>
      <canvas ref={canvas} width={width} height={height} aria-label="Selected crop preview" role="img"/>
      <label htmlFor={`${id}-zoom`}>Zoom <output>{zoom.toFixed(1)}×</output></label><input id={`${id}-zoom`} type="range" min="1" max="3" step=".05" value={zoom} onChange={event=>setZoom(Number(event.target.value))}/>
      <label htmlFor={`${id}-horizontal`}>Horizontal position</label><input id={`${id}-horizontal`} type="range" min="0" max="100" value={x} onChange={event=>setX(Number(event.target.value))}/>
      <label htmlFor={`${id}-vertical`}>Vertical position</label><input id={`${id}-vertical`} type="range" min="0" max="100" value={y} onChange={event=>setY(Number(event.target.value))}/>
      <div className="st-recovery-actions"><button type="button" className="ws-button ws-button--primary" onClick={apply} disabled={applying}>{applying?'Processing…':'Use this crop'}</button><button type="button" className="ws-button ws-button--subtle" onClick={cancel}>Cancel crop</button></div>
    </div>}
    {problem&&<p className="st-field-error" role="alert">{problem}</p>}
    <StoreField label={`${label} URL (optional)`} type="url" fieldKey={fieldKey} value={inline?'':value} error={error} onBlur={onBlur} placeholder={inline?'Or replace your uploaded photo with https://…':'https://…'} onChange={event=>onChange(event.target.value)} hint={inline?'A cropped photo is selected. Enter a URL to replace it.':undefined}/>
  </div>;
}
