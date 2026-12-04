import type { CSSProperties } from 'react';
import type { StoreDocument, StoreFont } from './types';
export const STORE_THEMES = [
  { id:'canvas', name:'Canvas', family:'Light', background:'#faf7f1', surface:'#ffffff', text:'#29354a', muted:'#5c6473', accent:'#284639' },
  { id:'terracotta', name:'Terracotta', family:'Warm', background:'#f8eee6', surface:'#fffaf6', text:'#4e3428', muted:'#6e5849', accent:'#9c472c' },
  { id:'rose', name:'Rosewater', family:'Soft', background:'#fbeef2', surface:'#fff9fb', text:'#513445', muted:'#705965', accent:'#9d3f69' },
  { id:'sage', name:'Sage Studio', family:'Nature', background:'#edf1e8', surface:'#f9fbf6', text:'#30432e', muted:'#576152', accent:'#426344' },
  { id:'navy', name:'After Hours', family:'Dark', background:'#0e192e', surface:'#1c2b45', text:'#edf2fb', muted:'#acbad0', accent:'#ffc093' },
  { id:'lilac', name:'Lilac Notes', family:'Soft', background:'#f0eafa', surface:'#fcf9ff', text:'#463258', muted:'#655474', accent:'#7545a6' },
  { id:'ocean', name:'Ocean Air', family:'Cool', background:'#e9f3f6', surface:'#f8fdff', text:'#224353', muted:'#4b636e', accent:'#17637d' },
  { id:'ink', name:'Ink & Paper', family:'Light', background:'#f7f7f5', surface:'#ffffff', text:'#232323', muted:'#646460', accent:'#272727' },
  { id:'espresso', name:'Espresso', family:'Dark', background:'#271c19', surface:'#3b2c27', text:'#fff2e5', muted:'#cbb2a5', accent:'#f3bb88' },
  { id:'peach', name:'Peach Club', family:'Warm', background:'#fff0e5', surface:'#fffaf5', text:'#5b3b2c', muted:'#795b48', accent:'#a64e28' },
  { id:'forest', name:'Deep Forest', family:'Dark', background:'#142b24', surface:'#233e33', text:'#eff9ec', muted:'#b0c8b7', accent:'#c8df93' },
  { id:'lemon', name:'Lemon Press', family:'Bright', background:'#fbf6d9', surface:'#fffdf1', text:'#49412a', muted:'#675f45', accent:'#60531d' },
  { id:'cobalt', name:'Cobalt', family:'Bright', background:'#e9efff', surface:'#f9fbff', text:'#1c3265', muted:'#4f5d7c', accent:'#244fca' },
  { id:'cherry', name:'Cherry Soda', family:'Bright', background:'#fff1ee', surface:'#fffbf9', text:'#592e32', muted:'#76595c', accent:'#b32f47' },
  { id:'sand', name:'Dune', family:'Warm', background:'#ede4d6', surface:'#faf5ec', text:'#493e30', muted:'#625848', accent:'#766044' },
  { id:'mint', name:'Fresh Mint', family:'Nature', background:'#e9f7ef', surface:'#f7fffa', text:'#254d3c', muted:'#4c6759', accent:'#237553' },
  { id:'plum', name:'Velvet Plum', family:'Dark', background:'#2b1931', surface:'#42274a', text:'#ffefff', muted:'#d4b3d5', accent:'#edafe1' },
  { id:'sky', name:'Blue Sunday', family:'Cool', background:'#eef5ff', surface:'#fcfdff', text:'#2f4565', muted:'#50617a', accent:'#35629a' },
  { id:'charcoal', name:'Charcoal', family:'Dark', background:'#1b1d22', surface:'#292d35', text:'#f4f4f7', muted:'#b1b7c6', accent:'#d8dbf8' },
  { id:'coral', name:'Coral Coast', family:'Warm', background:'#ffede7', surface:'#fff8f4', text:'#623a33', muted:'#755850', accent:'#af493a' },
  { id:'olive', name:'Olive Grove', family:'Nature', background:'#f0f0df', surface:'#fafbef', text:'#41472c', muted:'#5d6248', accent:'#596630' },
  { id:'lavender-night', name:'Lavender Night', family:'Dark', background:'#221f3c', surface:'#342e55', text:'#f4efff', muted:'#beb4dd', accent:'#c7b2ff' },
  { id:'blush', name:'Blush Minimal', family:'Soft', background:'#f9f2ef', surface:'#fffdfb', text:'#593f3c', muted:'#715c58', accent:'#8f5a55' },
  { id:'ice', name:'Glacier', family:'Cool', background:'#eaf4f3', surface:'#fafffe', text:'#234c4b', muted:'#4a6362', accent:'#2b7372' },
] as const;
export const STORE_FONTS: { id: StoreFont; name: string; css: string }[] = [
  { id:'modern', name:'Modern', css:'var(--vx-font-inter, Inter), system-ui, sans-serif' },
  { id:'classic', name:'Classic', css:'Georgia, "Times New Roman", serif' },
  { id:'rounded', name:'Rounded', css:'"Trebuchet MS", sans-serif' },
  { id:'mono', name:'Monospace', css:'ui-monospace, "SFMono-Regular", Consolas, monospace' },
  { id:'humanist', name:'Humanist', css:'"Gill Sans", "Segoe UI", sans-serif' },
  { id:'display', name:'Editorial', css:'Palatino, "Palatino Linotype", Georgia, serif' },
];
export function accentInk(hex: string) {
  const [r,g,b] = [1,3,5].map(index => parseInt(hex.slice(index,index+2),16) / 255).map(v=>v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
  return (.2126*r+.7152*g+.0722*b) > .179 ? '#000000' : '#ffffff';
}

/** CSS variables shared by the public Store, offer pages and the editor preview. */
export function storeThemeStyle(document: StoreDocument): CSSProperties {
  const theme=STORE_THEMES.find(theme=>theme.id===document.appearance.theme)||STORE_THEMES[0];
  const accent=/^#[0-9a-f]{6}$/i.test(document.appearance.accent)?document.appearance.accent:theme.accent;
  const font=STORE_FONTS.find(font=>font.id===document.appearance.font)||STORE_FONTS[0];
  return {'--sf-bg':theme.background,'--sf-card':theme.surface,'--sf-text':theme.text,'--sf-muted':theme.muted,'--sf-accent':accent,'--sf-on-accent':accentInk(accent),'--sf-font':font.css,'--sf-radius':({square:'0px',soft:'12px',round:'24px',pill:'40px'})[document.appearance.corners]} as CSSProperties;
}
