import {useRef} from 'react';
import {p10Explanation,riskFactorsTitle} from './riskHelp';
import {assets,calculate,modes,money,percent,scenarioChange,scenarioRate,sizes,type ViewState,type NewsId} from './model';
import {portfolioNews} from './portfolioNews';
import {appHref} from './navigation';
import {icon,symbol} from './ui';

const newsByAsset:Record<string,NewsId>={A:'debt',B:'vector-report',O1:'city-finance-terms',O2:'liquidity'};

export function AssetRiskView({assetKey,view}:{assetKey:string;view:ViewState}){
  const sourcesDialog=useRef<HTMLDialogElement>(null);
  const asset=assets[assetKey],portfolio=modes[view.mode],period=view.horizon;
  const rate=scenarioRate(asset,2,period),target=sizes(asset.price*(1+rate/100));
  const amount=portfolio.amounts[assetKey]||0,change=scenarioChange(amount,asset,2,period);
  const total=calculate(portfolio.amounts,portfolio.cash,period);
  const share=total.total?amount/total.total*100:0;
  const scenarioTotal=total.total+total.changes[2];
  const scenarioShare=scenarioTotal>0?(amount+change)/scenarioTotal*100:0;
  const news=portfolioNews[newsByAsset[assetKey]];
  const newsHref=appHref({page:'news',newsId:newsByAsset[assetKey],mode:view.mode,days:String(period.days)});
  const assetHref=appHref({page:'asset',key:assetKey,mode:view.mode,days:String(period.days),tab:'scenarios'});
  return <div className="news-detail-page asset-risk-page">
    <div className="news-overview-grid">
      <section className="news-detail-hero">
        <div className="news-detail-hero-top"><a className="news-detail-asset news-asset-link" href={assetHref}><span className="position-icon">{symbol(asset)}</span><div><strong>{asset.name}</strong><small>{asset.kind} · {asset.ticker}</small></div></a><div className="news-detail-meta"><span>{icon('calendar')} {period.term}</span></div></div>
        <h1>{riskFactorsTitle(period.days)}</h1>
        <p>Причины возможного снижения цены и влияние неблагоприятного сценария на портфель. P10 задан моделью на выбранный период, без статистической оценки.</p>
        <div className="news-hero-footer"><button type="button" className="button news-sources-button" aria-haspopup="dialog" onClick={()=>sourcesDialog.current?.showModal()}>Источники</button></div>
      </section>
      <div className="risk-overview-panel">
        <div className="news-facts news-overview-facts risk-financial-top" aria-label="Финансовые показатели">{asset.stats.map(([name,value])=>{
          const direction=value.startsWith('↑')?'positive':value.startsWith('↓')?'negative':'neutral';
          const glyph=direction==='positive'?'chart':direction==='negative'?'down':name.includes('долг')?'branches':'source';
          return <div key={name} className={'news-fact-row '+direction}><span className="news-fact-label">{name}</span><div className="risk-stat-value"><span className="news-fact-icon">{icon(glyph)}</span><strong className={direction==='neutral'?undefined:direction}>{value.replace('↑ ','+').replace('↓ ','−')}</strong></div></div>;
        })}</div>
        <div className="news-facts risk-price-top" aria-label="Цены в сценарии P10">
          <div><span className="news-fact-label">Текущая цена</span><strong>{money(asset.price)}</strong></div>
          <div title={p10Explanation}><span className="news-fact-label">Цена в сценарии P10</span><strong className="negative">{money(target)}</strong><small className="risk-price-change negative">{percent(rate,true)} · {money(target-asset.price,true)} за бумагу</small></div>
        </div>
      </div>
    </div>
    <section className="news-detail-section risk-factors-section"><h2>Что влияет на риск</h2><div className="news-goals">
        <article><div><h3>Фактор риска</h3><span className="news-detail-status warn">Требует проверки</span></div><p>{asset.notes[1]}</p></article>
        <article><div><h3>Поддерживающий фактор</h3></div><p>{asset.notes[0]}</p></article>
        {asset.events.map(([title,relation,impact])=><article key={title}><div><h3>{title}</h3><span className="news-detail-status neutral">{relation}</span></div><p>{impact}</p></article>)}
        <article className="risk-concentration"><div><h3>Доля позиции в портфеле в сценарии</h3><strong>{scenarioTotal>0?percent(scenarioShare):'—'}</strong></div><p>Сейчас {percent(share)}. В сценарии на выбранный период, без сделок.</p></article>
      </div></section>
    <dialog className="news-sources-dialog goal-sources-dialog" ref={sourcesDialog} aria-labelledby="risk-sources-heading">
      <h2 id="risk-sources-heading">Источники</h2>
      <div className="news-source-card">{icon('source')}<div><strong>{news.source}</strong><small>Показатели и события заданы в модели. Первичные документы не подключены. Вклад каждого отдельного фактора не рассчитан.</small><a className="goal-source-analysis" href={newsHref} onClick={()=>sourcesDialog.current?.close()}><span>{news.title}</span><span className="goal-source-link-label">Открыть разбор {icon('arrow')}</span></a></div></div>
      <button className="button secondary" type="button" onClick={()=>sourcesDialog.current?.close()}>Закрыть</button>
    </dialog>
  </div>;
}
