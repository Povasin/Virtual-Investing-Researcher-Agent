import {p10Explanation} from './riskHelp';
import {useRef,useState} from 'react';
import {assets,calculate,modes,month,money,percent,scenarioChange,type Route,type NewsId,type ViewState} from './model';
import {portfolioNews} from './portfolioNews';
import {appHref} from './navigation';
import {icon,symbol} from './ui';

export function NewsDetailView({id,view}:{id:NewsId;view:ViewState}){
  const news=portfolioNews[id],asset=assets[news.assetKey],portfolio=modes[view.mode];
  const amount=portfolio.amounts[news.assetKey]||0,result=calculate(portfolio.amounts,portfolio.cash,month);
  const risk= Math.max(0,-scenarioChange(amount,asset,2,month));
  const share=result.total?amount/result.total*100:0;
  const [checked,setChecked]=useState<number[]>([]);
  const sourcesDialog=useRef<HTMLDialogElement>(null);
  const href=(page:Route['page'],extra:Partial<Route>={})=>appHref({page,mode:view.mode,days:String(view.horizon.days),...extra});
  const assetHref=href('asset',{key:news.assetKey});
  const date=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(news.date+'T12:00:00Z'));
  return <div className="news-detail-page">
    <div className="news-overview-grid">
    <section className="news-detail-hero">
      <div className="news-detail-hero-top"><div className="news-detail-asset"><span className="position-icon">{symbol(asset)}</span><div><strong>{asset.name}</strong><small>{asset.kind} · {asset.ticker}</small></div></div><div className="news-detail-meta"><time dateTime={news.date}>{icon('calendar')}{date}</time><span className={'news-detail-status '+news.tone}>{news.status}</span></div></div>
      <h1>{news.title}</h1><p>{news.description}</p>
      <button className="button news-sources-button" type="button" aria-haspopup="dialog" onClick={()=>sourcesDialog.current?.showModal()}>Источники</button>
    </section>
    <div className="news-facts news-overview-facts" aria-label="Ключевые показатели">{news.facts.map(([label,value])=>{
      const direction=value.startsWith('−')||value.startsWith('-')?'negative':value.startsWith('+')?'positive':'neutral';
      const glyph=direction==='negative'?'down':direction==='positive'?'chart':label.includes('долг')?'branches':label==='Стакан'?'book':'source';
      return <div key={label} className={'news-fact-row '+direction}><span className="news-fact-icon" aria-hidden="true">{icon(glyph)}</span><span className="news-fact-label">{label}</span><strong className={direction==='neutral'?undefined:direction}>{value}</strong></div>;
    })}</div>
    </div>
    <section aria-labelledby="news-impact-heading" className="news-detail-impact"><h2 id="news-impact-heading">Влияние на портфель</h2>
      <div className="news-metrics"><div><span>Затронутая позиция</span><strong>{money(amount)}</strong><small>{percent(share)} портфеля</small></div><div title="Убыток по заданному месячному сценарию, не дополнительный убыток от новости."><span>Потенциальный убыток позиции (1 мес.)</span><strong className="negative">{money(-risk)}</strong><small>{percent(amount?-risk/amount*100:0)} позиции</small></div><div title={p10Explanation+" Доля убытка этой позиции в суммарном месячном сценарном убытке портфеля, а не дополнительный эффект новости."}><span>Вклад позиции в риск портфеля</span><strong>{result.monthLoss>0?percent(risk/result.monthLoss*100):"—"}</strong><small>Доля общего сценарного убытка</small></div></div>
      <div className="news-impact-body"><p>{news.impact}</p><div className="news-chain" aria-label="Механизм влияния">{news.chain.map((step,i)=><div key={step}>{i>0&&<span className="news-chain-arrow" aria-hidden="true">{icon('arrow')}</span>}<span>{step}</span></div>)}</div></div>
    </section>
    <div className="news-detail-columns">
      <section className="news-detail-section" aria-labelledby="news-goals-heading"><h2 id="news-goals-heading">Влияние на цели</h2><div className="news-goals">{news.goals.map(goal=><article key={goal.name}><div><h3>{goal.name}</h3><span className={'news-detail-status '+goal.tone}>{goal.status}</span></div><p>{goal.description}</p></article>)}</div></section>
      <section className="news-detail-section" aria-labelledby="news-check-heading"><div className="news-heading-row"><h2 id="news-check-heading">Что проверить</h2><span className="feed-count" aria-label={`Проверено ${checked.length} из ${news.checks.length}`}>{checked.length}/{news.checks.length}</span></div><div className="news-checklist">{news.checks.map((check,i)=><label key={check}><input type="checkbox" checked={checked.includes(i)} onChange={event=>setChecked(old=>event.target.checked?[...old,i]:old.filter(n=>n!==i))}/><span>{check}</span></label>)}</div></section>
      <section className="news-detail-section news-uncertainty-wide" aria-labelledby="news-uncertainty-heading"><h2 id="news-uncertainty-heading">Что пока неизвестно</h2><div className="news-uncertainty">{icon('warning')}<p title={news.unknown.includes("P10")?p10Explanation:undefined}>{news.unknown}</p></div></section>
    </div>
    <div className="news-detail-actions"><a className="button" href={assetHref}>Открыть карточку бумаги {icon('arrow')}</a><a className="button secondary" href={href('portfolio')}>Вернуться в портфель</a></div>
    <dialog className="news-sources-dialog" ref={sourcesDialog} aria-labelledby="news-sources-heading">
      <h2 id="news-sources-heading">Источники</h2>
      <div className="news-source-card">{icon('source')}<div><strong>{news.source}</strong><small>Данные заданы в модели. Первичный документ не подключён.</small><a className="text-button" href={assetHref} onClick={()=>sourcesDialog.current?.close()}>Данные в карточке бумаги {icon('arrow')}</a></div></div>
      <button className="button secondary" type="button" onClick={()=>sourcesDialog.current?.close()}>Закрыть</button>
    </dialog>
  </div>;
}
