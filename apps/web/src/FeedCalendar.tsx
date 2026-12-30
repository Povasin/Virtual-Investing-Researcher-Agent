import {useEffect,useRef,useState} from 'react';
import {feedDefaultDateRange,feedEventDate,type FeedDateRange} from './researchData';
import {icon} from './ui';

const monthFormat=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'});
const dayFormat=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const shortFormat=new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'});
const fromISO=(value:string)=>new Date(value+'T12:00:00Z');
const iso=(date:Date)=>date.toISOString().slice(0,10);
const firstOfMonth=(value:string)=>value.slice(0,7)+'-01';
const shortDate=(value:string)=>shortFormat.format(fromISO(value)).replace(/\s*г\.$/,'');

export function FeedCalendar({range,onChange}:{range:FeedDateRange;onChange:(range:FeedDateRange)=>void}){
  const today=feedEventDate();
  const displayed=range.start&&range.end?range:feedDefaultDateRange();
  const [open,setOpen]=useState(false),[month,setMonth]=useState(()=>firstOfMonth(displayed.end));
  const [draft,setDraft]=useState(''),[hover,setHover]=useState('');
  const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
  const pending=Boolean(draft);
  const close=()=>{setOpen(false);setDraft('');setHover('');};
  useEffect(()=>{
    if(!open)return;
    const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))close();};
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){close();trigger.current?.focus();}};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
  },[open]);
  const toggle=()=>{if(open)close();else{setMonth(firstOfMonth(displayed.end));setDraft('');setHover('');setOpen(true);}};
  const changeMonth=(offset:number)=>{const date=fromISO(month);date.setUTCMonth(date.getUTCMonth()+offset);setMonth(iso(date));setHover('');};
  const first=fromISO(month),offset=(first.getUTCDay()+6)%7;
  const daysInMonth=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  const days=Array.from({length:Math.ceil((offset+daysInMonth)/7)*7},(_,i)=>{
    const date=fromISO(month);date.setUTCDate(i-offset+1);return {value:iso(date),day:date.getUTCDate(),outside:date.getUTCMonth()!==first.getUTCMonth()};
  });
  const start=pending?[draft,hover||draft].sort()[0]:displayed.start;
  const end=pending?[draft,hover||draft].sort()[1]:displayed.end;
  const select=(value:string)=>{
    if(!draft){setDraft(value);setHover('');return;}
    const [start,end]=[draft,value].sort();onChange({start,end});close();trigger.current?.focus();
  };
  return <div className="feed-date-filter" role="group" aria-label="Дата событий" ref={root}>
    <button className="feed-calendar-trigger" type="button" ref={trigger} aria-label={`Период событий: ${shortDate(displayed.start)} — ${shortDate(displayed.end)}`} aria-haspopup="dialog" aria-expanded={open} aria-controls={open?'feed-calendar':undefined} onClick={toggle}><span>{shortDate(displayed.start)}</span><span className="feed-date-separator" aria-hidden="true">–</span><span>{shortDate(displayed.end)}</span></button>
    {open&&<div className="feed-calendar" id="feed-calendar" role="dialog" aria-label="Выбор периода событий">
      <div className="feed-calendar-head"><strong>{monthFormat.format(first).replace(/\s*г\.$/,'')}</strong><div className="feed-calendar-nav"><button type="button" className="calendar-prev" aria-label="Предыдущий месяц" onClick={()=>changeMonth(-1)}>{icon('arrow')}</button><button type="button" aria-label="Следующий месяц" disabled={month>=firstOfMonth(today)} onClick={()=>changeMonth(1)}>{icon('arrow')}</button></div></div>
      <div className="feed-calendar-weekdays" aria-hidden="true">{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(day=><span key={day}>{day}</span>)}</div>
      <div className="feed-calendar-days" onMouseLeave={()=>setHover('')}>{days.map(({value,day,outside})=>{
        const selected=value===start||value===end,inRange=Boolean(start&&end&&value>=start&&value<=end);
        return <button type="button" key={value} data-date={value} disabled={value>today} aria-label={dayFormat.format(fromISO(value))} aria-pressed={pending?value===draft:inRange} aria-current={value===today?'date':undefined} className={`${outside?'outside-month ':''}${inRange?'in-range ':''}${selected?'range-endpoint ':''}${value===start?'range-start ':''}${value===end?'range-end ':''}`} onMouseEnter={()=>pending&&value<=today&&setHover(value)} onClick={()=>select(value)}>{day}</button>;
      })}</div>
      <div className="feed-calendar-footer"><span aria-live="polite">{pending?'Выберите дату окончания':'Выберите дату начала'}</span><button type="button" onClick={()=>{onChange({start:'',end:''});close();trigger.current?.focus();}}>Сбросить</button></div>
    </div>}
  </div>;
}
