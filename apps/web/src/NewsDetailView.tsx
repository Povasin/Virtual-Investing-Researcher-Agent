import {p10Explanation} from './riskHelp';
import {assets,calculate,modes,month,money,percent,scenarioChange,feedEventNewsIds,type NewsId,type ViewState} from './model';
import {feedEvents} from './researchData';
import {portfolioNews} from './portfolioNews';
import {appHref} from './navigation';
import {NewsDetailLayout} from './NewsDetailLayout';

export function NewsDetailView({id,view}:{id:NewsId;view:ViewState}){
  const news=portfolioNews[id],asset=assets[news.assetKey],portfolio=modes[view.mode];
  const amount=portfolio.amounts[news.assetKey]||0,result=calculate(portfolio.amounts,portfolio.cash,month);
  const risk=Math.max(0,-scenarioChange(amount,asset,2,month));
  const share=result.total?amount/result.total*100:0;
  const assetHref=appHref({page:'asset',key:news.assetKey,mode:view.mode,days:String(view.horizon.days)});
  const dateLabel=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(news.date+'T12:00:00Z'));
  const event=feedEvents.find(item=>feedEventNewsIds[item.id]===id);
  return <NewsDetailLayout {...news} asset={asset} assetHref={assetHref} dateLabel={dateLabel}
    branches={id==='debt'?['Риск сокращения дивидендов','Риск снижения цены']:undefined}
    sourceBadge={event?.badge||(id==='city-finance-terms'?'Первоисточник':'Данные недоступны')}
    sourceReason={event?`Источник, указанный в ленте: ${event.source}.`:undefined}
    sourceNote="Данные заданы в модели. Первичный документ не подключён."
    metrics={<><div><span>Затронутая позиция</span><strong>{money(amount)}</strong><small>{percent(share)} портфеля</small></div><div title="Убыток по заданному месячному сценарию, не дополнительный убыток от новости."><span>Потенциальный убыток позиции (1 мес.)</span><strong className="negative">{money(-risk)}</strong><small>{percent(amount?-risk/amount*100:0)} позиции</small></div><div title={p10Explanation+" Доля убытка этой позиции в суммарном месячном сценарном убытке портфеля, а не дополнительный эффект новости."}><span>Вклад позиции в риск портфеля</span><strong>{result.monthLoss>0?percent(risk/result.monthLoss*100):"—"}</strong><small>Доля общего сценарного убытка</small></div></>}/>;
}
