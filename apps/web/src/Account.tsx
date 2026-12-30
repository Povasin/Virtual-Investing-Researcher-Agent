import {useEffect,useRef,useState,type FormEvent} from 'react';
import {assets,modes,money,calculate,percent,month,type ViewState} from './model';
import {appHref} from './navigation';
import {loadPositionGoals,formatGoalStatus} from './positionGoals';
import {icon,symbol} from './ui';
import type {SessionUser} from './Shell';
import {changePassword,demoUser} from './localUsers';
import './account.css';

const sections=[
 ['profile','Мой профиль'],['invest','Инвестиционные настройки'],['goals','Мои цели'],['limits','Лимиты риска'],
 ['alerts','Уведомления'],['portfolios','Мои портфели'],['security','Безопасность'],['plan','Подписка'],['help','Поддержка']
] as const;
const colors=['#ffdf36','#cceee1','#d4e5ff','#eadcff','#ffd8cb'];
const defaults={name:'',color:colors[0],experience:'Не указан',horizon:'Не указан',risk:'Не указан',goal:'',loss:10,single:45,stocks:70,news:true,data:true,alerts:false,goals:false};
export type Prefs=typeof defaults;
const prefKey=(id:string)=>'vira_profile_v1:'+id.toLowerCase();
export function loadPrefs(id:string):Prefs{
 try{return {...defaults,...JSON.parse(localStorage.getItem(prefKey(id))||'{}')}}catch{return defaults}
}
type Props={user:SessionUser;prefs:Prefs;view:ViewState;logout:()=>void};
const accountUrl=(key:string,view:ViewState)=>appHref({page:'account',key,mode:view.mode,days:String(view.horizon.days)});
function Avatar({name,color}:{name:string;color:string}){
 return <span className="workspace-avatar" style={{background:color}} aria-hidden="true">{name.trim().charAt(0).toUpperCase()||'V'}</span>
}
export function AccountMenu({user,prefs,view,logout}:Props){
 const [open,setOpen]=useState(false),root=useRef<HTMLDivElement>(null),button=useRef<HTMLButtonElement>(null);
 const name=prefs.name||user.name;
 useEffect(()=>{
  if(!open)return;
  const close=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false)};
  document.addEventListener('pointerdown',close);
  return ()=>document.removeEventListener('pointerdown',close);
 },[open]);
 return <div className="workspace-account account-menu" ref={root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);button.current?.focus()}}}>
  <button className="account-trigger" type="button" ref={button} aria-label="Личный кабинет" aria-expanded={open} onClick={()=>setOpen(!open)}><Avatar name={name} color={prefs.color}/></button>
  {open&&<nav className="account-popup" aria-label="Меню профиля"><div className="account-person"><Avatar name={name} color={prefs.color}/><div><strong>{name}</strong><small>{user.identity}</small></div></div>
  {sections.map(([key,label])=><a key={key} href={accountUrl(key,view)} onClick={()=>setOpen(false)}>{label}{icon('arrow')}</a>)}
  <button type="button" onClick={logout}>Выйти</button></nav>}
 </div>
}
export function Account({section,user,view,prefs,onSave,logout}:Props&{section?:string;onSave:(p:Prefs)=>void}){
 const [key,title]=sections.find(([id])=>id===section)||sections[0];
 const [draft,setDraft]=useState({...prefs,name:prefs.name||user.name,goal:prefs.goal||user.goal||'Не указана'});
 const [notice,setNotice]=useState('');
 const nav=useRef<HTMLElement>(null);
 const brokerDialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const current=nav.current?.querySelector<HTMLElement>('[aria-current]');
  if(nav.current&&current&&nav.current.scrollWidth>nav.current.clientWidth)
   nav.current.scrollLeft=current.offsetLeft-nav.current.offsetLeft-8;
 },[key]);
 const goals=loadPositionGoals(localStorage,user.identity,modes.topup.goals??{},Object.keys(assets));
 const portfolio=modes[view.mode], result=calculate(portfolio.amounts,portfolio.cash,month);
 const update=(patch:Partial<Prefs>)=>{setDraft({...draft,...patch});setNotice('')};
 const save=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();e.stopPropagation();
  if(key==='security'){
   const form=e.currentTarget,fields=new FormData(form),password=String(fields.get('newPassword'));
   if(password!==fields.get('confirm')){setNotice('Пароли не совпадают');return}
   try{
    if(!await changePassword(user.identity,String(fields.get('current')),password)){setNotice('Неверный текущий пароль');return}
    form.reset();setNotice('Пароль изменён');
   }catch{setNotice('Не удалось изменить пароль')}
   return;
  }
  const next={...draft,name:draft.name.trim()};
  if(!next.name){setNotice('Введите имя');return}
  try{localStorage.setItem(prefKey(user.identity),JSON.stringify(next));onSave(next);setNotice('Изменения сохранены в этом браузере')}catch{setNotice('Не удалось сохранить изменения. Проверьте доступ к хранилищу браузера.')}
 };
 const select=(field:'goal'|'experience'|'horizon'|'risk',label:string,options:string[])=><label className="auth-field"><span>{label}</span><select value={draft[field]} onChange={e=>update({[field]:e.target.value})}>{[...new Set([...options,draft[field]])].map(x=><option key={x}>{x}</option>)}</select></label>;
 const limits=[['loss','Убыток за месяц',result.monthLoss/result.total*100],['single','Доля одной бумаги',result.share],['stocks','Доля акций',result.stockShare]] as const;
 const editable=['profile','invest','limits','alerts'].includes(key);
 return <div className="account-page">
  <h1>Личный кабинет</h1>
  <div className="account-grid">
   <nav ref={nav} className="account-nav" aria-label="Разделы кабинета">{sections.map(([id,label])=><a key={id} href={accountUrl(id,view)} aria-current={id===key?'page':undefined}>{label}{icon('arrow')}</a>)}</nav>
   <section className="account-content"><h2>{title}</h2>
   <form onSubmit={save} className="account-body">
    {key==='profile'&&<>
     <div className="account-person"><Avatar name={draft.name} color={draft.color}/><div><strong>{draft.name}</strong><small>{user.identity}</small></div></div>
     <div className="account-fields"><label className="auth-field"><span>Имя</span><input autoComplete="given-name" maxLength={50} required value={draft.name} onChange={e=>update({name:e.target.value})}/></label>
     <label className="auth-field"><span>E-mail для входа</span><input readOnly value={user.identity}/></label></div>
     <div className="account-colors"><strong>Цвет аватара</strong><div>{colors.map((color,i)=><button type="button" key={color} style={{background:color}} aria-label={['Жёлтый','Зелёный','Голубой','Сиреневый','Персиковый'][i]} aria-pressed={draft.color===color} onClick={()=>update({color})}>{draft.color===color?'✓':''}</button>)}</div></div>
    </>}
    {key==='invest'&&<><div className="account-fields">
     {select('goal','Основная цель',['Не указана','Рост капитала','Дивиденды','Сохранение капитала','Регулярный доход'])}
     {select('experience','Опыт инвестирования',['Не указан','До года','От 1 до 3 лет','Более 3 лет'])}
     {select('horizon','Горизонт инвестирования',['Не указан','До года','1–3 года','3–5 лет','Более 5 лет'])}
     {select('risk','Отношение к риску',['Не указан','Осторожное','Умеренное','Готов к высокому риску'])}
    </div></>}
    {key==='goals'&&Object.entries(assets).map(([id,item])=>{
     const goal=goals[id],status=goal?formatGoalStatus(goal,item.price):{tone:'neutral',label:'Нет цели'};
     return <a className="account-row" key={id} href={appHref({page:goal?'asset-goal':'asset',key:id,mode:view.mode,days:String(view.horizon.days)})}>{symbol(item)}<div><strong>{item.name}</strong><small>{goal?.title||'Добавить цель в карточке бумаги'}</small></div><span className={'news-detail-status '+status.tone}>{status.label}</span>{icon('arrow')}</a>
    })}
    {key==='limits'&&<>
     {limits.map(([id,label,value])=><label key={id} className="account-row"><div><strong>{label}</strong><small>Сейчас по модели {percent(value)}</small></div><span className="auth-field"><input aria-label={label} type="number" min="1" max="100" required value={draft[id]||''} onChange={e=>update({[id]:Number(e.target.value)})}/></span>%</label>)}
    </>}
    {key==='alerts'&&<>{([['news','Новости эмитентов'],['data','Недоступность рыночных данных'],['alerts','Достижение лимитов риска'],['goals','Цели, требующие внимания']] as const).map(([id,label])=><label key={id} className="account-row"><div>{label}</div><input type="checkbox" checked={draft[id]} onChange={e=>update({[id]:e.target.checked})}/></label>)}</>}
    {key==='portfolios'&&<>{Object.entries(modes).map(([id,m])=><a key={id} className="account-row" href={appHref({page:'portfolio',mode:id,days:String(view.horizon.days)})}><div><strong>{m.name}</strong><small>{Object.keys(m.amounts).length} бумаги · Денежный остаток {money(m.cash)}</small></div><strong>{money(calculate(m.amounts,m.cash).total)}</strong>{icon('arrow')}</a>)}
     <div className="account-row">
      <div>
       <strong>Подключение через API брокера</strong>
      </div>
      <button type="button" className="button" aria-haspopup="dialog" onClick={()=>brokerDialog.current?.showModal()}>Подключить</button>
      <dialog ref={brokerDialog} className="broker-dialog" aria-labelledby="broker-heading">
       <h3 id="broker-heading">Подключение брокера</h3>
       <p>Подключение через API пока недоступно. Когда оно появится, состав портфеля и остаток денег будут обновляться автоматически.</p>
       <button type="button" className="button" onClick={()=>brokerDialog.current?.close()}>Закрыть</button>
      </dialog>
     </div></>}
    {key==='security'&&<><div className="account-row"><div><strong>Текущий сеанс</strong><small>{user.identity} · Этот браузер</small></div><button type="button" className="button secondary" onClick={logout}>Выйти</button></div>
     {user.identity!==demoUser.identity&&<>
      <h3>Смена пароля</h3>
      <label className="auth-field">Текущий пароль<input name="current" type="password" autoComplete="current-password" required/></label>
      <div className="account-fields">
       <label className="auth-field">Новый пароль<input name="newPassword" type="password" autoComplete="new-password" placeholder="Минимум 6 символов" required minLength={6}/></label>
       <label className="auth-field">Повторите пароль<input name="confirm" type="password" autoComplete="new-password" required minLength={6}/></label>
      </div>
      <div className="account-save"><button className="button" type="submit">Изменить пароль</button><span role="status">{notice}</span></div>
     </>}</>}
    {key==='plan'&&<><div className="account-row"><div><strong>Локальная версия VIRA</strong><small>Платёжный сервис не подключён. Списаний в этой версии нет.</small></div></div></>}
    {key==='help'&&[['Как изменить цель бумаги?','В разделе «Мои цели» выберите бумагу. Откройте её карточку и нажмите на карандаш рядом с целью.'],['Где изменить лимиты?','Откройте «Лимиты риска», задайте пороги в процентах и сохраните изменения.'],['Где хранятся мои данные?','В этом браузере. Очистка данных сайта удалит локальные настройки и сохранённые цели.'],['Как сообщить об ошибке?','Скопируйте описание проблемы, адрес страницы и шаги для повторения. Отправка обращений из приложения пока недоступна.']].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    {editable&&<div className="account-save"><button className="button" type="submit">Сохранить</button><span role="status">{notice}</span></div>}
   </form>
   </section>
  </div>
 </div>
}
