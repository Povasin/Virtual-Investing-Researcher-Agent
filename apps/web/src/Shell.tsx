import {calculate,month} from './model';
import {loadPositionGoals,formatGoalStatus} from './positionGoals';
import {useEffect,useRef,useState,type FormEvent,type RefObject} from 'react';
import {css,icon,symbol} from './ui';
import {appHref} from './navigation';
import {type FeedDateRange} from './researchData';
import {AccountMenu,type Prefs} from './Account';
import type {ViewState} from './model';
import {FeedCalendar} from './FeedCalendar';
import {assets,horizons,type Horizon,type PortfolioMode,type Route} from './model';
export interface SessionUser {name:string;identity:string;goal?:string}
import {demoUser,loadUsers,matches,credentials,usersKey} from './localUsers';
const sessionKey='vira_session_v1';
export function getSessionUser():SessionUser|null{try{const user=JSON.parse(sessionStorage.getItem(sessionKey)||localStorage.getItem(sessionKey)||'null');return user&&typeof user.name==='string'&&typeof user.identity==='string'?user:null;}catch{return null;}}
export function saveSession(user:SessionUser|null){try{if(user){const value=JSON.stringify({name:user.name,identity:user.identity,goal:user.goal||'Дивиденды'});sessionStorage.setItem(sessionKey,value);localStorage.setItem(sessionKey,value);}else{sessionStorage.removeItem(sessionKey);localStorage.removeItem(sessionKey);}}catch{}}
function BrandMark(){
 return <span className="brand-mark" aria-hidden="true"><i/><i/><i/></span>;
}
function Password({id,name,placeholder,autocomplete,label='Пароль'}:{id:string;name:string;placeholder:string;autocomplete:string;label?:string}){
 const [show,setShow]=useState(false);
 return <div className="auth-field">
  <label htmlFor={id}>{label}</label>
  <div className="auth-input-wrap">
   <input type={show?'text':'password'} id={id} name={name} autoComplete={autocomplete} placeholder={placeholder} required/>
   <button type="button" className="auth-eye" data-toggle-pass={id} aria-label={show?'Скрыть пароль':'Показать пароль'} aria-pressed={show} onClick={()=>setShow(!show)}>
    {show?<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8"/><path d="M9.9 5.2A10.7 10.7 0 0112 5c5.4 0 9 5.3 9 7a9.8 9.8 0 01-2.4 3.3M6.2 6.2C3.9 7.7 3 10.1 3 12c0 1.7 3.6 7 9 7 1.2 0 2.3-.3 3.2-.7"/></svg>:<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M3 12s3.2-7 9-7 9 7 9 7-3.2 7-9 7-9-7-9-7Z"/><circle cx="12" cy="12" r="3"/></svg>}
   </button>
  </div>
 </div>;
}
export function AuthGate({onLogin}:{onLogin:(user:SessionUser)=>void}){
 const [mode,setMode]=useState<'login'|'register'>('login'),[error,setError]=useState(''),[recoveryNotice,setRecoveryNotice]=useState(false);
 const switchMode=(value:'login'|'register')=>{setMode(value);setError('');setRecoveryNotice(false);};
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();setError('');setRecoveryNotice(false);
  const data=new FormData(event.currentTarget),identity=String(data.get('identity')||'').trim(),password=String(data.get('password')||''),name=String(data.get('name')||'').trim(),users=loadUsers();
  if(mode==='login'){
   if(!identity||!password){setError('Введите e-mail и пароль.');return;}
   const found=users.find(u=>u.identity.toLowerCase()===identity.toLowerCase());
   if(!found||!await matches(found,password).catch(()=>false)){setError('Неверный e-mail или пароль. Попробуйте снова или используйте демо-вход.');return;}
   onLogin(found);return;
  }
  if(!name){setError('Укажите ваше имя.');return;}
  if(identity.length<3){setError('Укажите корректный e-mail.');return;}
  if(password.length<6){setError('Пароль должен содержать не менее 6 символов.');return;}
  if(password!==data.get('passwordConfirm')){setError('Пароли не совпадают.');return;}
  if(users.some(u=>u.identity.toLowerCase()===identity.toLowerCase())){setError('Аккаунт с таким e-mail уже существует.');return;}
  try{
   const user={name,identity,...await credentials(password)};
   localStorage.setItem(usersKey,JSON.stringify([...users,user]));
   onLogin({name,identity});
  }catch{setError('Не удалось создать аккаунт. Проверьте доступ к хранилищу и защищённое соединение.')}
 };
 return <main id="auth-gate" className="auth-gate" aria-labelledby="auth-title">
  <div className="auth-shell">
   <section className="auth-panel" aria-labelledby="auth-title">
    <header className="auth-brand" aria-label="VIRA, санитар портфеля"><BrandMark/><strong className="auth-logo">VIRA</strong></header>
    <div className="auth-card">
     <h1 id="auth-title" className="auth-heading" tabIndex={-1}>{mode==='login'?'Вход':'Регистрация'}</h1>
     <div id="auth-error" className="auth-error" role="alert" hidden={!error}>{error}</div>
     <form id="login-form" className="auth-form" noValidate hidden={mode!=='login'} onSubmit={submit}>
      <label className="auth-field"><span>E-mail</span><input type="text" inputMode="email" id="login-identity" name="identity" autoComplete="username" placeholder="name@example.com" required/></label>
      <Password id="login-password" name="password" placeholder="Введите пароль" autocomplete="current-password"/>
      <button type="submit" className="button auth-submit">Войти</button>
     </form>
     <form id="register-form" className="auth-form" hidden={mode!=='register'} noValidate onSubmit={submit}>
      <label className="auth-field"><span>Имя</span><input type="text" id="reg-name" name="name" autoComplete="name" placeholder="Ваше имя" required/></label>
      <label className="auth-field"><span>E-mail</span><input type="text" inputMode="email" id="reg-identity" name="identity" autoComplete="username" placeholder="name@example.com" required/></label>
      <Password id="reg-password" name="password" placeholder="Минимум 6 символов" autocomplete="new-password"/>
      <Password id="reg-password-confirm" name="passwordConfirm" placeholder="Повторите пароль" autocomplete="new-password" label="Повтор пароля"/>
      <button type="submit" className="button auth-submit">Создать аккаунт</button>
     </form>
     <div className="auth-social">
      <div className="auth-divider">{mode==='login'?'или войдите через':'или зарегистрируйтесь через'}</div>
      <div className="auth-social-buttons">
       <button type="button" className="auth-provider" aria-label="Войти через VK" onClick={()=>setError('Вход через VK пока не подключён. Используйте e-mail или демо.')}><span className="auth-provider-icon auth-provider-vk" aria-hidden="true">VK</span></button>
       <button type="button" className="auth-provider" aria-label="Войти через Яндекс" onClick={()=>setError('Вход через Яндекс пока не подключён. Используйте e-mail или демо.')}><span className="auth-provider-icon auth-provider-yandex" aria-hidden="true">Я</span></button>
      </div>
     </div>
     <div className="auth-account-links">
      {mode==='login'?<>
       <p>Нет аккаунта? <button type="button" id="tab-register" className="auth-text-link" onClick={()=>switchMode('register')}>Зарегистрируйтесь</button></p>
       <button type="button" className="auth-text-link" id="forgot-password-btn" onClick={()=>setRecoveryNotice(true)}>Не помню пароль</button>
       {recoveryNotice&&<p className="auth-recovery-notice" role="status">Восстановление пароля пока не подключено. Вы можете воспользоваться демо-входом.</p>}
      </>:<p>Уже есть аккаунт? <button type="button" id="tab-login" className="auth-text-link" onClick={()=>switchMode('login')}>Войти</button></p>}
     </div>
    </div>
    <footer className="auth-bottom"><button type="button" id="demo-login-btn" className="button ghost auth-demo-btn" hidden={mode!=='login'} onClick={()=>onLogin(demoUser)}>Попробовать демо</button></footer>
   </section>
   <div className="auth-showcase">
    <picture>
     <source media="(max-width: 820px)" srcSet={import.meta.env.BASE_URL+'auth-greeting.png'}/>
     <img className="auth-illustration" src={import.meta.env.BASE_URL+'auth-scene.png'} alt="" decoding="async" fetchPriority="high"/>
    </picture>
   </div>
  </div>
 </main>;
}
function Notifications({portfolio,prefs,identity}:{portfolio:PortfolioMode;prefs:Prefs;identity:string}) {
 const [open,setOpen]=useState(false),[read,setRead]=useState<string[]>([]);
 const panel=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const items=[{key:'A',title:'СеверТех: стоимость долга',body:'Новые условия финансирования могут увеличить расходы.',date:'10 нояб.'},{key:'O2',title:'Энергия: нет стакана',body:'Снимок заявок недоступен.',date:'1 нояб.'}].filter(item=>portfolio.amounts[item.key]>0&&(item.key==='A'?prefs.news:prefs.data));
 if(prefs.alerts){
  const r=calculate(portfolio.amounts,portfolio.cash,month);
  for(const [id,title,hit] of [['loss','Риск за месяц',r.monthLoss/r.total*100>=prefs.loss],['single','Доля одной бумаги',r.share>=prefs.single],['stocks','Доля акций',r.stockShare>=prefs.stocks]] as const)
   if(hit)items.push({key:'limit-'+id,title,body:'Достигнут личный лимит',date:''});
 }
 if(prefs.goals){
  const goals=loadPositionGoals(localStorage,identity,portfolio.goals??{},Object.keys(assets));
  for(const [id,goal] of Object.entries(goals)){
   if(!goal||!portfolio.amounts[id])continue;
   const status=formatGoalStatus(goal,assets[id].price);
   if(status.tone==='warn'||status.tone==='bad')items.push({key:'goal-'+id,title:assets[id].name+' · '+goal.title,body:status.label,date:''});
  }
 }
 const unread=items.filter(item=>!read.includes(item.key)).length;
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!panel.current?.contains(event.target))setOpen(false);};
  document.addEventListener('pointerdown',outside);return ()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 return <div className="workspace-notifications" ref={panel} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}} onKeyDown={event=>{if(event.key==='Escape'){setOpen(false);trigger.current?.focus();}}}>
  <button type="button" className="notification-bell" ref={trigger} aria-label={'Уведомления, непрочитанных: '+unread} aria-expanded={open} aria-controls="notification-popover" onClick={()=>setOpen(value=>!value)}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor"><path d="M12 2a2 2 0 0 0-2 2v.6A7 7 0 0 0 5 11v3.4l-2 2.8a1 1 0 0 0 .8 1.6h16.4a1 1 0 0 0 .8-1.6l-2-2.8V11a7 7 0 0 0-5-6.4V4a2 2 0 0 0-2-2Zm-3 18a3 3 0 0 0 6 0H9Z"/></svg>{unread>0&&<span className="notification-count" aria-hidden="true">{unread}</span>}</button>
  {open&&<section className="notification-popover" id="notification-popover" aria-label="Уведомления"><div className="notification-heading"><h2>Уведомления</h2>{unread>0&&<button type="button" onClick={()=>setRead(items.map(item=>item.key))}>Прочитать все</button>}</div><div className="notification-items">{items.length?items.map(item=><a key={item.key} className={'notification-item'+(!read.includes(item.key)?' unread':'')} href={appHref(item.key.startsWith('limit-')?{page:'account',key:'limits'}:item.key.startsWith('goal-')?{page:'asset-goal',key:item.key.slice(5)}:{page:'asset',key:item.key})} onClick={()=>{setRead(old=>old.includes(item.key)?old:[...old,item.key]);setOpen(false);}}><span className="notification-dot" aria-hidden="true"/><span><strong>{item.title}</strong><small>{item.body}</small><small className="notification-date">{item.date}</small></span></a>):<p>Новых уведомлений нет.</p>}</div><a className="notification-all" href={appHref({page:'feed'})} onClick={()=>setOpen(false)}>Все события {icon('arrow')}</a></section>}
 </div>;
}
function HeaderSearch(){
 const [query,setQuery]=useState(''),[open,setOpen]=useState(false),[active,setActive]=useState(-1);
 const panel=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),links=useRef<(HTMLAnchorElement|null)[]>([]);
 const normalize=(text:string)=>text.toLocaleLowerCase('ru-RU').replaceAll('ё','е').trim();
 const entries=[...Object.entries(assets).map(([key,asset])=>({id:key,label:asset.name,description:asset.ticker+' · '+asset.kind,route:{page:'asset',key} as Route,mark:symbol(asset)})),
  ...([{page:'portfolio',label:'Портфель',description:'Стоимость и состав портфеля',glyph:'chart'},{page:'assistant',label:'Помощник',description:'Инвестиционный помощник',glyph:'branches'},{page:'lab',label:'Лаборатория',description:'Проверка стратегий',glyph:'book'},{page:'feed',label:'Лента событий',description:'Новости и события',glyph:'source'},{page:'compare',label:'Сценарии портфеля',description:'Сравнение вариантов',glyph:'chart'}] as const).map(item=>({id:item.page,label:item.label,description:item.description,route:{page:item.page} as Route,mark:icon(item.glyph)}))];
 const words=normalize(query).split(/\s+/).filter(Boolean);
 const results=words.length?entries.filter(item=>words.every(word=>normalize(item.label+' '+item.description).includes(word))):entries.slice(0,4);
 const close=()=>{setOpen(false);setActive(-1);};
 useEffect(()=>{if(!open)return;const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!panel.current?.contains(event.target))close();};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[open]);
 return <div className="workspace-search" ref={panel} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))close();}}>
  <div className="workspace-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.4"/><path d="m15.6 15.6 4.2 4.2"/></svg><input ref={input} type="search" role="combobox" aria-label="Поиск по VIRA" aria-expanded={open} aria-controls={open?'workspace-search-results':undefined} aria-autocomplete="list" aria-activedescendant={open&&active>=0?'workspace-search-result-'+active:undefined} placeholder="Поиск" value={query} autoComplete="off" onFocus={()=>setOpen(true)} onClick={()=>setOpen(true)} onChange={event=>{setQuery(event.target.value);setActive(-1);setOpen(true);}} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();close();}else if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setOpen(true);if(results.length)setActive(old=>event.key==='ArrowDown'?(old+1)%results.length:old<=0?results.length-1:old-1);}else if(event.key==='Enter'&&open&&results.length){event.preventDefault();links.current[Math.max(active,0)]?.click();}}}/></div>
  {open&&<div className="workspace-search-popover"><div id="workspace-search-results" role="listbox" aria-label="Результаты поиска">{results.map((item,index)=><a key={item.id} id={'workspace-search-result-'+index} role="option" aria-selected={active===index} ref={element=>{links.current[index]=element;}} href={appHref(item.route)} className="workspace-search-result" onClick={()=>{setQuery('');close();}}><span className="workspace-search-mark">{item.mark}</span><span className="workspace-search-copy"><strong>{item.label}</strong><small>{item.description}</small></span>{icon('arrow')}</a>)}</div>{!results.length&&<p role="status">Ничего не найдено</p>}</div>}
 </div>;
}
export function Header({prefs,view,nav,user,onLogout,portfolio,portfolioPeriod,onPeriodChange,feedDateRange,onFeedDateChange,portfolioBack,feedBack,assetBack,compareBack,returnLink}:{prefs:Prefs;view:ViewState;returnLink?:{href:string;label:string};nav:string;user:SessionUser;onLogout:()=>void;portfolio:PortfolioMode;portfolioPeriod?:Horizon;portfolioBack?:string;compareBack?:string;feedBack?:string;assetBack?:string;onPeriodChange:(period:Horizon)=>void;feedDateRange:FeedDateRange;onFeedDateChange:(range:FeedDateRange)=>void}){
 const [scrolled,setScrolled]=useState(()=>window.scrollY>8);
 useEffect(()=>{const update=()=>setScrolled(window.scrollY>8);update();window.addEventListener('scroll',update,{passive:true});return()=>window.removeEventListener('scroll',update);},[]);
 const sections=[['portfolio','Портфель','chart'],['assistant','Помощник','branches'],['lab','Лаборатория','book'],['feed','Лента событий','source']] as const;
 return <><aside className="workspace-sidebar" aria-label="Навигация VIRA">
  <a className="brand" href={appHref({page:'portfolio'})} aria-label="VIRA, Санитар портфеля"><BrandMark/><span>VIRA</span></a>
  <nav className="workspace-nav" aria-label="Разделы VIRA">{sections.map(([value,label,glyph])=><a key={value} href={appHref({page:value})} data-nav={value} aria-current={nav===value?'page':undefined} title={label}>{icon(glyph)}<span>{label}</span></a>)}</nav>
  <button id="logout-btn" type="button" className="workspace-logout" onClick={onLogout}><span aria-hidden="true">↪</span><span>Выйти</span></button>
 </aside><header className={"workspace-topbar"+(scrolled?" is-scrolled":"")} id="app-header">
  <div className="workspace-section-name">{portfolioPeriod?<div id="horizon-overview" className="segmented horizon-picker workspace-horizon-picker" role="group" aria-label="Горизонт прогноза">{Object.values(horizons).map(period=><button type="button" key={period.days} data-horizon={period.days} title={period.term} aria-pressed={period.days===portfolioPeriod.days} onClick={()=>onPeriodChange(period)}>{period.label}</button>)}</div>:returnLink?<a className="workspace-portfolio-back" href={returnLink.href} data-workspace-return=""><span aria-hidden="true">‹</span> {returnLink.label}</a>:compareBack?<a className="workspace-portfolio-back" href={compareBack}><span aria-hidden="true">‹</span> Все варианты</a>:assetBack?<a className="workspace-portfolio-back" href={assetBack}><span aria-hidden="true">‹</span> К карточке бумаги</a>:portfolioBack?<a className="workspace-portfolio-back" href={portfolioBack}><span aria-hidden="true">‹</span> К портфелю</a>:feedBack?<a className="workspace-portfolio-back" href={feedBack}><span aria-hidden="true">‹</span> К ленте событий</a>:nav==='feed'?<FeedCalendar range={feedDateRange} onChange={onFeedDateChange}/>:sections.find(([key])=>key===nav)?.[1]}</div>
  <div className="workspace-actions"><HeaderSearch/><Notifications identity={user.identity} portfolio={portfolio} prefs={prefs}/><AccountMenu user={user} prefs={prefs} view={view} logout={onLogout}/></div>
 </header></>;
}
export function Dialogs({mcpRef,trailerRef,videoRef,onConnect}:{mcpRef:RefObject<HTMLDialogElement|null>;trailerRef:RefObject<HTMLDialogElement|null>;videoRef:RefObject<HTMLVideoElement|null>;onConnect:(env:string)=>void}){const trailerUrl=import.meta.env.BASE_URL+'vira-trailer.mp4';return <><dialog id="mcp-dialog" aria-labelledby="mcp-dialog-title" ref={mcpRef}><h2 id="mcp-dialog-title">Подключение T-Invest MCP</h2><p className="sub">Введите токен «Только чтение» для загрузки реального или песочного счёта. Выставление ордеров и переводы недоступны.</p><form id="mcp-form" className="auth-form" style={css('margin-top:16px')} onSubmit={event=>{event.preventDefault();onConnect((event.currentTarget.querySelector('#mcp-env') as HTMLSelectElement).value);event.currentTarget.reset();mcpRef.current?.close();}}><label className="auth-field"><span>Контур</span><select id="mcp-env"><option value="sandbox">Песочница (sandbox-invest-public-api.tbank.ru)</option><option value="prod">Боевой контур (только чтение)</option></select></label><label className="auth-field"><span>Токен T-Invest (Read-Only)</span><input type="password" id="mcp-token" placeholder="t.xxxxxxxxxxxxxxxxxxxx"/></label><div style={css('display:flex; gap:10px; justify-content:flex-end; margin-top:6px;')}><button type="button" className="button secondary" id="mcp-cancel-btn" onClick={()=>mcpRef.current?.close()}>Закрыть</button><button type="submit" className="button">Подключить счёт</button></div></form></dialog>
 <dialog id="trailer-dialog" aria-label="Видео-трейлер VIRA" ref={trailerRef} onClose={()=>videoRef.current?.pause()} onClick={e=>{if(e.target===e.currentTarget)trailerRef.current?.close()}} style={css('max-width:840px; width:92%; border:none; border-radius:16px; padding:20px; box-shadow:0 16px 48px rgba(0,0,0,0.28); background:#ffffff; margin:auto;')}><div style={css('display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;')}><div style={css('display:flex; align-items:center; gap:8px;')}><span style={css('display:inline-block; width:10px; height:10px; border-radius:50%; background:#ffdd2d;')}/><h3 style={css('margin:0; font-size:17px; font-weight:700; color:#1c2024;')}>Видео-трейлер VIRA (Интеллектуальный агент Т-Инвестиций)</h3></div><button id="close-trailer-btn" type="button" style={css('background:none; border:none; font-size:26px; cursor:pointer; color:#6c7682; line-height:1; padding:0 4px;')} aria-label="Закрыть" onClick={()=>trailerRef.current?.close()}>×</button></div><video ref={videoRef} id="trailer-video" src={trailerUrl} controls preload="none" style={css('width:100%; border-radius:10px; background:#000; max-height:70vh; display:block;')}><source src={trailerUrl} type="video/mp4"/></video><div style={css('margin-top:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:13px; color:#62666e;')}><span>Демонстрация 3 экранов: прогноз портфеля, карточка актива и сценарное сравнение</span><div style={css('display:flex; gap:12px;')}><a href={trailerUrl} target="_blank" rel="noreferrer" style={css('color:#1c2024; font-weight:600; text-decoration:none;')}>↗ Открыть в новой вкладке</a><a href={trailerUrl} download style={css('color:#1c2024; font-weight:600; text-decoration:none;')}>⬇ Скачать MP4 (26 МБ)</a></div></div></dialog></>}
