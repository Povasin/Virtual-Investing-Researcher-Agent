import {useRef} from 'react';
import {portfolioNews} from './portfolioNews';
import {assets,money,percent,type NewsId,type ViewState} from './model';
import {appHref} from './navigation';
import {formatGoalStatus,goalStatuses,type PositionGoal} from './positionGoals';
import {icon,symbol} from './ui';

type Tone='good'|'warn'|'bad'|'neutral';
type Factor={label:string;value:string;tone:Tone};
type Impact={title:string;tone:Tone;status:string;text:string};
const newsByAsset:Record<string,NewsId>={A:'debt',B:'vector-report',O1:'city-finance-terms',O2:'liquidity'};

export function AssetGoalView({assetKey,goal,view}:{assetKey:string;goal?:PositionGoal;view:ViewState}){
  const asset=assets[assetKey];
  const sourcesDialog=useRef<HTMLDialogElement>(null);
  const news=portfolioNews[newsByAsset[assetKey]];
  const status=goal?formatGoalStatus(goal,asset.price):{label:'Нет цели',tone:'neutral'} as const;
  const assetHref=appHref({page:'asset',key:assetKey,mode:view.mode,days:String(view.horizon.days),tab:view.tab});
  const newsHref=appHref({page:'news',newsId:newsByAsset[assetKey],mode:view.mode,days:String(view.horizon.days)});
  const compareHref=appHref({page:'compare',mode:view.mode,days:String(view.horizon.days)});
  const stats=asset.stats.map(([label,raw]):Factor=>({label,value:raw.replace('↑ ','+').replace('↓ ','−'),tone:raw.startsWith('↑')?'good':raw.startsWith('↓')?'bad':'neutral'}));
  const priceGoal=goal?.tracking==='price'?goal:undefined;
  const isSeverTech=assetKey==='A'&&goal?.title==='Рост капитала'&&status===goalStatuses.violated;
  const isVector=assetKey==='B'&&goal?.title==='Дивиденды'&&status===goalStatuses.attention;
  const isCity=assetKey==='O1'&&goal?.title==='Сохранение капитала'&&status===goalStatuses.active;
  let facts:Factor[]=stats, impacts:Impact[]=[], intro:string, summary:string;
  if(!goal){
    intro='Инвестиционная цель для этой бумаги не указана.';
    summary='Состояние цели невозможно оценить без заданной цели и условий её выполнения.';
    impacts=[{title:'Оценка цели',tone:'neutral',status:'Нет цели',text:'Финансовые показатели доступны, но их связь с вашей целью пока не определена.'}];
  }else if(priceGoal){
    const reached=status===goalStatuses.achieved;
    facts=[{label:'Текущая цена',value:money(asset.price),tone:reached?'good':'neutral'},{label:priceGoal.direction==='gte'?'Целевая цена от':'Целевая цена до',value:money(priceGoal.target),tone:'neutral'},{label:'Разница с целевой ценой',value:money(asset.price-priceGoal.target,true),tone:reached?'good':'neutral'}];
    intro='Цель отслеживается по заданному ценовому условию.';
    impacts=[{title:'Ценовой критерий',tone:status.tone,status:status.label,text:'Текущая цена '+money(asset.price)+'. Условие: '+(priceGoal.direction==='gte'?'не ниже ':'не выше ')+money(priceGoal.target)+'.'}];
    summary=reached?'По заданной в модели цене условие цели выполнено.':'По заданной в модели цене условие цели пока не выполнено.';
  }else if(isVector){
    facts=[stats[2],stats[0],{label:'Будущие дивиденды',value:'Нет данных',tone:'warn'}];
    intro='Свободный денежный поток и выручка выросли, однако сведений о будущих выплатах в доступных данных недостаточно.';
    impacts=[{title:'Денежный поток',tone:'good',status:'Поддерживает цель',text:'Рост свободного денежного потока на 4% улучшает финансовую предпосылку для выплат.'},{title:'Дивидендные выплаты',tone:'warn',status:'Требует проверки',text:'Решение о будущих дивидендах не подтверждено доступными данными.'}];
    summary='Финансовые показатели поддерживают предпосылку выплаты дивидендов. Для оценки самой цели необходимы подтверждённые сведения о выплатах.';
  }else if(isSeverTech){
    facts=[stats[2],{...stats[1],tone:'warn'},stats[0]];
    intro='Свободный денежный поток снизился на 11%. Рефинансирование части долга по плавающей ставке может усилить давление на расходы.';
    impacts=[{title:'Свободный денежный поток',tone:'bad',status:'Ослабляет цель',text:'Снижение потока уменьшает свободные средства, доступные для развития компании.'},{title:'Долговая нагрузка',tone:'warn',status:'Требует внимания',text:'Чистый долг / EBITDA составляет 3,1×; условия рефинансирования могут повлиять на процентные расходы.'}];
    summary='В модели снижение денежного потока и риск роста расходов ослабляют предпосылку роста капитала. Статус нарушения задан заранее; отдельная проверка условий цели не выполнялась.';
  }else if(isCity){
    facts=[{...stats[1],tone:'good'},stats[0],stats[2]];
    intro='В параметрах выпуска указан фиксированный купон. Цель сохранения капитала отмечена как сохраняющаяся.';
    impacts=[{title:'Предсказуемость купона',tone:'good',status:'Поддерживает цель',text:'Фиксированный купон определён условиями выпуска.'},{title:'Риск погашения и цены',tone:'warn',status:'Не оценён',text:'Кредитный риск и рыночная стоимость могут изменяться; гарантии сохранения капитала нет.'}];
    summary='Фиксированный купон — один из факторов, относящихся к цели. Само сохранение капитала не подтверждено отдельным расчётом.';
  }else{
    intro=status===goalStatuses.paused?'Отслеживание цели приостановлено. Причина приостановки не указана.':'Текущее состояние цели задано вручную. Данные не позволяют подтвердить выполнение её условий автоматически.';
    impacts=[{title:'Проверка условий',tone:status===goalStatuses.paused?'neutral':'warn',status:status===goalStatuses.paused?'Приостановлена':'Не выполнена',text:goal.details?.reviewConditions||'Автоматическая проверка условий цели не проводилась.'}];
    summary=status===goalStatuses.paused?'Цель не отслеживается до возобновления. Достоверная причина приостановки не установлена.':'Фактическое соответствие личной цели требует проверки её условий и актуальных данных.';
  }
  const details=goal?.details;
  const conditions:[string,string][]=[];
  if(details?.horizon)conditions.push(['Горизонт',details.horizon]);
  if(details?.expectedAnnualReturn!==undefined)conditions.push(['Ожидаемая доходность',percent(details.expectedAnnualReturn)+' годовых']);
  if(details?.maxDrawdown!==undefined)conditions.push(['Допустимая просадка',percent(details.maxDrawdown)]);
  if(details?.reason)conditions.push(['Причина покупки',details.reason]);
  if(details?.reviewConditions)conditions.push(['Условия пересмотра',details.reviewConditions]);
  if(details?.notes)conditions.push(['Дополнительно',details.notes]);
  return <div className="news-detail-page asset-goal-detail">
    <div className="news-overview-grid">
      <section className="news-detail-hero">
        <div className="news-detail-hero-top">
          <a className="news-detail-asset news-asset-link" href={assetHref}><span className="position-icon">{symbol(asset)}</span><div><strong>{asset.name}</strong><small>{asset.kind} · {asset.ticker}</small></div></a>
          <span className={'news-detail-status '+status.tone}>{status.label}</span>
        </div>
        <div><p className="goal-detail-kicker">Инвестиционная цель</p><h1>{goal?.title||'Цель не указана'}</h1></div>
        <p>{intro}</p>
        <div className="news-hero-footer"><button type="button" className="button news-sources-button" onClick={()=>sourcesDialog.current?.showModal()}>Источники</button></div>
      </section>
      <div className="news-facts news-overview-facts" aria-label="Ключевые показатели">
        {facts.map(({label,value,tone})=>{
          const direction=tone==='good'?'positive':tone==='bad'?'negative':tone==='warn'?'warning':'neutral';
          const glyph=tone==='good'?'chart':tone==='bad'?'down':tone==='warn'?'warning':label.includes('долг')?'branches':'source';
          return <div key={label} className={'news-fact-row '+direction}><span className="news-fact-icon">{icon(glyph)}</span><span className="news-fact-label">{label}</span><strong className={direction}>{value}</strong></div>;
        })}
      </div>
    </div>
    <div className="news-detail-columns">
      <section className="news-detail-section"><h2>Влияние на цель</h2><div className="news-goals">
        {impacts.map(impact=><article key={impact.title}><div><h3>{impact.title}</h3><span className={'news-detail-status '+impact.tone}>{impact.status}</span></div><p>{impact.text}</p></article>)}
      </div></section>
      <section className="news-detail-section news-summary-section"><h2>Итог</h2><div className={'goal-detail-result '+status.tone}><div><strong>{status.label}</strong><p>{summary}</p></div></div></section>
    </div>
    {conditions.length>0&&<section className="news-detail-section"><h2>Ваши условия цели</h2><dl className="goal-detail-conditions">{conditions.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>}
    <a className="button" style={{justifySelf:'end'}} href={compareHref}>Сравнить варианты</a>
    <dialog className="news-sources-dialog goal-sources-dialog" ref={sourcesDialog} aria-labelledby="goal-sources-heading">
      <h2 id="goal-sources-heading">Источники</h2>
      <div className="news-source-card">{icon('source')}<div><strong>{news.source}</strong><small>Первичный документ не подключён. Показатели и события заданы в модели.{goal?.tracking==='manual'?' Статус задан вручную, автоматическая проверка цели не выполнялась.':''}</small><a className="goal-source-analysis" href={newsHref} onClick={()=>sourcesDialog.current?.close()}><span>{news.title}</span><span className="goal-source-link-label">Открыть разбор {icon('arrow')}</span></a></div></div>
      <button className="button secondary" type="button" onClick={()=>sourcesDialog.current?.close()}>Закрыть</button>
    </dialog>
  </div>;
}
