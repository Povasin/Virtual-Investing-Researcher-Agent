import {p10Explanation} from './riskHelp';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {assets,calculate,modes,money,percent,sizes} from './model';
import {assistantScenario,initialIntent,resolveAssistantQuery,riskPercent,scenarioIds,type AssistantIntent,type AssistantScenario,type ScenarioId} from './assistantModel';
import {symbol,icon} from './ui';
import {appHref} from './navigation';
import {HeroIllustration} from './HeroIllustration';

const prompts=[
  'Снизить риск портфеля ниже 6%',
  'Заменить СеверТех на Вектор',
  'Что если СеверТех упадёт на 15%?',
];
type Entry={query:string;intent:AssistantIntent};
const base=modes.topup;
const original=calculate(base.amounts,base.cash);
function readHistory(key:string):Entry[]{try{const data=JSON.parse(sessionStorage.getItem(key)||'[]');return Array.isArray(data)?data.filter((x:Entry)=>typeof x?.query==='string'&&scenarioIds.includes(x.intent?.id)&&assets[x.intent?.stressKey]&&Number.isFinite(x.intent?.stressPct)&&typeof x.intent?.answer==='string').slice(0,20):[];}catch{return [];}}
const share=(amount:number,total:number)=>total>0?amount/total*100:0;
const tone=(delta:number)=>delta>0?'positive':delta<0?'negative':'';
function ScenarioStatus({scenario}:{scenario:AssistantScenario}){return <span className={'assistant-status '+(scenario.limits.length?'warning':'success')}><span aria-hidden="true">{scenario.limits.length?'!':'✓'}</span>{scenario.limits.length?'Лимиты превышены':'В пределах лимитов'}</span>;}
function AllocationBar({amounts,cash,total}:{amounts:Record<string,number>;cash:number;total:number}){
  const stocks=Object.entries(amounts).reduce((sum,[key,value])=>sum+(assets[key].kind==='Акция'?value:0),0);
  return <div className="assistant-allocation-bar" aria-label={`Акции ${percent(share(stocks,total))}, облигации ${percent(share(total-stocks-cash,total))}, деньги ${percent(share(cash,total))}`}>
    {[stocks,total-stocks-cash,cash].map((v,i)=><span key={i} style={{width:percent(share(v,total)).replace(',','.') .replace(/\s/g,'')}}/>)}
  </div>;
}
function BeforeAfter({scenario}:{scenario:AssistantScenario}){
  const rows=[['Стоимость',money(original.total),money(scenario.result.total)],['Месячный риск (P10)',percent(riskPercent(original)),percent(riskPercent(scenario.result))],['Возможный убыток',money(original.monthLoss),money(scenario.result.monthLoss)],['Крупнейшая бумага',percent(original.share),percent(scenario.result.share)],['Доля акций',percent(original.stockShare),percent(scenario.result.stockShare)]];
  return <section className="assistant-panel assistant-compare" aria-labelledby="assistant-compare-title">
    <div className="assistant-heading"><h2 id="assistant-compare-title">Портфель до и после</h2><ScenarioStatus scenario={scenario}/></div>
    <div className="assistant-compare-head"><span>Показатель</span><span>Сейчас</span><span>После</span></div>
    {rows.map(([label,before,after],index)=><div className="assistant-compare-row" key={label} title={label.includes("P10")?p10Explanation:undefined}><span>{label}</span><strong>{before}</strong><strong className={index===1||index===2?tone(original.monthLoss-scenario.result.monthLoss):''}>{after}</strong></div>)}
    <div className="assistant-allocations">
      <div><span>Сейчас</span><AllocationBar {...base} total={original.total}/></div>
      <div><span>После</span><AllocationBar amounts={scenario.amounts} cash={scenario.cash} total={scenario.result.total}/></div>
      <div className="assistant-allocation-legend"><span><i/>Акции</span><span><i/>Облигации</span><span><i/>Деньги</span></div>
    </div>
    <div className="assistant-scenario-results" aria-label="Результат по трём месячным сценариям">{['Оптимистичный','Базовый','Пессимистичный'].map((name,index)=><div key={name}><span>{name}</span><strong className={tone(scenario.result.changes[index])}>{money(scenario.result.changes[index],true)}</strong><small>Сейчас: {money(original.changes[index],true)}</small></div>)}</div>
  </section>;
}
function Goals({scenario}:{scenario:AssistantScenario}){
  const stockChange=scenario.result.stockShare-original.stockShare;
  const reducing=scenario.amounts.A<base.amounts.A;
  const goals=[{title:'Дивиденды',status:reducing?'Требует проверки':stockChange>0?'Требует проверки':'Без изменений',kind:reducing||stockChange>0?'warning':'success',text:reducing?'Доля СеверТеха уменьшится. Дивидендный поток нужно пересчитать.':stockChange>0?'Увеличится доля акций. Выплаты по Вектору не подтверждены расчётом.':'Состав дивидендных позиций не меняется.'},{title:'Сохранение капитала',status:scenario.limits.length?'Нарушен лимит':scenario.result.monthLoss<original.monthLoss?'Риск снижен':'В пределах лимитов',kind:scenario.limits.length?'warning':'success',text:scenario.limits.length?scenario.limits.join(' · '):`Предполагаемый месячный убыток: ${money(scenario.result.monthLoss)}. Гарантия сохранения капитала не оценивается.`}];
  return <section className="assistant-panel"><h2>Инвестиционные цели</h2><div className="assistant-goals">{goals.map(goal=><article key={goal.title} className="assistant-goal"><span className={'assistant-goal-mark '+goal.kind}>{goal.kind==='success'?'✓':'!'}</span><div><div className="assistant-goal-title"><strong>{goal.title}</strong><span>{goal.status}</span></div><p>{goal.text}</p></div></article>)}</div></section>;
}
export function AssistantView(_props:{userIdentity:string}){
  return <div className="assistant-page assistant-coming-soon">
    <HeroIllustration className="assistant-coming-soon-art" name="assistant-hero.png"/>
    <h1>Инвестиционный помощник в разработке</h1>
  </div>;
}

export function AssistantWorkspace({userIdentity}:{userIdentity:string}){
  const historyKey='vira_assistant_history_v2:'+userIdentity.toLowerCase();
  const [history,setHistory]=useState(()=>readHistory(historyKey));
  const [intent,setIntent]=useState<AssistantIntent>(()=>history[0]?.intent||initialIntent);
  const [draft,setDraft]=useState(''),[copied,setCopied]=useState(false),[copyError,setCopyError]=useState(false);
  const input=useRef<HTMLTextAreaElement>(null),historyMenu=useRef<HTMLDetailsElement>(null),conversation=useRef<HTMLDivElement>(null);
  const selected=assistantScenario(base,intent.id),stressAmount=base.amounts[intent.stressKey]||0,stressImpact=sizes(stressAmount*intent.stressPct/100);
  useEffect(()=>{try{sessionStorage.setItem(historyKey,JSON.stringify(history));}catch{/* storage may be disabled */}},[historyKey,history]);
  useEffect(()=>{const el=conversation.current;if(el)el.scrollTop=el.scrollHeight;},[history]);
  const ask=(query:string)=>{const text=query.trim();if(!text)return;const next=resolveAssistantQuery(text,intent,base);setIntent(next);setHistory(old=>[{query:text,intent:next},...old].slice(0,20));setDraft('');setCopied(false);setCopyError(false);if(historyMenu.current)historyMenu.current.open=false;};
  const submit=(event:FormEvent)=>{event.preventDefault();event.stopPropagation();ask(draft);};
  const select=(id:ScenarioId)=>{setIntent(old=>({...old,id}));setCopied(false);setCopyError(false);};
  const tradeText=selected.trades.map(t=>`${t.side}: ${assets[t.key].ticker}, ${t.units} шт., ${money(t.amount)}, комиссия ${money(t.fee)}`).join('\n');
  const copy=async()=>{try{await navigator.clipboard.writeText(tradeText);setCopied(true);setCopyError(false);}catch{setCopyError(true);}};
  return <div className="assistant-page">
    <section className="assistant-hero">
      <div className="assistant-hero-content"><p className="assistant-kicker">Санитар портфеля</p><h1>Инвестиционный помощник</h1><p className="assistant-intro">Опишите, что хотите изменить в портфеле. Сравните последствия до совершения сделки.</p>
        <form id="assistant-form" onSubmit={submit} className="assistant-query-form">
          <label className="sr-only" htmlFor="assistant-query-input">Ваш вопрос</label>
          <textarea ref={input} id="assistant-query-input" className="prompt-input" rows={2} placeholder="Например, что будет, если сократить СеверТех вдвое?" value={draft} onChange={e=>setDraft(e.currentTarget.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask(draft);}}} required/>
          <div className="assistant-query-actions"><details className="lab-history assistant-history" ref={historyMenu}><summary>История</summary><div className="lab-history-menu">{history.length?history.map((entry,i)=><button type="button" key={i} onClick={()=>{setDraft(entry.query);setIntent(entry.intent);setHistory(old=>[entry,...old.filter((_,index)=>index!==i)]);setCopied(false);setCopyError(false);if(historyMenu.current)historyMenu.current.open=false;input.current?.focus();}}>{entry.query}</button>):<p>Пока нет запросов</p>}{history.length>0&&<button type="button" onClick={()=>{setHistory([]);setIntent(initialIntent);if(historyMenu.current)historyMenu.current.open=false;}}>Очистить историю</button>}</div></details><button type="submit" className="button">Отправить {icon('arrow')}</button></div>
        </form>
        <div className="assistant-prompts">{prompts.map(prompt=><button type="button" key={prompt} onClick={()=>ask(prompt)}>{prompt}{icon('arrow')}</button>)}</div>
      </div>
      <HeroIllustration className="assistant-hero-art" name="assistant-hero.png"/>
    </section>
    <div className="assistant-dialogue" aria-labelledby="assistant-dialogue-title"><div className="assistant-heading"><h2 id="assistant-dialogue-title">Разбор запроса</h2><span className="assistant-model-note">Расчёт по заданным ценам и сценарным доходностям</span></div><div className="assistant-conversation" ref={conversation} aria-live="polite">{history.length?[...history].reverse().map((entry,i)=><div className="assistant-turn" key={i}><div className="assistant-user-message">{entry.query}</div><div className="assistant-reply"><span className="assistant-reply-mark" aria-hidden="true">V</span><p>{entry.intent.answer}</p></div></div>):<div className="assistant-reply"><span className="assistant-reply-mark" aria-hidden="true">V</span><p>{intent.answer}</p></div>}</div></div>
    <div className="assistant-work-grid">
      <section className="assistant-panel"><div className="assistant-heading"><h2>Сравнение вариантов</h2><span className="assistant-count">{scenarioIds.length}</span></div><div className="assistant-options">{scenarioIds.map(id=>{const s=assistantScenario(base,id);return <button key={id} type="button" className="assistant-option" data-assistant-variant={id} aria-pressed={id===intent.id} onClick={()=>select(id)}><div className="assistant-option-title"><strong>{s.title}</strong><ScenarioStatus scenario={s}/></div><p>{s.reason}</p><div className="assistant-option-values"><span title={p10Explanation}>Риск P10 <strong>{percent(riskPercent(s.result))}</strong></span><span>Макс. доля <strong>{percent(s.result.share)}</strong></span><span>Комиссия <strong>{money(s.fees)}</strong></span></div></button>;})}</div></section>
      <BeforeAfter scenario={selected}/>
      <Goals scenario={selected}/>
      <section className="assistant-panel assistant-stress"><div className="assistant-heading"><h2>Стресс-тест цены</h2><strong data-stress-label>{percent(intent.stressPct,true)}</strong></div><label className="assistant-stress-select">Ценная бумага<select value={intent.stressKey} onChange={e=>{const stressKey=e.currentTarget.value;setIntent(old=>({...old,stressKey}));}}>{Object.entries(assets).map(([key,item])=><option key={key} value={key}>{item.name}</option>)}</select></label><p className="assistant-small-note">Остальные цены без изменений.</p><input id="assistant-stress-slider" className="stress-slider" type="range" min="-100" max="100" step="1" aria-label="Изменение цены, %" value={intent.stressPct} onChange={e=>{const stressPct=Number(e.currentTarget.value);setIntent(old=>({...old,stressPct}));}}/><div className="assistant-slider-labels"><span>−100%</span><span>0%</span><span>+100%</span></div><div className="assistant-stress-results"><div><span>Изменение позиции</span><strong className={tone(stressImpact)} data-stress-impact>{money(stressImpact,true)}</strong></div><div><span>Стоимость портфеля</span><strong data-stress-total>{money(original.total+stressImpact)}</strong></div></div></section>
      <section className="assistant-panel assistant-trades"><div className="assistant-heading"><h2>Черновик операций</h2><ScenarioStatus scenario={selected}/></div>{selected.trades.length?<><div className="assistant-trade-list">{selected.trades.map((t,i)=><div key={i} className="assistant-trade-row">{symbol(assets[t.key])}<div><strong>{assets[t.key].name}</strong><small>{t.side} · {t.units} шт.</small></div><strong>{money(t.amount)}</strong></div>)}</div><dl className="assistant-trade-totals"><div><dt>Комиссия (0,05% за операцию)</dt><dd>{money(selected.fees)}</dd></div><div><dt>Остаток денег</dt><dd>{money(selected.cash)}</dd></div></dl><button type="button" id="copy-draft-btn" className="button" onClick={copy}>{copied?'Параметры скопированы':'Скопировать параметры'} {icon('source')}</button>{copyError&&<p role="status">Не удалось скопировать. Вы можете выделить параметры вручную.</p>}</>:<p className="assistant-small-note">В этом варианте сделки не предусмотрены.</p>}<p className="assistant-small-note">Расчёт по заданным ценам. Лотность брокера не проверена; заявки не выставляются.</p></section>
      <section className="assistant-panel assistant-position-delta"><h2>Изменение позиций</h2><div className="assistant-compare-head"><span>Бумага</span><span>Сейчас</span><span>После</span></div>{Object.keys(assets).map(key=><a className="assistant-compare-row" href={appHref({page:'asset',key})} key={key}><span className="assistant-asset-label">{symbol(assets[key])}{assets[key].name}</span><strong>{money(base.amounts[key]||0)}</strong><strong>{money(selected.amounts[key]||0)}</strong></a>)}<p className="assistant-small-note">Выберите бумагу, чтобы посмотреть её показатели и источники.</p></section>
    </div>
  </div>;
}
