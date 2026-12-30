import {Account,loadPrefs} from './Account';
import {riskFactorsTitle} from './riskHelp';
import {useEffect,useLayoutEffect,useRef,useState,type MouseEvent,type FormEventHandler} from 'react';
import {assets,choices,horizons,month,modes,type AssetTab,type NewsFilter,type ViewState,type Decision,type Route} from './model';
import {PortfolioView} from './PortfolioView';
import {NewsDetailView} from './NewsDetailView';
import {AssetRiskView} from './AssetRiskView';
import {FeedEventDetailView} from './FeedEventDetailView';
import {portfolioNews} from './portfolioNews';
import {ResearchView} from './ResearchView';
import {AssistantView} from './AssistantView';
import {initialLabState,initialFeedState,feedEvents,labPresets,getLabStateForHypothesis,type LabState} from './researchData';
import {AuthGate,Header,getSessionUser,saveSession,type SessionUser} from './Shell';
import {appHref,readRoute,routeFromUrl,getDetailBack,hasDetailBack} from './navigation';
import {SiteFooter} from './SiteFooter';
const initialView=(route:Route):ViewState=>({mode:route.mode||'topup',horizon:route.days?horizons[route.days]:month,tab:route.tab||'history',newsFilter:'all'});
export default function App(){
 const [user,setUser]=useState(getSessionUser),[route,setRoute]=useState(readRoute),[newsFilter,setNewsFilter]=useState<NewsFilter>('all'),[reason,setReason]=useState('debt-risk'),[decisions,setDecisions]=useState<Record<string,Decision>>({});
 const [lab,setLab]=useState<LabState>(initialLabState),[feed,setFeed]=useState(initialFeedState);
 const sourceRef=useRef<HTMLDialogElement>(null),mainRef=useRef<HTMLElement>(null),opener=useRef<HTMLElement|null>(null);
 const [source,setSource]=useState<{title:string;body:string}|null>(null);
 const view={...initialView(route),newsFilter};
 const [prefs,setPrefs]=useState(()=>loadPrefs(user?.identity||''));
 const latestNewsFilter=useRef(newsFilter);latestNewsFilter.current=newsFilter;
 const detailBack=getDetailBack(route);
 const sectionIdentity=[route.page,route.key??'',route.optionId??'',route.newsId??'',route.feedEventId??''].join(':');
 const lastSection=useRef(sectionIdentity);
 const sectionAnimation=useRef(false);
 useLayoutEffect(()=>{
  if(lastSection.current===sectionIdentity)return;
  lastSection.current=sectionIdentity;
  const main=mainRef.current;
  if(!main||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.getElementById('root')?.classList.remove('vira-enter');
  sectionAnimation.current=!sectionAnimation.current;
  main.style.setProperty('--vira-reveal-name',sectionAnimation.current?'vira-block-reveal-alt':'vira-block-reveal');
  main.classList.add('vira-section-enter');
  const timer=window.setTimeout(()=>main.classList.remove('vira-section-enter'),520);
  return()=>{window.clearTimeout(timer);main.classList.remove('vira-section-enter');};
 },[sectionIdentity]);
 const login=(u:SessionUser)=>{saveSession(u);setPrefs(loadPrefs(u.identity));setUser(u);};
 const logout=()=>{saveSession(null);setUser(null);};
 const focusHeading=(scrollY=0)=>requestAnimationFrame(()=>{window.scrollTo({top:scrollY,left:0,behavior:'instant'});const h=mainRef.current?.querySelector('h1');h?.setAttribute('tabindex','-1');h?.focus({preventScroll:true});});
 const updateRoute=(next:Route,reset=true,scrollY=0,filter:NewsFilter='all')=>{setRoute(next);if(reset){setNewsFilter(filter);setReason('debt-risk');focusHeading(scrollY);}};
 const navigate=(next:Route,reset=true)=>{
  const href=appHref(next),currentHref=location.pathname+location.search;
  if(currentHref!==href){
   const current=routeFromUrl(new URL(location.href)),back=getDetailBack(current);
   history.replaceState({...history.state,viraScrollY:window.scrollY,viraNewsFilter:latestNewsFilter.current},'',currentHref);
   const state=hasDetailBack(next)&&current.page!=='not-found'?
    (!reset||next.page==='account'&&current.page==='account'?(back?{viraReturnTo:back.href,viraReturnSteps:back.steps+1}:null):{viraReturnTo:currentHref,viraReturnSteps:1}):null;
   history.pushState(state,'',href);
  }
  updateRoute(next,reset);
 };
 useEffect(()=>{
  const onLocation=()=>updateRoute(readRoute(),true,history.state?.viraScrollY||0,history.state?.viraNewsFilter||'all');
  const onLink=(event:globalThis.MouseEvent)=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!(event.target instanceof Element))return;
   const anchor=event.target.closest<HTMLAnchorElement>('a[href]');
   if(!anchor||anchor.target&&anchor.target!=='_self'||anchor.hasAttribute('download'))return;
   const url=new URL(anchor.href);
   if(url.origin!==location.origin||url.hash)return;
   const next=routeFromUrl(url);
   if(next.page==='not-found')return;
   event.preventDefault();
   const back=getDetailBack(routeFromUrl(new URL(location.href)));
   if(anchor.hasAttribute('data-workspace-return')&&back&&back.href===url.pathname+url.search){
    history.go(-back.steps);return;
   }
   navigate(next);
  };
  window.addEventListener('popstate',onLocation);document.addEventListener('click',onLink);
  return()=>{window.removeEventListener('popstate',onLocation);document.removeEventListener('click',onLink);};
 },[]);
 useEffect(()=>{if(!user)return;const titles={account:'Личный кабинет',portfolio:'Санитар портфеля',asset:route.page==='asset'&&route.key?assets[route.key].name:'Карточка бумаги','asset-risk':riskFactorsTitle(view.horizon.days),'asset-goal':'Состояние инвестиционной цели',compare:'Сравнение вариантов',report:'Сравнение вариантов',assistant:'Инвестиционный помощник',lab:'AI-лаборатория',feed:'Лента событий',news:'Разбор новости','feed-event':'Разбор события','not-found':'Страница не найдена'};const item=route.page==='report'?choices(view.mode,view.horizon,route.reduceRisk).sorted.find(x=>x.id===route.optionId):null;document.title='VIRA — '+(route.page==='news'&&route.newsId?portfolioNews[route.newsId].title:route.page==='feed-event'?(feedEvents.find(event=>event.id===route.feedEventId)?.title||titles[route.page]):item?.title||titles[route.page]);},[route,user,view.mode,view.horizon]);
 useEffect(()=>{if(source&&!sourceRef.current?.open)sourceRef.current?.showModal();},[source]);
 const focus=(selector:string)=>requestAnimationFrame(()=>mainRef.current?.querySelector<HTMLElement>(selector)?.focus({preventScroll:true}));
 const click=(event:MouseEvent<HTMLElement>)=>{
  if(!(event.target instanceof Element))return;const el=event.target.closest<HTMLElement>('[data-vertex],[data-report-decision],[data-horizon],[data-tab],[data-news-filter],[data-source],[data-lab-preset],[data-feed-tab],[data-remove-rule]');if(!el)return;const d=el.dataset;
  if(d.vertex){setReason(d.vertex);const panel=mainRef.current?.querySelector('.reason-inspector');if(panel)panel.scrollTop=0;return;}
  if(d.reportDecision){setDecisions(old=>({...old,[appHref(route)]:d.reportDecision as Decision}));return;}
  if(d.horizon){const period=horizons[d.horizon];if(period===view.horizon)return;navigate({...route,days:String(period.days)},false);const id=el.closest('.horizon-picker')?.id;if(id)focus('#'+id+' [data-horizon="'+period.days+'"]');return;}
  if(d.tab){navigate({...route,tab:d.tab as AssetTab},false);focus('[data-tab="'+d.tab+'"]');return;}
  if(d.newsFilter){setNewsFilter(d.newsFilter as NewsFilter);focus('[data-news-filter="'+d.newsFilter+'"]');return;}
  if(d.source!==undefined&&route.key){const item=assets[route.key],report=d.source==='report',news=item.events[Number(d.source)];if(!report&&!news)return;opener.current=el;setSource({title:report?'Учебный отчёт · '+item.name:news[0],body:report?item.stats.map(([name,value])=>name+' — '+value).join('. ')+'. Данные заданы для проверки макета.':news[3]});return;}
  if(d.labPreset){if(d.labPreset==='div'||d.labPreset==='momentum')setLab(labPresets[d.labPreset]);return;}
  if(d.feedTab){setFeed(old=>({...old,tab:d.feedTab as typeof old.tab}));return;}
  if(d.removeRule!==undefined)setFeed(old=>({...old,rules:old.rules.filter((_,index)=>index!==Number(d.removeRule))}));
 };
 const submit:FormEventHandler<HTMLElement>=(e)=>{if(!(e.target instanceof HTMLFormElement))return;const form=e.target;const read=(id:string)=>form.querySelector<HTMLInputElement|HTMLTextAreaElement>('#'+id)?.value.trim()||'';if(form.id==='lab-form'){e.preventDefault();const hypothesis=read('lab-hypothesis-input');if(hypothesis)setLab(getLabStateForHypothesis(hypothesis));}else if(form.id==='feed-rule-form'){e.preventDefault();const val=read('feed-rule-input');if(val&&!feed.rules.includes(val)){setFeed(old=>({...old,rules:[val,...old.rules]}));form.reset();}}};
 const research=['assistant','lab','feed'].includes(route.page);
 return <><button type="button" className="skip" onClick={()=>{if(mainRef.current)mainRef.current.focus();else document.getElementById('auth-title')?.focus();}}>К содержанию</button>{!user?<AuthGate onLogin={login}/>:<div className="workspace-layout"><Header key={user.identity} prefs={prefs} view={view} returnLink={detailBack} nav={route.page==='feed-event'||(route.page==='news'&&detailBack?.page==='feed')?'feed':research||route.page==='account'?route.page:'portfolio'} feedBack={route.page==='feed-event'?appHref({page:'feed'}):undefined} user={user} onLogout={logout} portfolio={modes[view.mode]} compareBack={route.page==='report'?appHref({page:'compare',mode:view.mode,days:String(view.horizon.days),reduceRisk:route.reduceRisk}):undefined} portfolioBack={route.page==='compare'||route.page==='account'||route.page==='asset'||route.page==='news'?appHref({page:'portfolio',mode:view.mode,days:String(view.horizon.days)}):undefined} assetBack={route.page==='asset-risk'||route.page==='asset-goal'?appHref({page:'asset',key:route.key,mode:view.mode,days:String(view.horizon.days),tab:route.page==='asset-risk'?'scenarios':route.tab}):undefined} portfolioPeriod={route.page==='portfolio'?view.horizon:undefined} onPeriodChange={period=>navigate({...route,days:String(period.days)},false)} feedDateRange={feed.dateRange} onFeedDateChange={dateRange=>setFeed(old=>({...old,dateRange}))}/><main className="shell workspace-main" id="main" tabIndex={-1} ref={mainRef} onClick={click} onSubmit={submit}>{route.page==='account'?<Account key={route.key||'profile'} section={route.key} user={user} view={view} prefs={prefs} onSave={setPrefs} logout={logout}/>:route.page==='not-found'?<section className="card"><h1>Страница не найдена</h1><p>Проверьте адрес или вернитесь к портфелю.</p><a className="button" href={appHref({page:'portfolio'})}>К портфелю</a></section>:route.page==='feed-event'&&route.feedEventId?<FeedEventDetailView key={route.feedEventId} id={route.feedEventId}/>:route.page==='news'&&route.newsId?<NewsDetailView key={route.newsId} id={route.newsId} view={view}/>:route.page==='asset-risk'&&route.key?<AssetRiskView key={route.key} assetKey={route.key} view={view}/>:route.page==='assistant'?<AssistantView key={user.identity} userIdentity={user.identity}/>:research?<ResearchView page={route.page} labState={lab} feedState={feed} resetFeedFilters={()=>setFeed(old=>({...old,tab:'all',dateRange:{start:'',end:''}}))}/>:<PortfolioView prefs={prefs} key={user.identity} view={view} route={route} decision={decisions[appHref(route)]} activeReason={reason} userName={prefs.name||user.name} userIdentity={user.identity}/>}</main><SiteFooter/></div>}
 <dialog id="source-dialog" aria-labelledby="source-title" ref={sourceRef} onClose={()=>{setSource(null);opener.current?.focus();opener.current=null;}}>{source&&<><h2 id="source-title">{source.title}</h2><p>{source.body}</p><form method="dialog"><button className="button secondary" type="submit">Закрыть</button></form></>}</dialog></>;
}
