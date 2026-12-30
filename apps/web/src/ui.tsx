import {Children,type CSSProperties,type ReactNode} from 'react';
import type {Asset} from './model';
export const css=(value:string):CSSProperties=>Object.fromEntries(value.split(';').filter(x=>x.includes(':')).map(x=>{const i=x.indexOf(':');const key=x.slice(0,i).trim();return [key.startsWith('--')?key:key.replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),x.slice(i+1).trim()]}));
export const keyed=(children:ReactNode)=>Children.toArray(children);
export const pill=(tone:string,label:ReactNode)=><span className={'pill '+tone}>{label}</span>;
const icons = {
  chart:<><path d="M4 5.5h2v13H20v2H4z"/><path d="m8 15 3.5-3.8 3 2.2L19 8.5l1.5 1.4-5.7 6.2-3-2.2-2.3 2.5z"/></>,
  branches:<><path d="M4 11h5c2 0 3.2-1.3 4.6-3.3L15.4 5H20v2h-3.6l-1.3 1.9c-1.4 2-2.4 3.2-4 3.7 1.6.5 2.6 1.7 4 3.7l1.3 1.7H20v2h-4.6l-1.8-2.5C12.2 15.5 11 14 9 14H4z"/></>,
  book:<><path d="M5 5h14a2 2 0 0 1 2 2v2H3V7a2 2 0 0 1 2-2zm-2 6h18v3H3zm0 5h18v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></>,
  arrow:<><path d="m8 4 8 8-8 8-1.5-1.5L13 12 6.5 5.5z"/></>,
  plus:<><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></>,
  edit:<><path d="m14.7 5.3 4 4L9 19l-4.9.9L5 15zM16.1 3.9l1.2-1.2a1.8 1.8 0 0 1 2.5 0l1.5 1.5a1.8 1.8 0 0 1 0 2.5l-1.2 1.2z"/></>,
  warning:<><path fillRule="evenodd" d="M10.7 4.8a1.5 1.5 0 0 1 2.6 0l7.8 13.5a1.5 1.5 0 0 1-1.3 2.2H4.2a1.5 1.5 0 0 1-1.3-2.2zM11 9v5h2V9zm0 7v2h2v-2z"/></>,
  down:<><path d="M5 5h2.7l9.8 9.8V9H20v11H9v-2.5h6.8L5 6.7z"/></>,
  calendar:<><path d="M6 3h2v2h8V3h2v2h1a2 2 0 0 1 2 2v3H3V7a2 2 0 0 1 2-2h1V3zM3 12h18v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7z"/></>,
  source:<><path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm7 2v4h4l-4-4zm-5 7v1.5h7V12zm0 3.5V17h7v-1.5z"/></>
};

export const icon=(name:keyof typeof icons)=><svg className="ui-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">{icons[name]}</svg>;
export const link=(to:string,label:ReactNode,variant="")=><a className={'button '+variant} href={to}>{label}{icon('arrow')}</a>;
export const symbol=(asset:Asset)=><span className={'symbol '+asset.style} aria-hidden="true">{asset.initials}</span>;
