import {p10Explanation} from './riskHelp';
import {portfolioNews} from './portfolioNews';
import {newsIds} from './model';
import {HeroIllustration} from './HeroIllustration';
import React from 'react';
import { assets, modes, horizons, month, series, money, percent, sizes, calculate as calc, scenarioRate as rate, scenarioChange as change, portfolioHistorySeries, choices as options, scenarioContributions as contributions, stockLimit, type Asset, type Horizon, type PortfolioMode, type Calculation, type Option, type ViewState, type Route } from './model';
import { css, keyed, icon, pill, link, symbol } from './ui';
import {appHref} from './navigation';
import { ChartFrame, type ChartKind } from './Chart';
interface ReasonNode { id:string; x:number; y:number; type:string; label:string; body:React.ReactNode; parents:string[]; color:string }
interface LossSegment {key:string;loss:number;color:string}
const historyPeriodLabels:Record<number,string>={1:'День',7:'Неделя',21:'Месяц',63:'3 месяца',126:'6 месяцев'};
function HistoryPeriod({horizon}:{horizon:Horizon}) {
  const [open,setOpen]=React.useState(false);
  const root=React.useRef<HTMLDivElement>(null),trigger=React.useRef<HTMLButtonElement>(null);
  React.useEffect(()=>{
    if(!open)return;
    const close=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false);};
    document.addEventListener('pointerdown',close);
    return ()=>document.removeEventListener('pointerdown',close);
  },[open]);
  return <div id="horizon-chart" ref={root} className="history-period-menu" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}} onKeyDown={event=>{if(event.key==='Escape'){setOpen(false);trigger.current?.focus();}}}>
    <button ref={trigger} type="button" className="history-period-trigger" aria-label={'Период стоимости портфеля: '+historyPeriodLabels[horizon.days]} aria-expanded={open} aria-controls="history-period-options" onClick={()=>setOpen(value=>!value)}>{historyPeriodLabels[horizon.days]}<span className="history-period-chevron" aria-hidden="true"/></button>
    {open&&<div id="history-period-options" className="history-period-options" role="group" aria-label="Выбрать период">{Object.values(horizons).map(period=><button key={period.days} type="button" data-horizon={period.days} aria-pressed={period.days===horizon.days} onClick={()=>{setOpen(false);trigger.current?.focus();}}>{historyPeriodLabels[period.days]}{period.days===horizon.days&&<span aria-hidden="true">✓</span>}</button>)}</div>}
  </div>;
}
function PortfolioScenarioMenu({items,compareHref,riskHref}:{items:{title:string;href:string}[];compareHref:string;riskHref:string}) {
 const [open,setOpen]=React.useState(false);
 const root=React.useRef<HTMLSpanElement>(null),trigger=React.useRef<HTMLButtonElement>(null);
 React.useEffect(()=>{if(!open)return;const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[open]);
 return <span className="scenario-menu" ref={root} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}} onKeyDown={event=>{if(event.key==='Escape'){setOpen(false);trigger.current?.focus();}}}>
  <button type="button" className="scenario-trigger" ref={trigger} aria-label="Выбор сценария портфеля" title="Сценарии портфеля" aria-expanded={open} aria-controls={open?'portfolio-scenario-options':undefined} onClick={()=>setOpen(value=>!value)}>{icon('branches')}</button>
  {open&&<span className="scenario-options" id="portfolio-scenario-options" role="group" aria-label="Сценарии портфеля"><strong>Сценарии портфеля</strong>{items.map(item=><a key={item.href} href={item.href} onClick={()=>setOpen(false)}>{item.title}{icon('arrow')}</a>)}<a className="scenario-compare" href={compareHref} onClick={()=>setOpen(false)}>Сравнить варианты {icon('arrow')}</a><a href={riskHref} onClick={()=>setOpen(false)}>Сценарии снижения риска {icon('arrow')}</a></span>}
 </span>;
}
export function PortfolioView({view,route,decision,activeReason,userName}:{view:ViewState; route:Route; decision?:string; activeReason:string; userName:string}) {
const {mode,horizon,tab,newsFilter}=view;
const [dashboardNewsFilter,setDashboardNewsFilter]=React.useState<'all'|'risk'|'data'>('all');
const calculate=(amounts:Record<string,number>,cash:number)=>calc(amounts,cash,horizon);
const scenarioRate=(item:Asset,index:number,period=horizon)=>rate(item,index,period);
const scenarioChange=(amount:number,item:Asset,index:number,period=horizon)=>change(amount,item,index,period);
const choices=(reduceRisk=false)=>options(mode,horizon,reduceRisk);
const scenarioContributions=(amounts:Record<string,number>,index:number)=>contributions(amounts,index,horizon);
const pageHref=(page:'portfolio'|'compare'|'asset'|'asset-risk'|'report',extra:Partial<Route>={})=>appHref({page,mode,days:String(horizon.days),...extra});
const riskComparison=(period:Horizon)=>pageHref('compare',{days:String(period.days),reduceRisk:true});
const reportDecisionText=(value?:string)=>value==='confirm'?'Вариант выбран в этом сеансе. Заявка на покупку не создаётся.':value==='reject'?'Вариант отклонён в этом сеансе. Можно вернуться к сравнению или изменить выбор.':'';
const chartFrame=(title:string,subtitle:string,values:number[],kind:ChartKind,price=0,riskRate?:number)=><ChartFrame title={title} subtitle={subtitle} values={values} kind={kind} price={price} horizon={horizon} riskRate={riskRate} picker={kind==='history'&&route.page==='portfolio'?<HistoryPeriod horizon={horizon}/>:horizonPicker('horizon-chart')} />;
function instrumentStatus(key:string) {
  if(key==="A") return pill("warn","Внимание");
  if(key==="O2") return pill("neutral","Часть данных недоступна");
  return pill("good","Приемлемый риск");
}

function metricExplanation(label:string) {
  const guides: Record<string,string>={
    "Выручка":"Показывает масштаб продаж. Сравнивайте темп роста с прошлыми периодами и ожиданиями рынка.",
    "Чистый долг / EBITDA":"Ориентир долговой нагрузки относительно операционного результата. Сопоставляйте с динамикой компании и отраслью.",
    "Свободный денежный поток":"Деньги после операционных расходов и инвестиций. Устойчивое снижение может ограничить развитие и выплаты.",
    "Номинал":"Сумма, которую эмитент должен погасить в дату погашения при выполнении обязательств.",
    "Тип купона":"Определяет, как рассчитываются процентные выплаты. Сверяйте условия и даты выплат с документами выпуска.",
    "Валюта":"Валюта обязательств и выплат. Она может создавать валютный риск для инвестора."
  };
  return guides[label]||"Показатель из учебной карточки; интерпретируйте его вместе с остальными данными и условиями инструмента.";
}

function issuerTakeaway(item:Asset,key:string) {
  if(key==="A") return "Выручка растёт, но свободный денежный поток снижается. Проверьте, сохраняется ли эта динамика, и оцените долговую нагрузку: одного роста продаж недостаточно для вывода о привлекательности акции.";
  if(key==="B") return "В учебном наборе выручка и денежный поток растут. Сравните эту динамику с оценкой акции, отраслевыми рисками и долей бумаги в портфеле.";
  if(key==="O1") return "Для решения важны не только номинал и тип купона, но и доходность к погашению, срок, цена покупки и кредитный риск. Эти параметры в учебном макете не показаны.";
  return "Проверьте условия выплат, доходность к погашению, срок и кредитный риск эмитента. Если части рыночных данных нет, вывод по выпуску будет неполным.";
}

function horizonPicker(id:string) {
  return <div className="segmented horizon-picker" id={id} role="group" aria-label="Горизонт прогноза">{"\n    "}{keyed(Object.values(horizons).map(period=><button type="button" data-horizon={period.days} title={period.term} aria-pressed={period===horizon}>{period.label}</button>))}{"\n  "}</div>;
}

function riskMeter(label:string,value:number,limit:number) {
  return <div className="risk-meter"><div><span>{label}</span><strong>{percent(value)}{" "}<small>{"из "}{percent(limit)}</small></strong></div>{"\n    "}<progress value={Math.min(value,limit)} max={limit} aria-label={label} aria-valuetext={String(percent(value)) + " при лимите " + String(percent(limit))}></progress></div>;
}

function positionRiskCell(item:Asset,amount:number) {
  const rate=scenarioRate(item,2,month);
  const loss=scenarioChange(amount,item,2,month);
  return <span className="position-size" title={p10Explanation}>{"\n    "}<span className="position-size-label">{"Риск P10 (1 мес.): "}</span>{"\n    "}<strong className="negative">{money(loss,true)}</strong>{"\n    "}<small>{percent(rate,true)}</small>{"\n  "}</span>;
}

function portfolioSummary(state:PortfolioMode,result:Calculation) {
  const {total,monthLoss}=result;
  const riskPct = -monthLoss/total*100;
  const positions=Object.entries(state.amounts).filter(([,amount])=>amount>0);
  const stockValue=positions.filter(([key])=>assets[key].kind==="Акция").reduce((sum,[,amount])=>sum+amount,0);
  const groups=[
    {name:"Акции",value:stockValue,color:"#ffdd2d"},
    {name:"Облигации",value:total-state.cash-stockValue,color:"#62a4d9"},
    {name:"Деньги",value:state.cash,color:"#b7bfcd"}
  ];
  let offset=0;
  const arcs=keyed(groups.map(group=>{
    const share=group.value/total*100;
    const arc=<circle cx="70" cy="70" r="56" pathLength="100" fill="none" stroke={group.color} strokeWidth="13" strokeDasharray={String(share) + " " + String(100-share)} strokeDashoffset={-offset} />;
    offset+=share;
    return share>0?arc:"";
  }));
  return <section className="card dashboard-allocation summary-allocation" aria-label="Состав портфеля">

    <dl className="allocation-values"><div><dt>Текущая стоимость</dt><dd className="allocation-total">{money(total)}</dd></div><div title={p10Explanation}><dt>Месячный риск (P10)</dt><dd className="allocation-change negative"><strong>{money(-monthLoss,true)}</strong> <span>({percent(riskPct,true)})</span></dd></div></dl>
    <div className="allocation-body"><div className="allocation-ring"><svg viewBox="0 0 140 140" aria-hidden="true" focusable="false"><g transform="rotate(-90 70 70)">{arcs}</g></svg><div className="allocation-center"><strong>{positions.length}</strong><span>бумаги</span></div></div><dl className="allocation-legend">{keyed(groups.map(group=><div><dt><i style={{background:group.color}} aria-hidden="true"/>{group.name}<strong>{percent(group.value/total*100)}</strong></dt><dd>{money(group.value)}</dd></div>))}</dl></div>
  </section>;
}

function portfolioAlerts(state:PortfolioMode) {
  const alerts=newsIds.filter(id=>{
    const news=portfolioNews[id];
    return state.amounts[news.assetKey]>0 && (dashboardNewsFilter==='all'||(dashboardNewsFilter==='risk'&&id==='debt')||(dashboardNewsFilter==='data'&&id==='liquidity'));
  }).map(id=>{
    const news=portfolioNews[id],item=assets[news.assetKey];
    return <article key={id} className="portfolio-alert"><div className="alert-title"><span className={'alert-symbol'+(news.tone==='good'?' positive-news':news.tone==='neutral'?' neutral':'')} aria-hidden="true"><span className="news-company-mark">{item.initials}</span>{id==='debt'?<i>!</i>:id==='vector-report'?<i>✓</i>:id==='liquidity'?<i>?</i>:null}</span><h3>{news.title}</h3></div><p>{news.summary}</p><time className="dashboard-news-date" dateTime={news.date}>{news.date==='2026-11-01'?'1 нояб.':'10 нояб.'}</time><a className="dashboard-news-check" href={appHref({page:'news',newsId:id,mode,days:String(horizon.days)})}>Подробнее</a></article>;
  });
  return <section className="card alert-widget" aria-labelledby="alerts-title"><div className="alert-widget-head"><div><h2 id="alerts-title">Новости</h2></div><span className="alert-count" aria-label={"Новостей: "+alerts.length}>{alerts.length}</span></div><div className="dashboard-news-categories" role="group" aria-label="Категории новостей">{([['all','Все новости'],['risk','Требует внимания'],['data','Нет данных']] as const).map(([id,label])=><button type="button" key={id} aria-pressed={dashboardNewsFilter===id} onClick={()=>setDashboardNewsFilter(id)}>{label}</button>)}</div><div className="alert-list" tabIndex={0} role="region" aria-label="Список предупреждений">{alerts.length ? keyed(alerts) : <p>{"В этой категории нет новостей."}</p>}</div><a className="dashboard-news-link" href={appHref({page:'feed'})}>Все события {icon('arrow')}</a></section>;
}

function limitChart(value:number,limit:number,max:number,color:string,label:string,segments:LossSegment[]=[]) {
  const limitLabel=percent(limit);
  const fill=keyed(segments.map(({key,loss,color})=>{
    const description=`${assets[key].name} · вклад в убыток за выбранный период ${money(loss)}`;
    return <a href={pageHref('asset',{key})} title={description} aria-label={description} style={css("flex:" + String(loss) + " 1 0;background:" + String(color))}></a>;
  }));
  return <div className="limit-chart" role={segments.length?"group":"img"} aria-label={String(label) + ": " + String(percent(value)) + ", лимит " + String(limitLabel)}><div className="limit-track" style={css("--threshold:" + String(limit/max*100) + "%")}><span className="limit-fill" style={css("width:" + String(Math.min(100,Math.max(0,value/max*100))) + "%;background:" + String(color))}>{fill}</span><i></i></div><div className="limit-axis"><span>{"0%"}</span><strong style={css("left:" + String(limit/max*100) + "%")}>{"Лимит "}{limitLabel}</strong><span>{percent(max)}</span></div></div>;
}

function riskMetrics(result:Calculation,positions:[string,number][],afterAction=false,compact=false) {
  const lossLimit=sizes(result.total*.1*horizon.days/month.days);
  const lossLimitPercent=lossLimit/result.total*100;
  const headroom=sizes(lossLimit-result.loss);
  const lossPercent=result.loss/result.total*100;
  const lossScaleMax=Math.max(sizes(15*horizon.days/month.days),lossPercent);
  const [largestKey,largestAmount]=positions[0];
  const share=largestAmount/result.total*100;
  const {stockAmount,stockShare}=result;
  const colors=["#c28b18","#62a4d9","#8292ae","#bcc7d7"];
  const losses=positions.map(([key,amount])=>({key,loss:Math.max(0,-scenarioChange(amount,assets[key],2))})).filter(item=>item.loss>0).sort((a,b)=>b.loss-a.loss).map((item,i)=>({...item,color:colors[i%colors.length]}));

  return <div className="risk-panel-grid">{"\n    "}<div className="risk-panel-metric"><h3>{"Возможный убыток "}<span className="risk-scenario-label">{"Пессимистичный сценарий"}</span></h3><div className="risk-panel-value">{money(result.loss)}{" "}<small>{percent(lossPercent)}</small></div>{"\n      "}{limitChart(lossPercent,lossLimitPercent,lossScaleMax,"transparent","Убыток за "+horizon.term,losses)}<div className="risk-room">{headroom>0?<>{"До лимита "}<strong>{money(headroom)}</strong></>:headroom===0?"Лимит достигнут":<>{"Лимит превышен на "}<strong>{money(-headroom)}</strong></>}</div>{"\n    "}</div>{"\n    "}<div className="risk-panel-metric"><h3>{compact?"Крупнейшая бумага":afterAction?"Доля крупнейшей бумаги":"Текущая доля крупнейшей бумаги"}{" "}<span className="risk-scenario-label">{afterAction?"После действия":"На текущий момент"}</span></h3><div className="risk-panel-value">{percent(share)}{" "}<small>{assets[largestKey].name}</small></div>{limitChart(share,45,Math.max(60,share),result.concentrationLimit?"var(--red)":"#62a4d9","Крупнейшая доля")}<div className="risk-room">{share<45?<>{"До лимита "}<strong>{sizes(45-share).toLocaleString("ru-RU")}{" п. п."}</strong></>:"Лимит концентрации достигнут"}</div></div>{"\n    "}<div className="risk-panel-metric"><h3>{compact?"Доля акций ":"Доля акций в портфеле "}<span className="risk-scenario-label">{"Учебный лимит"}</span>{compact&&<PortfolioScenarioMenu items={choices().sorted.map(item=>({title:item.title,href:pageHref('report',{optionId:item.id})}))} compareHref={pageHref('compare')} riskHref={riskComparison(horizon)}/>}</h3>{"\n      "}<div className="risk-panel-value">{percent(stockShare)}{" "}<small>{money(stockAmount)}</small></div>{"\n      "}{limitChart(stockShare,stockLimit,100,stockShare>=stockLimit?"var(--red)":"#567cb1","Доля акций")}{"\n      "}<div className="risk-room">{stockShare<stockLimit?<>{"До лимита "}<strong>{sizes(stockLimit-stockShare).toLocaleString("ru-RU")}{" п. п."}</strong></>:stockShare===stockLimit?"Лимит достигнут":<>{"Лимит превышен на "}<strong>{sizes(stockShare-stockLimit).toLocaleString("ru-RU")}{" п. п."}</strong></>}</div></div>{"\n  "}</div>;
}

function portfolioRisk(result:Calculation,positions:[string,number][]) {
  return <section className="card portfolio-risk-panel compact-risk-panel" aria-label="Контроль риска">{riskMetrics(result,positions,false,true)}</section>;
}

function overview() {
  const state=modes[mode];
  const result=calculate(state.amounts,state.cash);
  const positions=Object.entries(state.amounts).sort((a,b)=>b[1]-a[1]);
  const historySeries=portfolioHistorySeries(state.amounts,state.cash);
  const previousValue=historySeries.at(-2)??result.total;
  const dailyChange=sizes((historySeries.at(-1)??result.total)-previousValue);
  const dailyPercent=previousValue?dailyChange/previousValue*100:0;

  return <div className="portfolio-dashboard"><div className="portfolio-columns dashboard-overview">
    <div className="dashboard-left">
      <section className="dashboard-greeting" aria-labelledby="dashboard-title"><div className="dashboard-greeting-copy"><p className="dashboard-kicker">Санитар портфеля</p><h1 id="dashboard-title">Привет, {userName}!</h1><div className="dashboard-daily-summary"><p>{dailyChange===0?'За день стоимость портфеля не изменилась.':<>За день портфель {dailyChange>0?'вырос':'снизился'} на <strong className={dailyChange>0?'positive':'negative'}>{money(Math.abs(dailyChange))} ({percent(dailyPercent,true)})</strong>.</>}</p></div></div><HeroIllustration className="dashboard-greeting-art" name="dashboard-greeting.png"/></section>
      {portfolioRisk(result,positions)}
      {portfolioAlerts(state)}

    </div>
    <div className="dashboard-right">{portfolioSummary(state,result)}{chartFrame("Стоимость портфеля","",historySeries.slice(-(Math.min(horizon.days,historySeries.length-1)+1)),"history",result.total)}</div>
  </div><section className="card table-card" aria-labelledby="positions-title">{"\n      "}<h2 id="positions-title">{"Позиции портфеля"}</h2>{"\n      "}<div className="asset-head" aria-hidden="true"><span className="asset-name">{"Бумага"}</span><span>{"В портфеле"}</span><span title={p10Explanation}>{"Риск P10 (1 мес.)"}</span><span className="position-status-heading">{"Статус"}</span></div>{"\n      "}{keyed(positions.map(([key,value])=>{
        const item=assets[key];
        return <a className="asset-row" href={pageHref('asset',{key})}>{"\n          "}<span className="asset-name"><span className="position-icon">{symbol(item)}</span><span><strong>{item.name}</strong><small>{item.kind}{" · "}{item.ticker}</small><span className="goal-pill-wrap"><span className="goal-tag">{"Цель: "}{item.kind==="Облигация"?"Сохранение капитала":"Дивиденды"}</span></span></span></span>{"\n          "}<span className="position-size"><span className="position-size-label">{"Сейчас в портфеле: "}</span>{money(value)}{" "}<small>{percent(value/result.total*100)}</small></span>{"\n          "}{positionRiskCell(item,value)}{"\n          "}<span className="risk-cell">{instrumentStatus(key)}</span>{"\n        "}</a>;
      }))}</section></div>;
}

function orderBook(item:Asset,key:string) {
  if(key==="O2") return <section className="card"><h2>Стакан заявок</h2><p className="sub">Учебный снимок стакана недоступен. Сценарии и данные выпуска остаются доступны.</p></section>;
  const rows:[string,number,number][]=[["Продажа",1.5,160],["Продажа",.5,220],["Покупка",-.5,180],["Покупка",-1.5,135]];
  return <section className="card"><h2>Стакан заявок</h2><p className="sub">Учебный снимок</p><table className="book"><thead><tr><th scope="col">Сторона</th><th scope="col">Цена</th><th scope="col">Количество</th></tr></thead><tbody>{rows.map(([label,delta,count])=><tr key={delta}><td className={delta>0?"negative":"positive"}>{label}</td><td>{money(item.price+delta)}</td><td>{count}</td></tr>)}</tbody></table></section>;
}

function scenarioAssumptions(key:string) {
  const item=assets[key];
  const riskRate=scenarioRate(item,2,month);
  return <div className="assumptions"><a className="button risk-factors-button" title={p10Explanation} href={pageHref('asset-risk',{key})}>Факторы месячного риска (P10: {percent(riskRate,true)}) {icon('arrow')}</a></div>;
}

function newsPanel(item:Asset) {
  const filters=[["all","Все"],["direct","Прямые"],["indirect","Косвенные"]];
  const hasBothTypes=new Set(item.events.map(event=>event[1])).size>1;
  const articles=item.events.map((event,index)=>({event,index})).filter(({event})=>
    newsFilter==="all"||(newsFilter==="direct"?event[1]==="Прямая связь":event[1]==="Косвенная связь"));
  return <section className="card" aria-labelledby="asset-news-title"><h2 id="asset-news-title">{"Новости"}</h2>{"\n    "}{hasBothTypes?<div className="segmented news-filters" aria-label="Связь новости с бумагой">{"\n      "}{keyed(filters.map(([id,label])=><button type="button" data-news-filter={id} aria-pressed={id===newsFilter}>{label}</button>))}{"\n    "}</div>:""}{"\n    "}<div className="news-feed" role="region" aria-label="Лента новостей" tabIndex={0}>{"\n      "}{keyed(articles.map(({event:[title,type,impact],index})=><article className="news"><small>{index===0?"10 ноября":"7 ноября"}{" · "}{type}</small>{"\n        "}<h3>{title}</h3><p>{impact}</p><button className="text-button" type="button" data-source={index}>{"Учебный источник"}</button></article>))}{"\n    "}</div>{"\n  "}</section>;
}

function assetPage(key:string) {
  const item=assets[key];
  const heading=tab==="book"?orderBook(item,key):
    chartFrame("История цены","",item.history.slice(-(horizon.days+1)),"history",0,tab==='scenarios'?scenarioRate(item,2,month):undefined);
  return <><div className="page-head asset-heading"><div className="asset-hero">{symbol(item)}<div><h1>{item.name}</h1><p className="sub">{item.kind}{" · "}{item.ticker}</p></div></div>{"\n      "}<div className="asset-quote"><span className="metric-name">{"Текущая цена"}</span><div className="quote">{money(item.price)}</div></div>{"\n    "}</div>{"\n    "}<div className="columns asset-columns">{"\n      "}<section className="card asset-data" aria-label="Данные бумаги">{"\n        "}<div className="segmented asset-filters" aria-label="Вид данных">{"\n          "}{keyed([["history","Цена","chart"],["scenarios","Риск P10 и факторы","branches"],["book","Стакан","book"]].map(([id,label,glyph])=>
            <button type="button" data-tab={id} title={id==="scenarios"?p10Explanation:undefined} aria-pressed={id===tab}>{icon(glyph as Parameters<typeof icon>[0])}{label}</button>))}{"\n        "}</div>{heading}{"\n        "}{tab==="scenarios"?scenarioAssumptions(key):""}{"\n      "}</section>{"\n      "}<aside className="stack" aria-label="Вывод и новости">{"\n        "}<section className="card feature" aria-labelledby="asset-verdict-title">{"\n          "}<header className="feature-top">{"\n            "}<h2 id="asset-verdict-title">{"Вывод VIRA"}</h2>{"\n            "}{instrumentStatus(key)}{"\n          "}</header>{"\n          "}{key==="A"?<h3 className="verdict">{mode==="review"?"Рассмотреть продажу":"Рассмотреть докупку"}</h3>:""}{"\n          "}<ul className="arguments" aria-label="Аргументы">{"\n            "}<li><span className="argument-icon">{icon("plus")}</span><p>{item.notes[0]}</p></li>{"\n            "}<li><span className="argument-icon warning">{icon("warning")}</span><p>{item.notes[1]}</p></li>{"\n          "}</ul>{"\n          "}{key!=="A" || mode==="review"?<p className="feature-next-step">{key==="A"?"Сравните удержание, продажу и замену.":"Откройте сравнение вариантов для портфеля."}</p>:""}{"\n          "}{link(pageHref('compare'),"Сравнить варианты")}{"\n        "}</section>{"\n        "}{newsPanel(item)}{"\n      "}</aside>{"\n      "}<section className="card issuer-metrics"><div className="issuer-heading"><div><h2>{item.kind==="Акция"?"Финансовые показатели компании":"Параметры выпуска"}</h2><p className="sub">{"Что показывают данные и на что инвестору обратить внимание"}</p></div><button type="button" className="button" data-source="report">{"Открыть учебный отчёт"}</button></div>{"\n        "}<div className="stats">{keyed(item.stats.map(([label,value])=><article className="stat-card"><small>{label}</small><strong>{value}</strong><p>{metricExplanation(label)}</p></article>))}</div>{"\n        "}<article className="stat-card issuer-reading"><strong>{"Итог"}</strong><p>{issuerTakeaway(item,key)}</p></article>{"\n      "}</section>{"\n    "}</div></>;
}

function pessimisticBreakdown(selected:Option) {
  const rows=scenarioContributions(selected.amounts,2);
  const [largest,largestAmount]=rows.reduce((a,b)=>a[1]>=b[1]?a:b);
  if(selected.cash>0) rows.push(["Свободные деньги",selected.cash,0,0]);
  return <details className="calculation-breakdown">{"\n    "}<summary>{"Расчёт убытка и доли"}</summary>{"\n    "}<p>{"Умножаем сумму в каждой позиции после действия на её изменение в пессимистичном сценарии и складываем вклады."}{horizon===month?"":" В таблице проценты округлены."}</p>{"\n    "}<ul>{keyed(rows.map(([name,amount,rate,impact])=><li><span>{name}</span><span>{money(amount)}{" × "}{percent(rate,true)}{" = "}<strong>{money(impact,true)}</strong></span></li>))}</ul>{"\n    "}<p><strong>{"Итого "}{money(selected.changes[2],true)}</strong>{" ("}{percent(selected.changes[2]/selected.total*100,true)}{" от "}{money(selected.total)}{"). Стоимость портфеля в конце сценария — "}{money(selected.total+selected.changes[2])}{"."}</p>{"\n    "}<p><strong>{"Крупнейшая доля — "}{largest}{":"}</strong>{" "}{money(largestAmount)}{" ÷ "}{money(selected.total)}{" = "}{percent(selected.share)}{"."}</p>{"\n  "}</details>;
}

function reportReasoning(item:Option, reduceRisk:boolean, focusKeys:string[]) {
  const {baseline, preferred, sorted} = choices(reduceRisk);
  const review = reduceRisk || mode === "review";
  const compareIssuers = focusKeys.includes("B");
  const news = assets.A.events[0];
  const financials = (key:string) => <dl className="report-facts">{keyed(assets[key].stats.map(([label, value]) => <div><dt>{label}</dt><dd>{value}</dd></div>))}</dl>;
  const firstX = compareIssuers ? 140 : 240;
  const reportX = compareIssuers ? 400 : 560;
  const nodes: ReasonNode[] = [];
  function node(id:string, x:number, y:number, type:string, label:string, body:React.ReactNode, parents:string[] = [], color = "") {
    nodes.push({id, x, y, type, label, body, parents, color});
  }
  node("news", firstX, 54, "Новость · СеверТех", "Новые условия долга", <p><strong>{news[0]}{"."}</strong>{" "}{news[3]}</p>);
  node("report-a", reportX, 54, "Отчёт · СеверТех", "Выручка, долг и поток", financials("A"));
  if (compareIssuers) node("report-b", 660, 54, "Отчёт · Вектор", "Выручка и поток", financials("B"));

  node("interest", firstX, 164, "Возможный эффект", "Проценты могут вырасти", <p>{"Часть долга СеверТеха привязана к плавающей ставке. Если ставка вырастет, обслуживание этой части долга подорожает."}</p>, ["news"]);
  node("cashflow", reportX, 164, "Наблюдение", "Денежный поток снизился", <p>{"При росте выручки на 8% свободный денежный поток СеверТеха сократился на 11%. Причину снижения эти показатели сами по себе не устанавливают."}</p>, ["report-a"]);
  if (compareIssuers) node("vector", 660, 164, "Наблюдение", "Поток Вектора вырос", <p>{"У Вектора выручка выросла на 5%, свободный денежный поток — на 4%. Оба показателя поддерживают предположение о росте, хотя цена акции зависит и от других факторов."}</p>, ["report-b"]);

  const summaryX = compareIssuers ? 270 : 400;
  node("debt-risk", summaryX, 274, "Вывод · СеверТех", "Риск нагрузки на поток", <p>{"На фоне снижения свободного денежного потока рост процентных платежей может усилить давление на оставшиеся средства. Для позиции СеверТеха поэтому важен сценарий снижения цены."}</p>, ["interest", "cashflow"]);
  const exposures = focusKeys.map(key => `${assets[key].name} — ${money(item.amounts[key])}`).join(", ");
  const reason = preferred ? `Первый по правилам — «${preferred.title}».` : "Ни один вариант не прошёл отбор.";
  const ranking = review
    ? "Допустимые варианты сравниваются по возможному убытку, при равенстве — по крупнейшей доле. Для сделки хотя бы один из этих показателей должен улучшиться относительно исходного портфеля."
    : "Для покупки базовый прирост должен превысить результат хранения денег. Первым становится допустимый вариант с наибольшим базовым приростом.";
  const candidates = keyed(sorted.map(option => <li><strong>{option.title}</strong><span>{review ? `Убыток ${money(option.loss)} · доля ${percent(option.share)}` : `Базовый прирост ${money(option.changes[1], true)}`}</span>{option.limit ? <small>{[option.lossLimit && "Месячный убыток достиг 10%", option.concentrationLimit && "Крупнейшая доля достигла 45%"].filter(Boolean).join(" · ")}</small> : ""}</li>));
  node("portfolio", 400, 384, "Вариант портфеля", item.title, <><p>{exposures}{". На счёте "}{money(item.cash)}{". "}{item.amounts.A ? "При снижении цены СеверТеха размер потерь зависит от суммы в этой позиции." : "После продажи изменение цены СеверТеха даёт нулевой вклад в результат."}</p>{"\n    "}<p>{reason}{" "}{ranking}</p><ul className="reason-options">{candidates}</ul></>, compareIssuers ? ["debt-risk", "vector"] : ["debt-risk"]);

  series.forEach(({name, color}, index) => {
    const change = item.changes[index];
    const rows = keyed(scenarioContributions(item.amounts, index).map(([label, amount, rate, impact]) =>
      <li><strong>{label}</strong><span>{money(amount)}{" × "}{percent(rate, true)}</span><b>{money(impact, true)}</b></li>));
    const difference = sizes(change - baseline.changes[index]);
    node(`scenario-${index}`, 140 + index * 260, 494, `${name} сценарий`, money(change, true),
      <><p>{"Учебные месячные доходности масштабируются на "}{horizon.days}{"/"}{month.days}{". Снижение цены ограничено 100%. Итог складывается из вкладов позиций, округлённых до копеек. Деньги на счёте дают 0 ₽ прироста."}</p>{"\n      "}<ul className="reason-sum">{rows}</ul><p>{"Стоимость портфеля в конце срока "}<strong>{money(item.total + change)}</strong>{"."}{item.id === baseline.id ? "" : ` Разница с исходным вариантом ${money(difference, true)}.`}</p></>, ["portfolio"], color);
  });
  const byId = new Map(nodes.map(n => [n.id, n]));
  const edges = keyed(nodes.flatMap(to => to.parents.map((id, index) => {
    const from = byId.get(id)!;
    const startX = from.x + (id === "portfolio" ? Math.sign(to.x - from.x) * 34 : 0);
    const endX = to.x + (index - (to.parents.length - 1) / 2) * 48;
    const startY = from.y + 34, endY = to.y - 37;
    const bendY = endY - 18, radius = 7;
    const turn = Math.sign(endX - startX) * radius;
    const route = startX === endX ? `M${startX} ${startY} V${endY}` :
      `M${startX} ${startY} V${bendY - radius} q0 ${radius} ${turn} ${radius} H${endX - turn} q${turn} 0 ${turn} ${radius} V${endY}`;
    const active = id === activeReason || to.id === activeReason;
    return <path data-edge-from={id} data-edge-to={to.id} className={active ? "is-active" : ""} d={route} markerEnd="url(#reason-arrow)" />;
  })));
  const buttons = keyed(nodes.map(n => <button type="button" className="reason-vertex" data-vertex={n.id} aria-controls={"reason-info-" + String(n.id)} aria-pressed={n.id === activeReason} style={css("left:" + String(n.x / 8) + "%;top:" + String(n.y) + "px;" + String(n.color ? `--vertex-accent:${n.color}` : ""))}><small>{n.type}</small><strong>{n.label}</strong></button>));
  const panels = keyed(nodes.map(n => <section id={"reason-info-" + String(n.id)} className="reason-info" hidden={Boolean(n.id === activeReason ? "" : "hidden")}><h4>{n.label}</h4>{"\n    "}{n.parents.length ? <small>{"Основание · "}{n.parents.map(id => byId.get(id)!.label).join(" + ")}</small> : ""}{n.body}</section>));
  return <div className="report-detail-body reason-graph">{"\n    "}<div className="reason-scroll" tabIndex={0} aria-label="Граф источников и выводов"><div className="reason-map"><svg viewBox="0 0 800 550" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="reason-arrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="context-stroke" /></marker></defs><g>{edges}</g></svg>{buttons}</div></div>{"\n    "}<div className="reason-inspector" tabIndex={0} role="region" aria-label="Пояснение к выбранному узлу" aria-live="polite">{panels}</div></div>;
}

function comparePage(reduceRisk:boolean) {
  const {baseline,preferred,sorted}=choices(reduceRisk);
  const maxChange=Math.max(1,...sorted.flatMap(item=>item.changes.map(change=>Math.abs(change))));
  return <><a className="back" href={pageHref('portfolio')}><span aria-hidden="true">{"‹"}</span>{" К портфелю"}</a>{"\n    "}<div className="page-head compare-page-head"><div><h1>{"Сравнение вариантов"}</h1></div><div className="compare-period"><span className="metric-name">{"Горизонт прогноза"}</span>{horizonPicker("horizon-compare")}</div></div>{"\n    "}<div className="compare-grid">{keyed(sorted.map(item=>{
      const [largest]=Object.entries(item.amounts).reduce((a,b)=>a[1]>=b[1]?a:b);
      const baseChange=item.changes[1];
      const difference=sizes(baseChange-baseline.changes[1]);
      const composition=([
        ...Object.entries(item.amounts).map(([key,value])=>[key,assets[key].name,value]),
        ["cash","Деньги",item.cash]
      ] as [string,string,number][]).filter(([, ,value])=>value>0);
      return <section className={"card option " + String(item===preferred?"leading":"")} aria-labelledby={"option-" + String(item.id)}>{"\n      "}<h2 id={"option-" + String(item.id)}>{item.title}</h2>{"\n      "}{item===preferred?pill("warn","Первый вариант"):item.limit?pill("bad",item.concentrationLimit&&item.lossLimit?"Достигнуты оба лимита":item.concentrationLimit?"Лимит концентрации 45%":"Лимит убытка за месяц 10%"):pill("neutral",item.id==="hold"?"Исходный вариант":"В пределах лимитов")}{"\n      "}<div className="option-result" title={p10Explanation}>{"\n        "}<span>{"Месячный риск (P10) после действия"}</span>{"\n        "}<strong className="negative">{money(-item.monthLoss,true)}</strong>{"\n        "}<small>{item===baseline?"Исходный уровень риска":item.monthLoss<=baseline.monthLoss?`Снижение риска на ${money(baseline.monthLoss-item.monthLoss)}`:`Рост риска на ${money(item.monthLoss-baseline.monthLoss)}`}</small>{"\n      "}</div>{"\n      "}<div className="option-composition">{"\n        "}<h3>{"Состав после действия"}</h3>{"\n        "}<div className="composition-strip" aria-hidden="true">{keyed(composition.map(([key,,value])=><span className={"holding-" + String(key)} style={css("flex-grow:" + String(value))}></span>))}</div>{"\n        "}<ul className="composition-key">{keyed(composition.map(([key,name,value])=><li><i className={"holding-" + String(key)} aria-hidden="true"></i><span>{name}</span><strong>{percent(value/item.total*100)}</strong></li>))}</ul>{"\n      "}</div>{"\n      "}<dl aria-label="Риск, концентрация и свободные деньги">{"\n        "}<div title={p10Explanation}><dt>{"Месячный риск P10"}</dt><dd className={item.lossLimit?"negative":""}>{percent(item.monthLoss/item.total*100)}{" "}<small>{"лимит 10%"}</small></dd></div>{"\n        "}<div><dt>{"Крупнейшая доля"}</dt><dd className={item.concentrationLimit?"negative":""}>{percent(item.share)}{" "}<small>{assets[largest].name}</small></dd></div>{"\n        "}<div><dt>{"Свободные деньги"}</dt><dd>{money(item.cash)}</dd></div>{"\n      "}</dl>{"\n      "}<a className="button option-report-link" href={pageHref('report',{optionId:item.id,reduceRisk})} aria-label={"Подробнее: " + String(item.title)}>{"Подробнее"}</a>{"\n    "}</section>;}))}</div>{"\n    "}</>;
}

function forecastReport(item:Option,reduceRisk:boolean) {
  const initial=modes[mode];
  const positions=Object.entries(item.amounts).sort((a,b)=>b[1]-a[1]);
  const compareRoute=pageHref('compare',{reduceRisk});
  const focusKeys=["add","hold","sell","reduce"].includes(item.id)?["A"]:["A","B"];
  const changes=Object.entries(item.amounts).filter(([key,value])=>value!==initial.amounts[key]);
  const selected=decision;
  return <div className="report-page">{"\n    "}<a className="back" href={compareRoute}><span aria-hidden="true">{"‹"}</span>{" Все варианты"}</a>{"\n    "}<header className="page-head report-heading"><div><h1>{item.title}</h1><p className="sub">{"Разбор варианта для портфеля "}{money(item.total)}</p></div>{"\n      "}<div className="report-period"><span className="metric-name">{"Срок сценария"}</span><strong>{horizon.term}</strong></div>{"\n    "}</header>{"\n    "}<section className="card report-overview" aria-labelledby="report-overview-title">{"\n      "}<div className="report-overview-head"><h2 id="report-overview-title">{"Что изменится"}</h2>{item.limit?pill("bad","Достигнут лимит риска"):""}</div>{"\n      "}<div className="report-trade-list">{changes.length?keyed(changes.map(([key,value])=><div className="report-trade">{"\n        "}{symbol(assets[key])}<div><strong>{assets[key].name}</strong><span>{value>initial.amounts[key]?"Покупка":"Продажа"}{" на "}{money(Math.abs(value-initial.amounts[key]))}</span></div>{"\n        "}<div className="report-before-after"><span>{"Стоимость позиции"}</span><strong>{money(initial.amounts[key])}{" → "}{money(value)}</strong></div>{"\n      "}</div>)):<p>{"Состав портфеля сохраняется."}</p>}</div>{"\n      "}<div className="report-cash"><span>{"Свободные деньги"}</span><strong>{initial.cash===item.cash?money(item.cash):money(initial.cash)+" → "+money(item.cash)}</strong></div>{"\n    "}</section>{"\n    "}<section className="card report-section" id="report-risk" tabIndex={-1}>{"\n      "}<div className="report-section-head"><h2>{"Лимиты после действия"}</h2></div>{"\n      "}{riskMetrics(item,positions,true)}{"\n    "}</section>{"\n    "}<section className="card report-section report-forecast" id="report-forecast" tabIndex={-1} aria-label="Сценарии портфеля">{"\n      "}{chartFrame("Что может произойти с портфелем","",item.changes,"portfolio",item.total)}{"\n      "}<details className="report-disclosure"><summary>{"Расчёт по каждой бумаге"}</summary>{"\n        "}<div className="report-detail-body report-calculation-grid">{keyed(series.map(({name},index)=><section className="report-calculation"><h3>{name}{" сценарий"}</h3><ul>{keyed(scenarioContributions(item.amounts,index).map(([label,amount,rate,impact])=><li><span>{label}<small>{money(amount)}{" × "}{percent(rate,true)}</small></span><strong>{money(impact,true)}</strong></li>))}</ul><p>{"Итого изменение "}<strong>{money(item.changes[index],true)}</strong></p></section>))}</div>{"\n      "}</details>{"\n    "}</section>{"\n    "}<section className="card report-section" id="report-evidence" tabIndex={-1}>{"\n      "}<h2>{"На чём основана оценка"}</h2>{"\n      "}<div className="report-evidence-grid">{keyed(focusKeys.map(key=><article><h3>{assets[key].name}</h3><p>{issuerTakeaway(assets[key],key)}</p>{"\n        "}<dl className="report-facts">{keyed(assets[key].stats.map(([label,value])=><div><dt>{label}</dt><dd>{value}</dd></div>))}</dl></article>))}</div>{"\n      "}<details className="report-disclosure"><summary>{"Новости и учебные источники"}</summary><div className="report-detail-body">{"\n        "}{keyed(focusKeys.flatMap(key=>assets[key].events.map(([title,type,impact,source])=><article className="report-news-item"><span className="metric-name">{assets[key].name}{" · "}{type}</span><h3>{title}</h3><p>{impact}</p><p className="report-note"><strong>{"Учебный источник:"}</strong>{" "}{source}</p></article>)))}{"\n      "}</div></details>{"\n      "}<details className="report-disclosure"><summary>{"Рассуждение"}</summary>{reportReasoning(item,reduceRisk,focusKeys)}</details>{"\n    "}</section>{"\n    "}<section className="card report-section report-decision" id="report-decision" tabIndex={-1} aria-labelledby="report-decision-title">{"\n      "}<div><h2 id="report-decision-title">{"Ваш выбор"}</h2><p>{item.title}</p><p className="report-note report-decision-status" role="status" data-report-status="">{reportDecisionText(selected)}</p></div>{"\n      "}<div className="report-actions"><button className="button" type="button" data-report-decision="confirm" aria-pressed={selected==="confirm"}>{"Выбрать вариант"}</button><button className="button secondary" type="button" data-report-decision="reject" aria-pressed={selected==="reject"}>{"Отклонить вариант"}</button></div>{"\n    "}</section>{"\n  "}</div>;
}


if(route.page==='report'){const item=choices(route.reduceRisk).sorted.find(x=>x.id===route.optionId);if(item)return forecastReport(item,!!route.reduceRisk);return comparePage(!!route.reduceRisk);}
if(route.page==='asset'&&route.key)return assetPage(route.key);
if(route.page==='compare')return comparePage(!!route.reduceRisk);
return overview();
}
