import {useEffect,useRef,useState} from 'react';
import {icon} from './ui';
import {labBenchmarkCurve,type DemoLabState,type LabState} from './researchData';
import {drawLabChart,formatLabReturn,type ChartPoint} from './chartMath';
import {getSessionUser} from './Shell';

const labSteps=[
  {title:'Формализует гипотезу',description:'Превращает вашу идею в торговую стратегию: определяет условия входа, выхода и ограничения по риску.',image:'lab-step-rules.png'},
  {title:'Проверяет на истории',description:'Моделирует сделки на исторических котировках с учётом правил стратегии и комиссий.',image:'lab-step-backtest.png'},
  {title:'Показывает результат',description:'Сравнивает доходность с индексом Мосбиржи, рассчитывает просадку и выделяет риски стратегии.',image:'lab-step-report.png'},
];
const reportDate=new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'});
const reportStatus='Значения заданы заранее; исторический расчёт не выполнен.';
const historyLimit=12;
function readLabHistory(key:string):string[]{
  try{const saved=JSON.parse(sessionStorage.getItem(key)||'[]');return Array.isArray(saved)?saved.filter((item):item is string=>typeof item==='string'&&!!item.trim()).slice(0,historyLimit):[];}catch{return [];}
}

function LabChart({state}:{state:DemoLabState}){
  const canvas=useRef<HTMLCanvasElement>(null),tip=useRef<HTMLSpanElement>(null),points=useRef<ChartPoint[]>([]);
  useEffect(()=>{
    const element=canvas.current;if(!element)return;
    const repaint=()=>{points.current=drawLabChart(element,state.curve,labBenchmarkCurve,state.dates);if(tip.current)tip.current.hidden=true;};
    const observer=new ResizeObserver(repaint);observer.observe(element);repaint();return()=>observer.disconnect();
  },[state]);
  return <div className="lab-chart">
    <div className="lab-chart-head">
      <h2 title={reportStatus}>Динамика доходности</h2>
      <div className="lab-chart-legend">
        <span><i className="lab-legend-line strategy"/>Стратегия <strong>{state.ret}</strong></span>
        <span><i className="lab-legend-line benchmark"/>IMOEX <strong>+9,1%</strong></span>
      </div>
    </div>
    <div className="chart-holder lab-chart-holder">
      <canvas ref={canvas} className="lab-chart-plot" role="img" aria-label={`Динамика с ${reportDate.format(new Date(state.dates[0]))} по ${reportDate.format(new Date(state.dates[state.dates.length-1]))}: стратегия ${state.ret}, индекс Мосбиржи +9,1%. ${reportStatus}`}
        onPointerMove={event=>{
          const el=tip.current;if(!el)return;
          const rect=event.currentTarget.getBoundingClientRect(),px=event.clientX-rect.left,py=event.clientY-rect.top;
          const point=points.current.reduce<ChartPoint|null>((best,item)=>!best||Math.hypot(item.x-px,item.y-py)<Math.hypot(best.x-px,best.y-py)?item:best,null);
          if(!point||Math.hypot(point.x-px,point.y-py)>22){el.hidden=true;return;}
          el.textContent=`${point.label} · ${formatLabReturn(point.value)}`;el.hidden=false;
          el.style.left=Math.max(0,Math.min(point.x+10,rect.width-el.offsetWidth))+'px';el.style.top=Math.max(0,point.y-30)+'px';
        }} onPointerLeave={()=>{if(tip.current)tip.current.hidden=true;}}/>
      <span ref={tip} className="chart-tooltip" hidden/>
    </div>
  </div>;
}

export function LabView({labState}:{labState:LabState}){
  const [draft,setDraft]=useState(labState.hypothesis);
  const historyKey='vira_lab_history_v1:'+String(getSessionUser()?.identity||'guest').toLowerCase();
  const [history,setHistory]=useState(()=>readLabHistory(historyKey));
  const historyMenu=useRef<HTMLDetailsElement>(null),input=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{try{sessionStorage.setItem(historyKey,JSON.stringify(history));}catch{/* Storage may be disabled. */}},[historyKey,history]);
  useEffect(()=>{setDraft(labState.hypothesis);},[labState.hypothesis]);
  const demo=labState.scenario!=='custom'?labState:null;
  const rules=demo?[
    {label:'Инструменты',value:demo.universe,icon:'chart' as const},
    {label:'Условия входа',value:demo.entryRule,icon:'branches' as const},
    {label:'Выход / стоп',value:demo.exitRule,icon:'down' as const},
    {label:'Комиссия',value:demo.commission,icon:'source' as const},
  ]:[];
  return <div className="lab-page">
    <section className="lab-prompt-panel" aria-label="Торговая гипотеза">
      <div className="lab-hero-content">
        <header className="lab-page-heading">
          <h1>AI-лаборатория торговых идей</h1>
        </header>
        <form id="lab-form" className="lab-hypothesis-form" onSubmit={()=>{const hypothesis=draft.trim();if(hypothesis)setHistory(old=>[hypothesis,...old.filter(item=>item!==hypothesis)].slice(0,historyLimit));if(historyMenu.current)historyMenu.current.open=false;}}>
          <label className="lab-hypothesis-label" htmlFor="lab-hypothesis-input">Ваша торговая гипотеза</label>
          <textarea ref={input} id="lab-hypothesis-input" className="prompt-input" rows={6} value={draft} onChange={event=>setDraft(event.currentTarget.value)} placeholder="Опишите идею обычными словами: какие бумаги выбрать, когда покупать и продавать. Нажмите «Проверить», чтобы оценить доходность и риски стратегии." required/>
          <div className="lab-form-actions">
            <details className="lab-history" ref={historyMenu} onKeyDown={event=>{if(event.key==='Escape'&&historyMenu.current?.open){historyMenu.current.open=false;historyMenu.current.querySelector('summary')?.focus();}}}>
              <summary>История</summary>
              <div className="lab-history-menu">
                {history.length?history.map(hypothesis=><button type="button" key={hypothesis} title={hypothesis} onClick={()=>{setDraft(hypothesis);if(historyMenu.current)historyMenu.current.open=false;input.current?.focus();}}><span>{hypothesis}</span></button>):<p>Пока нет запросов</p>}
              </div>
            </details>
            <button type="submit" className="button">Проверить</button>
          </div>
        </form>
      </div>
      <div className="lab-hero-steps">
        <ol className="lab-step-list" aria-label="Этапы работы лаборатории">
          {labSteps.map((step,index)=><li className="lab-step" key={step.image}>
            <span className="lab-step-number" aria-hidden="true">0{index+1}</span>
            <h3>{step.title}</h3>
            <p className="lab-step-description">{step.description}</p>
            <img className="lab-step-art" src={import.meta.env.BASE_URL+step.image} alt="" decoding="async"/>
          </li>)}
        </ol>
      </div>
    </section>
    <div className="lab-grid">
      <section className="lab-panel lab-report-panel" aria-label="Динамика доходности">
        {demo?<LabChart state={demo}/>:<div className="lab-empty-panel lab-report-empty" role="status"><strong>Нет результатов проверки</strong><p>Проверка произвольных гипотез пока не подключена.</p></div>}
      </section>
      <div className="lab-details-column">
        {demo&&<section className="lab-panel lab-summary-panel" aria-labelledby="lab-summary-title">
          <div className="lab-section-heading"><h2 id="lab-summary-title" title={reportStatus}>Сводка</h2></div>
          <div className="metrics-strip" aria-label={`Показатели. ${reportStatus}`}>
            <div className="metric-tile"><span>Доходность</span><strong className="positive">{demo.ret}</strong></div>
            <div className="metric-tile"><span>Макс. просадка</span><strong className="negative">{demo.drawdown}</strong></div>
            <div className="metric-tile"><span>Коэффициент Шарпа</span><strong>{demo.sharpe}</strong></div>
            <div className="metric-tile"><span>Всего сделок</span><strong>{demo.trades}</strong></div>
          </div>
        </section>}
        <section className="lab-panel lab-rules-panel" aria-labelledby="lab-rules-title">
          <div className="lab-section-heading"><h2 id="lab-rules-title">Формализованные правила</h2></div>
          {demo?<dl className="lab-rules-list">{rules.map(rule=><div className="lab-rule-row" key={rule.label}>
            <dt><span className="lab-rule-icon" aria-hidden="true">{icon(rule.icon)}</span><span>{rule.label}</span></dt>
            <dd>{rule.value}</dd>
          </div>)}</dl>:<div className="lab-empty-panel"><strong>Правила ещё не сформированы</strong><p>Обработка произвольных гипотез пока не подключена.</p></div>}
        </section>
      </div>
    </div>
  </div>;
}
