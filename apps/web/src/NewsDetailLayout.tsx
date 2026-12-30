import {Fragment,useRef,type ReactNode} from 'react';
import type {Asset} from './model';
import type {NewsTone} from './portfolioNews';
import {icon,symbol} from './ui';

type Props={
  asset?:Asset;assetHref?:string;title:string;description:string;date:string;dateLabel:string;
  status:string;tone:NewsTone|'bad';facts:[string,string][];metrics:ReactNode;chain:string[];
  branches?:string[];goals:{name:string;status:string;tone:NewsTone;description:string}[];
  impact:string;unknown:string;source:string;sourceNote:string;sourceReason?:string;sourceBadge:string;feed?:boolean;
};

export function NewsDetailLayout({asset,assetHref,title,description,date,dateLabel,status,tone,facts,metrics,chain,branches,goals,impact,unknown,source,sourceNote,sourceReason,sourceBadge,feed}:Props){
  const sourcesDialog=useRef<HTMLDialogElement>(null);
  const sourceTone=sourceBadge==='Первоисточник'?'good':(sourceBadge==='Не учитывается'||sourceBadge==='Слух')?'bad':'neutral';
  const identity=<><span className="position-icon">{asset?symbol(asset):<span className="symbol bond">ЦБ</span>}</span><div><strong>{asset?.name||'Банк России'}</strong><small>{asset?`${asset.kind} · ${asset.ticker}`:'Денежно-кредитная политика'}</small></div></>;
  return <div className={'news-detail-page'+(feed?' feed-detail-page':'')}>
    <div className="news-overview-grid">
      <section className="news-detail-hero">
        <div className="news-detail-hero-top">{assetHref?<a className="news-detail-asset news-asset-link" href={assetHref} aria-label={`Открыть карточку: ${asset?.name}`}>{identity}</a>:<div className="news-detail-asset">{identity}</div>}<div className="news-detail-meta"><time dateTime={date}>{icon('calendar')}{dateLabel}</time><span className={'news-detail-status '+tone}>{status}</span></div></div>
        <h1>{title}</h1>
        <div className="news-important"><h2>Что важно</h2><p>{description}</p></div>
        <div className="news-hero-footer"><button className="button news-sources-button" type="button" aria-haspopup="dialog" onClick={()=>sourcesDialog.current?.showModal()}>Источники</button><span className={'news-detail-status news-source-badge '+sourceTone} title={sourceNote}>{sourceBadge}</span></div>
      </section>
      <div className="risk-overview-panel news-indicators">
      <div className="news-facts news-overview-facts risk-financial-top" aria-label="Ключевые показатели">{facts.map(([label,value])=>{
        const direction=value.startsWith('−')||value.startsWith('-')?'negative':value.startsWith('+')?'positive':'neutral';
        const glyph=direction==='negative'?'down':direction==='positive'?'chart':label.includes('долг')?'branches':label==='Стакан'?'book':'source';
        return <div key={label} className={'news-fact-row '+direction}><span className="news-fact-label">{label}</span><div className="risk-stat-value"><span className="news-fact-icon" aria-hidden="true">{icon(glyph)}</span><strong className={direction==='neutral'?undefined:direction}>{value}</strong></div></div>;
      })}</div>
      <section className="news-metrics" aria-label="Влияние на портфель">{metrics}</section>
      </div>
    </div>

    <div className="news-detail-columns">
      <section className="news-detail-section" aria-labelledby="news-goals-heading"><h2 id="news-goals-heading">Влияние на цели</h2><div className="news-goals news-goal-impact">{goals.map(goal=><article key={goal.name}><div><h3>{goal.name}</h3><span className={'news-detail-status '+goal.tone}>{goal.status}</span></div><p>{goal.description}</p></article>)}</div></section>
      <section className="news-detail-section news-summary-section" aria-labelledby="news-summary-heading"><h2 id="news-summary-heading">Итог новости</h2><div className="news-summary-card"><p title={unknown}>{impact}</p></div></section>
    </div>
      <div className="news-causal-graph" role="group" aria-label="Механизм влияния новости">
        {chain.map((step,i)=>{
          const last=i===chain.length-1;
          return <Fragment key={step}>
            {i>0&&<span className="news-graph-connector" aria-hidden="true"/>}
            {last&&branches?.length?<div className="news-graph-branch">{branches.map(label=><div key={label} className="news-graph-node outcome">{label}</div>)}</div>:<div className={'news-graph-node'+(last?' outcome':'')}><span className="news-graph-icon" aria-hidden="true">{icon(i===0?'source':last?'branches':'chart')}</span><strong>{step}</strong></div>}
          </Fragment>;
        })}
      </div>
    <dialog className="news-sources-dialog" ref={sourcesDialog} aria-labelledby="news-sources-heading">
      <h2 id="news-sources-heading">Источники</h2>
      <div className="news-source-card">{icon('source')}<div><strong>{source}</strong><small>{sourceNote}</small>{sourceReason&&<p>{sourceReason}</p>}{assetHref&&<a className="text-button" href={assetHref} onClick={()=>sourcesDialog.current?.close()}>Данные в карточке бумаги {icon('arrow')}</a>}</div></div>
      <button className="button secondary" type="button" onClick={()=>sourcesDialog.current?.close()}>Закрыть</button>
    </dialog>
  </div>;
}
