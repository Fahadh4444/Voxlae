"use client";
/* eslint-disable @next/next/no-img-element -- Creator images are local data URLs or creator-provided URLs; the server does not fetch them. */

import { useEffect,useMemo,useRef,useState,type FormEvent } from 'react';
import Link from 'next/link';
import { useUser } from '@/context/UserContext';
import { getStore,createStore,checkStoreName,saveStore,publishStore } from '@/api/store';
import { formatPrice,isOfferType,newOffer,newStoreDocument,type StoreDesktopLayout,type CreatorStore,type StoreDocument,type StoreItem } from '@/domains/store/types';
import { STORE_THEMES,STORE_FONTS } from '@/domains/store/themes';
import { ApiError } from '@/api/api';
import { recordClientMilestone } from '@/api/activation';
import { jsonBytes,MAX_STORE_DOCUMENT_BYTES } from '@/domains/store/images';
import { recoverDraft,draftKey,validationField } from '@/domains/store/draft';
import { documentSchema } from '@/domains/store/validation';
import StoreFront from '@/components/store/StoreFront';
import StoreOffer from '@/components/store/StoreOffer';
import StoreItemFields from '@/components/store/StoreItemFields';
import { PreviewFrame,StorePreviewDialog,type PreviewDevice } from '@/components/store/StorePreview';
import StoreAddressSettings from '@/components/store/StoreAddressSettings';
import StoreAnalytics from '@/components/store/StoreAnalytics';
import StoreImageField from '@/components/store/StoreImageField';
import { StoreField,StoreTextarea } from '@/components/store/StoreField';
import WorkspaceIcon from '@/components/workspace/WorkspaceIcon';
import '../styles/pages/Workspace.css';
import '../styles/pages/Store.css';

type Tab='editor'|'appearance'|'analytics'|'settings';
const DESKTOP_LAYOUTS:{id:StoreDesktopLayout;name:string;description:string}[]=[{id:'centered',name:'Centered',description:'Profile on top, one focused column.'},{id:'sidebar',name:'Profile sidebar',description:'Your profile stays beside your content as visitors scroll.'},{id:'wide',name:'Wide',description:'A profile banner with your content in columns.'}];
const TABS:{id:Tab;label:string}[]=[{id:'editor',label:'Editor'},{id:'appearance',label:'Appearance'},{id:'analytics',label:'Analytics'},{id:'settings',label:'Settings'}];
const SOCIALS=['Instagram','YouTube','Facebook','LinkedIn','X','Website'];
const ADD_ACTIONS:{type:StoreItem['type'];label:string;description:string;icon:'link'|'tag'|'download'|'calendar'}[]=[
  {type:'link',label:'Add link',description:'Your website, latest video or anything else.',icon:'link'},
  {type:'product',label:'Add recommendation',description:'A product you love, with your affiliate or shop link.',icon:'tag'},
  {type:'digital',label:'Sell digital product',description:'Guides, templates, presets and other files.',icon:'download'},
  {type:'session',label:'Offer 1:1 session',description:'Calls, coaching or consultations.',icon:'calendar'},
];
const TYPE_ICONS:Record<StoreItem['type'],'link'|'tag'|'download'|'calendar'|'heading'>={link:'link',product:'tag',digital:'download',session:'calendar',heading:'heading'};
const PROFILE_FIELDS=new Set(['displayName','bio','avatarUrl','coverUrl','socials']);
const TYPE_NAMES:Record<StoreItem['type'],string>={link:'Link',product:'Recommendation',heading:'Section heading',digital:'Digital product',session:'1:1 session'};
function itemSummary(item:StoreItem){
  const parts=[TYPE_NAMES[item.type]];
  if(item.type==='session'&&item.offer?.durationMinutes)parts.push(`${item.offer.durationMinutes} min`);
  if(item.offer){const price=formatPrice(item.offer.price,item.offer.currency);if(price)parts.push(price);}
  if(!item.visible)parts.push('Hidden');
  return parts.join(' · ');
}
const message=(error:unknown)=>error instanceof Error?error.message:'Something went wrong. Please try again.';
export default function StorePage() {
  const {user}=useUser();
  const [store,setStore]=useState<CreatorStore|null>(null);const [document,setDocument]=useState<StoreDocument>(()=>newStoreDocument(user?.name||''));
  const [loading,setLoading]=useState(true);const [loadError,setLoadError]=useState(false);const [error,setError]=useState<string|null>(null);const [notice,setNotice]=useState<string|null>(null);
  const [tab,setTab]=useState<Tab>('editor');const [busy,setBusy]=useState<'create'|'save'|'publish'|null>(null);
  const [editingId,setEditingId]=useState<string|null>(null);const [themeFilter,setThemeFilter]=useState('All');
  const [slug,setSlug]=useState(()=>user?.name?.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'');
  const [displayName,setDisplayName]=useState(user?.name?.slice(0,100)||'');
  const [nameCheckAttempt,setNameCheckAttempt]=useState(0);
  const [available,setAvailable]=useState<{slug:string;available:boolean;reason:string}|null>(null);
  const [localVersion,setLocalVersion]=useState(1);const [conflict,setConflict]=useState(false);
  const [storageWarning,setStorageWarning]=useState<string|null>(null);const [attempted,setAttempted]=useState(false);
  const [touched,setTouched]=useState<Record<string,boolean>>({});const [focusField,setFocusField]=useState<string|null>(null);
  const [confirmRemove,setConfirmRemove]=useState<string|null>(null);
  const [previewOfferId,setPreviewOfferId]=useState<string|null>(null);
  const [profileOpen,setProfileOpen]=useState(false);const [addOpen,setAddOpen]=useState(false);
  const [previewDevice,setPreviewDevice]=useState<PreviewDevice|null>(null);
  const addButton=useRef<HTMLButtonElement>(null);
  const validation=useMemo(()=>documentSchema.safeParse(document),[document]);
  const issues:Record<string,string>={};if(!validation.success)for(const issue of validation.error.issues){const key=validationField(issue.path,document);if(!issues[key])issues[key]=issue.message;}
  const field=(key:string)=>({fieldKey:key,error:attempted||touched[key]?issues[key]:undefined,onBlur:()=>setTouched(previous=>({...previous,[key]:true}))});
  const rememberDraft=(next:StoreDocument,version:number,current:CreatorStore,hasConflict=false)=>{
    try{const key=draftKey(current.id);if(hasConflict||JSON.stringify(next)!==JSON.stringify(current.draft))sessionStorage.setItem(key,JSON.stringify({version,document:next}));else sessionStorage.removeItem(key);}catch{setStorageWarning('This browser could not keep a recovery copy. Keep this tab open, save a valid draft or export a copy before leaving.');}
  };
  const acceptStore=(result:CreatorStore|null)=>{
    setStore(result);if(!result)return;
    let raw:string|null=null;try{raw=sessionStorage.getItem(draftKey(result.id));}catch{setStorageWarning('This browser cannot keep a recovery copy. Keep this tab open or export a copy before leaving.');}
    const recovered=recoverDraft(result,raw);setDocument(recovered.document);setProfileOpen(!recovered.document.bio.trim());setLocalVersion(recovered.version);setConflict(recovered.conflict);
    if(recovered.recovered&&!recovered.conflict)setNotice('Your unfinished edits were recovered in this tab.');
  };
  const dirty=Boolean(store&&JSON.stringify(document)!==JSON.stringify(store.draft));
  const validName=/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(slug);

  const load=()=>{setLoading(true);setLoadError(false);getStore().then(result=>{acceptStore(result);}).catch(()=>setLoadError(true)).finally(()=>setLoading(false));};
  useEffect(()=>{let active=true;getStore().then(result=>{if(active){acceptStore(result);}}).catch(()=>{if(active)setLoadError(true);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
  useEffect(()=>{if(store||!validName)return;let active=true;const timer=setTimeout(()=>{checkStoreName(slug).then(result=>{if(active)setAvailable(result);}).catch(()=>{if(active)setAvailable({slug,available:false,reason:'Couldn’t check this name. Change it or try again.'});});},400);return()=>{active=false;clearTimeout(timer);};},[slug,validName,store,nameCheckAttempt]);
  useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);

  useEffect(()=>{if(!focusField||busy)return;const target=Array.from(globalThis.document.querySelectorAll<HTMLElement>('[data-store-field]')).find(element=>element.dataset.storeField===focusField);if(target){const details=target.closest('details');if(details)details.open=true;target.focus();target.scrollIntoView({block:'center'});}},[focusField,tab,editingId,busy,profileOpen]);
  const exportDraft=()=>{const blob=new Blob([JSON.stringify({version:localVersion,document},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=globalThis.document.createElement('a');link.href=url;link.download=`${store?.slug||'store'}-draft.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  const resolveConflict=async(keepLocal:boolean)=>{if(busy)return;setBusy('save');setError(null);try{const latest=await getStore();if(!latest)throw new Error('Your store could not be found. Export your edits before leaving this tab.');rememberDraft(keepLocal?document:latest.draft,latest.version,latest);setStore(latest);setLocalVersion(latest.version);setConflict(false);if(!keepLocal){setDocument(latest.draft);setAttempted(false);setTouched({});setConfirmRemove(null);}setNotice(keepLocal?'Your local edits are kept. Saving next will replace the latest server draft; publishing stays a separate action.':'The latest server draft is loaded.');}catch(error){setError(message(error));}finally{setBusy(null);}};
  const handleFailure=async(error:unknown)=>{if(error instanceof ApiError&&error.status===409){if(store)rememberDraft(document,localVersion,store,true);setConflict(true);try{const latest=await getStore();if(latest)setStore(latest);}catch{/* Local version and edits remain intact for retry/export. */}setError('Another tab changed your store. Choose how to recover your edits below.');}else setError(message(error));};

  const change=<K extends keyof StoreDocument>(key:K,value:StoreDocument[K])=>{const next={...document,[key]:value};if(jsonBytes(next)>MAX_STORE_DOCUMENT_BYTES){setError('That change exceeds the 1.5 MB store limit. Remove an image or use an image URL first.');return false;}if(store)rememberDraft(next,localVersion,store,conflict);setDocument(next);setFocusField(null);setNotice(null);setError(null);return true;};
  const appearance=(key:keyof StoreDocument['appearance'],value:string)=>change('appearance',{...document.appearance,[key]:value});
  const updateItem=(id:string,patch:Partial<StoreItem>)=>change('items',document.items.map(item=>item.id===id?{...item,...patch}:item));
  const openItem=(id:string|null)=>{setEditingId(id);const item=document.items.find(other=>other.id===id);setPreviewOfferId(item&&isOfferType(item.type)?item.id:null);};
  const addItem=(type:StoreItem['type'])=>{if(document.items.length>=100)return;const id=crypto.randomUUID();if(change('items',[...document.items,{id,type,title:'',description:'',url:'',imageUrl:'',priceLabel:'',visible:true,...(isOfferType(type)?{offer:newOffer(type)}:{})}])){setEditingId(id);setPreviewOfferId(isOfferType(type)?id:null);setAddOpen(false);setFocusField(`item-${id}-title`);}};
  const moveItem=(index:number,direction:number)=>{const items=[...document.items];[items[index],items[index+direction]]=[items[index+direction],items[index]];change('items',items);};
  const validate=()=>{
    const parsed=documentSchema.safeParse(document);if(parsed.success)return parsed.data;
    setAttempted(true);const issue=parsed.error.issues[0];const key=validationField(issue.path,document);
    setTab(issue.path[0]==='appearance'?'appearance':issue.path[0]==='settings'?'settings':'editor');if(PROFILE_FIELDS.has(String(issue.path[0])))setProfileOpen(true);
    if(issue.path[0]==='items'&&typeof issue.path[1]==='number')openItem(document.items[issue.path[1]]?.id||null);
    setFocusField(key);throw new Error(issue.path[0]==='items'?`Check content item ${Number(issue.path[1])+1}: ${issue.message}`:issue.message);
  };
  const persist=async()=>{
    if(!store)throw new Error('Create your store first.');
    if(conflict)throw new Error('Choose how to recover your edits before saving.');
    const parsed=validate();
    const result=await saveStore(localVersion,parsed);rememberDraft(result.draft,result.version,result);setStore(result);setLocalVersion(result.version);setDocument(result.draft);setFocusField(null);setAttempted(false);setTouched({});return result;
  };
  const handleSave=async()=>{if(busy)return;setBusy('save');setError(null);try{await persist();setNotice('Draft saved. Publish when you’re ready to share these changes.');}catch(error){await handleFailure(error);}finally{setBusy(null);}};
  const handlePublish=async(publish=true)=>{if(!store||busy)return;setBusy('publish');setError(null);try{if(conflict)throw new Error('Choose how to recover your edits before publishing.');if(publish)validate();const saved=publish&&dirty?await persist():store;const result=await publishStore(saved.version,publish);rememberDraft(publish?result.draft:document,result.version,result);setStore(result);setLocalVersion(result.version);setNotice(publish?'Your store is published with the latest saved changes.':'Your store is offline. Your draft and content are kept.');}catch(error){await handleFailure(error);}finally{setBusy(null);}};
  const handleCreate=async(event:FormEvent)=>{event.preventDefault();if(busy||available?.slug!==slug||!available.available)return;setBusy('create');setError(null);try{const result=await createStore(slug,displayName);setStore(result);setLocalVersion(result.version);setDocument(result.draft);setNotice('Your name is reserved. Let’s make this space yours.');setProfileOpen(true);}catch(error){setError(message(error));}finally{setBusy(null);}};
  const copyLink=async()=>{if(!store)return;try{await navigator.clipboard.writeText(`${window.location.origin}/s/${store.slug}`);setNotice('Store link copied.');if(store.published)void recordClientMilestone('store_link_copied').catch(()=>{});}catch{setError('Couldn’t copy the link. You can select and copy the address below.');}};

  if(loading)return <div className="ws-page st-page"><p className="st-loading" role="status">Opening your store workspace…</p></div>;
  if(loadError)return <div className="ws-page st-page"><div className="st-message" role="alert">We couldn’t load your store.<button type="button" onClick={load}>Try again</button></div></div>;
  if(!store)return <div className="ws-page st-page"><header className="st-heading"><span className="st-kicker">YOUR OWN SPACE, ONLINE</span><h1>Make room for everything you share.</h1><p>Your links, your recommendations, your style. One store that feels like you.</p></header><div className="st-launch-grid"><form className="st-panel st-launch-form" onSubmit={handleCreate}><span className="st-step">01 / CLAIM YOUR SPACE</span><h2>It starts with a name.</h2><StoreField label="Store name" value={displayName} onChange={event=>setDisplayName(event.target.value)} required maxLength={100} disabled={Boolean(busy)} autoComplete="name"/><div className="st-field"><label htmlFor="store-username">Your store address</label><div className="st-address-input"><span>voxlae.com/s/</span><input id="store-username" value={slug} onChange={event=>{setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g,''));setAvailable(null);setError(null);}} minLength={3} maxLength={30} required disabled={Boolean(busy)} autoComplete="off" autoCapitalize="none" autoCorrect="off" enterKeyHint="done" spellCheck={false} aria-describedby="store-name-status"/></div><p id="store-name-status" role="status" className={available?.slug===slug&&available.available?'st-success-text':''}>{!validName?'3–30 letters, numbers, or hyphens.':available?.slug===slug?available.reason:'Checking availability…'}</p>{available?.slug===slug&&available.reason.startsWith('Couldn')&&<button type="button" className="st-name-retry" onClick={()=>{setAvailable(null);setNameCheckAttempt(value=>value+1);}}>Check again</button>}</div><label className="st-checkbox"><input type="checkbox" required disabled={Boolean(busy)}/>I’ve checked /s/{slug || 'yourname'}. This address cannot be changed in this version.</label>{error&&<p className="st-message" role="alert">{error}</p>}<button type="submit" className="ws-button ws-button--primary" disabled={Boolean(busy)||!validName||available?.slug!==slug||!available.available}>{busy?'Creating your store…':'Create my store'}<WorkspaceIcon name="arrow"/></button><p className="st-small">You’ll start with a private draft. Publish it when you’re ready.</p></form><div className="st-launch-story"><span className="st-story-symbol" aria-hidden="true">↗</span><h2>Your corner.<br/>Your kind of store.</h2><p>A clean home for your links. A collection of your favourite finds. A space that grows with your business.</p><div className="st-mini-themes" aria-label="24 store themes available">{STORE_THEMES.slice(0,6).map(theme=><span key={theme.id} style={{background:theme.background,borderColor:theme.accent}}><i style={{background:theme.accent}}/></span>)}</div><span>24 themes. Endless ways to make it yours.</span></div></div></div>;

  const previewOffer=previewOfferId?document.items.find(item=>item.id===previewOfferId&&isOfferType(item.type)):undefined;
  const preview=previewOffer?<StoreOffer document={document} slug={store.slug} item={previewOffer} preview onBack={()=>setPreviewOfferId(null)}/>:<StoreFront document={document} slug={store.slug} preview onOpenOffer={setPreviewOfferId}/>;
  const updateSocial=(platform:string,url:string)=>change('socials',[...document.socials.filter(social=>social.platform!==platform),...(url?[{platform,url}]:[])]);
  const address=`voxlae.com/s/${store.slug}`;
  const visibleCount=document.items.filter(item=>item.visible&&item.type!=='heading').length;
  const closeAdd=()=>{setAddOpen(false);addButton.current?.focus();};
  const initial=Array.from(document.displayName||'V')[0].toUpperCase();
  const profile=<section className="st-panel st-profile" aria-labelledby="store-profile-title">
    <div className="st-profile__summary">
      {profileOpen
        ? <div className="st-profile__text"><h2 id="store-profile-title">Profile</h2><p>Your photos, name and bio appear at the top of your Store.</p></div>
        : <>{document.avatarUrl?<img className="st-profile__avatar" src={document.avatarUrl} alt=""/>:<span className="st-profile__avatar st-profile__avatar--initial" aria-hidden="true">{initial}</span>}
          <div className="st-profile__text"><h2 id="store-profile-title">{document.displayName||'Add your name'}</h2><p>{document.bio||'Add a short bio so visitors know what you share.'}</p></div></>}
      <button type="button" className="ws-button ws-button--subtle st-profile__edit" aria-expanded={profileOpen} aria-controls="store-profile-fields" onClick={()=>setProfileOpen(open=>!open)}>{profileOpen?'Done':'Edit profile'}</button>
    </div>
    {profileOpen&&<div id="store-profile-fields" className="st-profile__fields">
      <div className="st-profile-media"><StoreImageField {...field('coverUrl')} label="Cover image" kind="cover" value={document.coverUrl} onChange={value=>change('coverUrl',value)}/><StoreImageField {...field('avatarUrl')} label="Profile photo" kind="avatar" placeholder={initial} value={document.avatarUrl} onChange={value=>change('avatarUrl',value)}/></div>
      <StoreField {...field('displayName')} label="Display name" value={document.displayName} maxLength={100} onChange={event=>change('displayName',event.target.value)}/>
      <StoreTextarea {...field('bio')} label="Bio" rows={3} maxLength={500} value={document.bio} placeholder="What will people find here?" onChange={event=>change('bio',event.target.value)}/>
      <details className="st-group st-group--optional" open={document.socials.length>0||undefined}><summary>Social profiles <span>{document.socials.length?`${document.socials.length} added`:'Optional'}</span></summary><div className="st-field-grid">{SOCIALS.map(platform=><StoreField {...field(`social-${platform}`)} key={platform} label={platform} type="url" value={document.socials.find(social=>social.platform===platform)?.url||''} placeholder="https://…" onChange={event=>updateSocial(platform,event.target.value)}/>)}</div></details>
    </div>}
  </section>;
  const addMenu=<div id="store-add-menu" className="st-add-menu" onKeyDown={event=>{if(event.key==='Escape'&&document.items.length>0){event.stopPropagation();closeAdd();}}}>
    <div className="st-add-grid">{ADD_ACTIONS.map(action=><button type="button" key={action.type} className={`st-add st-add--${action.type}`} onClick={()=>addItem(action.type)} disabled={document.items.length>=100}><span className="st-add__icon"><WorkspaceIcon name={action.icon}/></span><span><strong>{action.label}</strong><small>{action.description}</small></span></button>)}</div>
    <button type="button" className="st-add-heading" onClick={()=>addItem('heading')} disabled={document.items.length>=100}><WorkspaceIcon name="heading"/>Add a section heading</button>
  </div>;
  const content=<section className="st-panel st-content" aria-labelledby="store-content-title">
    <div className="st-content__head">
      <div><h2 id="store-content-title">Your content</h2><p>{document.items.length?`${visibleCount} shown in your Store · ${document.items.length}/100 items`:'Add links, recommendations or your own products and sessions.'}</p></div>
      {document.items.length>0&&<button ref={addButton} type="button" className="ws-button ws-button--primary st-add-toggle" aria-expanded={addOpen} aria-controls="store-add-menu" disabled={document.items.length>=100} onClick={()=>setAddOpen(open=>!open)}><WorkspaceIcon name="plus"/>Add</button>}
    </div>
    {(addOpen||document.items.length===0)&&addMenu}
    {document.items.length>0&&<ol className="st-rows">{document.items.map((item,index)=>{const open=editingId===item.id;const name=item.title||`New ${TYPE_NAMES[item.type].toLowerCase()}`;return <li key={item.id} className={`st-row${open?' st-row--open':''}${item.visible?'':' st-row--hidden'}${item.type==='heading'?' st-row--heading':''}`}>
      <div className="st-row__head">
        <button type="button" className="st-row__toggle" aria-expanded={open} aria-controls={`store-item-${item.id}`} onClick={()=>openItem(open?null:item.id)}>
          <span className={`st-row__icon st-row__icon--${item.type}`}><WorkspaceIcon name={TYPE_ICONS[item.type]}/></span>
          <span className="st-row__text"><strong>{name}</strong><small>{itemSummary(item)}</small></span>
          <span className="st-row__chevron"><WorkspaceIcon name="chevron"/></span>
        </button>
        <button type="button" role="switch" aria-checked={item.visible} className="st-switch" title={item.visible?'Shown in your Store':'Hidden from your Store'} aria-label={`Show “${name}” in your Store`} onClick={()=>updateItem(item.id,{visible:!item.visible})}><span/></button>
      </div>
      {open&&<div className="st-row__panel" id={`store-item-${item.id}`}>
        <StoreItemFields item={item} field={field} update={patch=>updateItem(item.id,patch)}/>
        <div className="st-item-toolbar"><span className="st-move"><button type="button" disabled={index===0} onClick={()=>moveItem(index,-1)} aria-label={`Move “${name}” up`}>↑</button><button type="button" disabled={index===document.items.length-1} onClick={()=>moveItem(index,1)} aria-label={`Move “${name}” down`}>↓</button></span>{confirmRemove===item.id
          ? <span className="st-remove-confirm" role="group" aria-label={`Remove “${name}”?`}><span>Remove this item?</span><button type="button" onClick={()=>setConfirmRemove(null)}>Cancel</button><button type="button" className="st-remove st-remove--confirm" onClick={()=>{setConfirmRemove(null);change('items',document.items.filter(other=>other.id!==item.id));openItem(null);}}>Remove</button></span>
          : <button type="button" className="st-remove" onClick={()=>setConfirmRemove(item.id)}>Remove</button>}</div>
      </div>}
    </li>;})}</ol>}
  </section>;
  return <div className="ws-page st-page st-page--editing">
    <header className="st-store-header">
      <div className="st-store-header__main">
        <div className="st-store-title"><h1>{document.displayName||'Your Store'}</h1><span className={`st-publication ${store.published?'st-publication--live':''}`}>{store.published?'Live':'Not published'}</span></div>
        <div className="st-store-address"><button type="button" onClick={copyLink} aria-label={`Copy your Store link, ${address}`}>{address}<WorkspaceIcon name="copy"/></button>{store.published&&<Link href={`/s/${store.slug}`} target="_blank" rel="noopener noreferrer">View live Store<WorkspaceIcon name="external"/></Link>}</div>
      </div>
      <div className="st-header-actions"><button type="button" className="ws-button ws-button--subtle st-mobile-preview" onClick={()=>setPreviewDevice('phone')}><WorkspaceIcon name="phone"/>Preview</button><button type="button" className="ws-button ws-button--subtle" disabled={Boolean(busy)||!dirty||conflict} onClick={handleSave}>{busy==='save'?'Saving…':'Save draft'}</button><button type="button" className="ws-button ws-button--primary" disabled={Boolean(busy)||conflict} onClick={()=>void handlePublish()}>{busy==='publish'?'Publishing…':store.published?'Publish changes':'Publish Store'}<WorkspaceIcon name="arrow"/></button></div>
    </header>
    <div className="st-tabbar"><div role="tablist" aria-label="Store workspace" onKeyDown={event=>{const index=TABS.findIndex(item=>item.id===tab);const next=event.key==='ArrowRight'?(index+1)%4:event.key==='ArrowLeft'?(index+3)%4:event.key==='Home'?0:event.key==='End'?3:null;if(next!==null){event.preventDefault();setFocusField(null);setTab(TABS[next].id);event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();}}}>{TABS.map(item=><button key={item.id} type="button" role="tab" id={`store-tab-${item.id}`} aria-selected={tab===item.id} aria-controls="store-tabpanel" tabIndex={tab===item.id?0:-1} onClick={()=>{setFocusField(null);setTab(item.id);}}>{item.label}</button>)}</div><span className="st-save-status">{dirty?'Unsaved changes':'Draft saved'}</span></div>
    
    {conflict&&<div className="st-message st-recovery" role="alert"><strong>A newer version of your store is saved.</strong><p>Your local edits are still here. Export a copy before replacing either draft. “Keep my edits” uses your local content for the next save and replaces the latest server draft only when you save.</p><div className="st-recovery-actions"><button type="button" className="ws-button ws-button--subtle" disabled={Boolean(busy)} onClick={()=>void resolveConflict(false)}>Load latest draft</button><button type="button" className="ws-button ws-button--primary" disabled={Boolean(busy)} onClick={()=>void resolveConflict(true)}>Keep my edits</button><button type="button" className="ws-button ws-button--subtle" onClick={exportDraft}>Export my edits</button></div></div>}
    {storageWarning&&<div className="st-message" role="status">{storageWarning} <button type="button" onClick={exportDraft}>Export a copy</button></div>}
    {error&&<div className="st-message" role="alert">{error}</div>}{notice&&<div className="st-message st-message--success" role="status">{notice}</div>}
    
    <div className={`st-workspace${tab==='analytics'?' st-workspace--wide':''}`}><section id="store-tabpanel" role="tabpanel" aria-labelledby={`store-tab-${tab}`} className="st-editor" tabIndex={0}>
    {tab==='analytics'?<StoreAnalytics/>:<fieldset className="st-fieldset" disabled={Boolean(busy)}>
      {tab==='editor'&&<>{profile}{content}</>}
      {tab==='appearance'&&<><div className="st-panel"><div className="st-panel-heading"><div><h2>A look that feels like you.</h2><p>Start with a theme. Make every detail your own.</p></div><span className="st-muted">24 themes</span></div><div className="st-theme-filters" aria-label="Theme categories">{['All','Light','Warm','Soft','Nature','Dark','Cool','Bright'].map(filter=><button key={filter} type="button" aria-pressed={themeFilter===filter} onClick={()=>setThemeFilter(filter)}>{filter}</button>)}</div><div className="st-themes">{STORE_THEMES.filter(theme=>themeFilter==='All'||theme.family===themeFilter).map(theme=><button type="button" key={theme.id} aria-pressed={document.appearance.theme===theme.id} onClick={()=>appearance('theme',theme.id)} className="st-theme"><span style={{background:theme.background,color:theme.text}}><i style={{background:theme.accent}}/><b>Make it yours.</b><i style={{background:theme.surface,borderColor:theme.accent}}/><i style={{background:theme.accent}}/></span><strong>{theme.name}</strong>{document.appearance.theme===theme.id&&<span className="st-theme-check" aria-hidden="true">✓</span>}</button>)}</div></div>
      <div className="st-panel"><h2>The details make it yours.</h2><div className="st-choice-section"><h3>Layout</h3><div className="st-layouts">{[{id:'stack',name:'Link list',description:'A focused home for everything you share.'},{id:'grid',name:'Product gallery',description:'A visual collection of your favourite finds.'},{id:'editorial',name:'Editorial',description:'Stories and recommendations, side by side.'}].map(layout=><button type="button" key={layout.id} aria-pressed={document.appearance.layout===layout.id} onClick={()=>appearance('layout',layout.id)}><span className={`st-layout-sample st-layout-sample--${layout.id}`} aria-hidden="true"><i/><i/><i/></span><strong>{layout.name}</strong><span>{layout.description}</span></button>)}</div></div><div className="st-choice-section"><div className="st-choice-heading"><h3>Desktop layout</h3><button type="button" className="st-text-button" onClick={()=>setPreviewDevice('desktop')}>See it on desktop</button></div><p className="st-choice-hint">How your Store is arranged on laptops and large screens. Phones always show one column.</p><div className="st-layouts st-desktop-layouts">{DESKTOP_LAYOUTS.map(layout=><button type="button" key={layout.id} aria-pressed={(document.appearance.desktop||'centered')===layout.id} onClick={()=>appearance('desktop',layout.id)}><span className={`st-desk-sample st-desk-sample--${layout.id}`} aria-hidden="true"><b/><i/><i/><i/><i/></span><strong>{layout.name}</strong><span>{layout.description}</span></button>)}</div></div><div className="st-choice-section"><h3>Typography</h3><div className="st-fonts">{STORE_FONTS.map(font=><button type="button" key={font.id} style={{fontFamily:font.css}} aria-pressed={document.appearance.font===font.id} onClick={()=>appearance('font',font.id)}><span>Aa</span>{font.name}</button>)}</div></div>{[{key:'corners',title:'Corners',options:['square','soft','round','pill']},{key:'buttons',title:'Link style',options:['solid','outline','soft']},{key:'background',title:'Background',options:['solid','gradient','dots']}].map(group=><div className="st-choice-section" key={group.key}><h3>{group.title}</h3><div className="st-option-row">{group.options.map(option=><button type="button" key={option} aria-pressed={document.appearance[group.key as keyof StoreDocument['appearance']]===option} onClick={()=>appearance(group.key as keyof StoreDocument['appearance'],option)}>{option}</button>)}</div></div>)}<StoreField {...field('appearance.accent')} label="Custom accent colour (optional)" placeholder="#6c4fbd" maxLength={7} value={document.appearance.accent} onChange={event=>appearance('accent',event.target.value)} hint="Leave blank to use the theme’s accent colour."/></div></>}
      
      {tab==='settings'&&<><StoreAddressSettings store={store} disabled={Boolean(busy)} onCopy={copyLink} onChanged={(updated,previous)=>{setStore(current=>current&&{...current,slug:updated.slug,nextAddressChangeAt:updated.nextAddressChangeAt});setNotice(`Your Store is now at voxlae.com/s/${updated.slug}. voxlae.com/s/${previous} will redirect there for 30 days.`);}}/><div className="st-panel"><h2>Search and sharing</h2><p className="st-muted">Choose how your store appears when someone shares it or finds it in search.</p><StoreField {...field('settings.title')} label="Page title" maxLength={70} value={document.settings.title} placeholder={document.displayName} onChange={event=>change('settings',{...document.settings,title:event.target.value})}/><StoreTextarea {...field('settings.description')} label="Page description" rows={3} maxLength={180} value={document.settings.description} placeholder="A short description of your store." onChange={event=>change('settings',{...document.settings,description:event.target.value})}/><label className="st-checkbox"><input type="checkbox" checked={document.settings.indexable} onChange={event=>change('settings',{...document.settings,indexable:event.target.checked})}/>Allow search engines to index my published store</label><p className="st-muted">Search eligibility also requires a verified email, a bio of at least 20 characters and three visible links, recommendations or offers. Publish changes to update search visibility. Indexing is not guaranteed.</p><label className="st-checkbox"><input type="checkbox" checked={document.settings.showBranding} onChange={event=>change('settings',{...document.settings,showBranding:event.target.checked})}/>Show “Made with Voxlae”</label></div><div className="st-panel"><h2>Store visibility</h2><p className="st-muted">{store.published?'Your store is public. Taking it offline keeps your content and draft.':'Your store is private. Publish it to make your link accessible.'}</p><button type="button" className="ws-button ws-button--subtle" disabled={Boolean(busy)||conflict} onClick={()=>void handlePublish(!store.published)}>{store.published?'Take store offline':'Publish store'}</button></div></>}
    
    </fieldset>}
    </section>{tab!=='analytics'&&<aside className="st-preview" aria-label="Live preview"><div className="st-preview-heading"><span>Live preview</span><button type="button" onClick={()=>setPreviewDevice('desktop')}><WorkspaceIcon name="monitor"/>Desktop view</button></div><PreviewFrame device="phone" address={address}>{preview}</PreviewFrame><p>Shows your latest edits. Visitors see them after you publish.</p></aside>}</div>
    <div className="st-mobile-savebar" aria-label="Store actions"><button type="button" className="ws-button ws-button--subtle" disabled={Boolean(busy)||!dirty||conflict} onClick={handleSave}>{busy==='save'?'Saving…':'Save draft'}</button><button type="button" className="ws-button ws-button--primary" disabled={Boolean(busy)||conflict} onClick={()=>void handlePublish()}>{busy==='publish'?'Publishing…':store.published?'Publish changes':'Publish store'}<WorkspaceIcon name="arrow"/></button></div>
    
    <StorePreviewDialog device={previewDevice} onDevice={setPreviewDevice} onClose={()=>setPreviewDevice(null)} address={address}>{preview}</StorePreviewDialog>
  </div>;
}
