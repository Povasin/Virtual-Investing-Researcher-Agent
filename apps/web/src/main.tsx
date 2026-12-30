import {createRoot} from 'react-dom/client';
import {useEffect} from 'react';
import App from './App.tsx';
import './style.css';

const rootElement=document.getElementById('root')!;

function Startup(){
 useEffect(()=>{
  const splash=document.getElementById('vira-splash');
  if(!splash){rootElement.inert=false;return;}
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let revealTimer:number|undefined;
  let fallbackTimer:number|undefined;
  let exitTimer:number|undefined;
  let revealed=false;
  const reveal=()=>{
   if(revealed)return;
   revealed=true;
   window.clearTimeout(fallbackTimer);
   window.removeEventListener('load',ready);
   rootElement.inert=false;
   if(reducedMotion){splash.remove();return;}
   rootElement.classList.add('vira-enter');
   splash.classList.add('is-leaving');
   splash.setAttribute('aria-hidden','true');
   exitTimer=window.setTimeout(()=>{splash.remove();rootElement.classList.remove('vira-enter');},620);
  };
  const ready=()=>{
   window.clearTimeout(revealTimer);
   revealTimer=window.setTimeout(reveal,reducedMotion?0:Math.max(0,800-performance.now()));
  };
  if(document.readyState==='complete')ready();else window.addEventListener('load',ready,{once:true});
  // Slow nonessential assets should never keep the usable app behind the splash.
  fallbackTimer=window.setTimeout(reveal,2500);
  return()=>{window.removeEventListener('load',ready);window.clearTimeout(revealTimer);window.clearTimeout(fallbackTimer);window.clearTimeout(exitTimer);};
 },[]);
 return <App/>;
}

createRoot(rootElement).render(<Startup/>);

