import {useState} from 'react';

const names=['dashboard-greeting.png','feed-clean.png','assistant-hero.png'] as const;
type HeroName=typeof names[number];
const artwork=new Map<HeroName,{image:HTMLImageElement;ready:boolean}>();

// Keep dashboard illustrations warm between SPA navigations.
for(const name of names){
  const image=new Image();
  const entry={image,ready:false};
  artwork.set(name,entry);
  image.src=import.meta.env.BASE_URL+name;
  void image.decode().then(()=>{entry.ready=true;}).catch(()=>{});
}

export function HeroIllustration({name,className}:{name:HeroName;className:string}){
  const [ready,setReady]=useState(()=>artwork.get(name)?.ready===true);
  return <img className={className} src={import.meta.env.BASE_URL+name} alt="" decoding="async"
    style={{visibility:ready?undefined:'hidden'}}
    onLoad={event=>{const image=event.currentTarget;void image.decode().then(()=>setReady(true)).catch(()=>setReady(false));}}
    onError={()=>setReady(false)}/>;
}
