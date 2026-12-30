import {p10Explanation} from './riskHelp';
import {assets,calculate,modes,month,money,percent,scenarioChange,scenarioRate,sizes,type ViewState,type NewsId} from './model';
import {appHref} from './navigation';
import {icon,symbol} from './ui';

const newsByAsset:Record<string,NewsId>={A:'debt',B:'vector-report',O1:'city-finance-terms',O2:'liquidity'};
const checks:Record<string,string[]>={
  A:['Доля долга с плавающей ставкой и сроки рефинансирования','Динамика процентных расходов и свободного денежного потока','Устойчивость маржи при росте себестоимости'],
  B:['Динамика выручки, маржи и свободного денежного потока','Долговая нагрузка и чувствительность к спросу','Доля бумаги в портфеле при изменении позиции'],
  O1:['Доходность к погашению и чувствительность цены к ставке','Срок погашения, купон и кредитный риск эмитента'],
  O2:['Доступность котировок и объём заявок','Срок погашения, купон и кредитный риск эмитента']
};

export function AssetRiskView({assetKey,view}:{assetKey:string;view:ViewState}){
  const asset=assets[assetKey],portfolio=modes[view.mode];
  const rate=scenarioRate(asset,2,month),target=sizes(asset.price*(1+rate/100));
  const amount=portfolio.amounts[assetKey]||0,change=scenarioChange(amount,asset,2,month);
  const total=calculate(portfolio.amounts,portfolio.cash,month);
  const newsHref=appHref({page:'news',newsId:newsByAsset[assetKey],mode:view.mode,days:String(view.horizon.days)});
  return <div className="news-detail-page asset-risk-page">
    <section className="news-detail-hero">
      <div className="news-detail-hero-top"><div className="news-detail-asset"><span className="position-icon">{symbol(asset)}</span><div><strong>{asset.name}</strong><small>{asset.kind} · {asset.ticker}</small></div></div><div className="news-detail-meta"><span>{icon('calendar')} {month.term}</span></div></div>
      <h1>Факторы месячного риска</h1>
      <p>Причины возможного снижения цены и влияние неблагоприятного сценария на портфель.</p>
      <div className="news-facts"><div title={p10Explanation}><span>Месячный риск P10</span><strong className="negative">{percent(rate,true)}</strong></div><div><span>Текущая цена</span><strong>{money(asset.price)}</strong></div><div title={p10Explanation}><span>Цена в сценарии P10</span><strong className="negative">{money(target)}</strong><small>Изменение {money(target-asset.price,true)} за бумагу</small></div></div>
    </section>
    <section className="news-detail-impact"><h2>Влияние на портфель</h2><div className="news-metrics"><div><span>Стоимость позиции</span><strong>{money(amount)}</strong><small>{percent(amount/total.total*100)} портфеля</small></div><div><span>Изменение стоимости позиции</span><strong className="negative">{money(change,true)}</strong><small>{percent(change/total.total*100,true)} от стоимости портфеля</small></div><div><span>Стоимость позиции в сценарии</span><strong>{money(amount+change)}</strong></div></div></section>
    <div className="news-detail-columns">
      <section className="news-detail-section"><h2>Что влияет на риск</h2><div className="news-goals"><article><div><h3>Фактор риска</h3><span className="news-detail-status warn">{icon('warning')} Требует проверки</span></div><p>{asset.notes[1]}</p></article><article><div><h3>Поддерживающий фактор</h3></div><p>{asset.notes[0]}</p></article>{asset.events.map(([title,relation,impact])=><article key={title}><div><h3>{title}</h3><span className="news-detail-status neutral">{relation}</span></div><p>{impact}</p></article>)}</div></section>
      <section className="news-detail-section"><h2>Что проверить</h2><div className="news-goals">{checks[assetKey].map(check=><article key={check}><p>{check}</p></article>)}</div><h2>Финансовые показатели</h2><div className="news-goals">{asset.stats.map(([name,value])=><article key={name}><div><h3>{name}</h3><strong>{value}</strong></div></article>)}</div></section>
      <section className="news-detail-section"><h2 title={p10Explanation}>Как получено значение P10</h2><div className="news-goals"><article><h3>{money(asset.price)} × (1 {rate<0?'−':'+'} {percent(Math.abs(rate))}) = {money(target)}</h3><p>P10 задан в сценарной модели. Вероятностная оценка по рыночным данным и вклад каждого фактора отдельно не рассчитаны.</p><p>Сценарная цена не является гарантией будущей цены.</p></article></div></section>
      <section className="news-detail-section"><h2>Связанные события и источники</h2><div className="news-source-card">{icon('source')}<div><strong>Данные по {asset.name}</strong><small>Показатели и события заданы в модели. Первичные документы не подключены.</small><a className="text-button" href={newsHref}>Открыть разбор события {icon('arrow')}</a></div></div></section>
    </div>
  </div>;
}
