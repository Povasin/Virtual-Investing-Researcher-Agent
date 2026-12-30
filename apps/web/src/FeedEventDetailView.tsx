import {p10Explanation} from './riskHelp';
import {useState} from 'react';
import {assets,calculate,modes,month,money,percent,scenarioChange,type FeedEventId} from './model';
import {feedEvents,feedEventDate} from './researchData';
import {portfolioNews,type NewsTone} from './portfolioNews';
import {appHref} from './navigation';
import {symbol,icon} from './ui';

type Detail={assetKey?:string;description:string;facts:[string,string][];impact:string;chain:string[];goals:{name:string;status:string;tone:NewsTone;description:string}[];unknown:string;checks:string[]};
const details:Record<FeedEventId,Detail>={
  e1:portfolioNews.debt,
  e3:portfolioNews['vector-report'],
  e2:{description:'В сценарии ленты Банк России сохраняет жёсткий сигнал по денежно-кредитной политике. Для компаний с плавающей ставкой по долгу это означает риск высоких процентных расходов. Для облигаций с фиксированным купоном важна чувствительность рыночной цены к изменению ставки.',
    facts:[['Сигнал','Жёсткая политика'],['Затронутые активы','Акции и облигации'],['Значение ставки','Не указано']],
    impact:'Изменение ожиданий по ставке может повлиять на цену облигаций и расходы компаний на обслуживание долга. Величина эффекта зависит от условий выпуска, структуры долгов и срока инвестирования; сама новость не изменяет текущий расчёт риска автоматически.',
    chain:['Ожидания по ставке','Стоимость финансирования','Денежный поток и цены активов'],
    goals:[{name:'Сохранение капитала',status:'Требует внимания',tone:'warn',description:'Цены облигаций и акций могут быть чувствительны к изменению ставок.'},{name:'Дивиденды',status:'Требует проверки',tone:'warn',description:'Высокие процентные расходы могут ограничить возможности компаний по выплатам.'}],
    unknown:'Точное значение ставки, дата заседания и официальный документ не подключены. Отдельный эффект события на P10 не рассчитан.',checks:['Уточнить текст решения и комментарии Банка России.','Проверить долю плавающей ставки по долгу эмитентов.','Оценить сроки погашения и параметры купонов облигаций.']},
  e4:{assetKey:'A',description:'В анонимном сообщении упоминается возможная допэмиссия СеверТеха на 20%. В доступных данных нет подтверждённого решения эмитента или первичного документа. Это слух, а не установленный факт.',
    facts:[['Подтверждение','Нет'],['Заявленный размер','20% (слух)'],['Учёт в расчёте','Не учитывается']],
    impact:'Сообщение исключено из оценки риска. Если появится подтверждение, потребуется изучить условия размещения и возможное размывание доли акционеров. Без такого подтверждения вывод о влиянии на стоимость и дивиденды не делается.',
    chain:['Неподтверждённое сообщение','Проверка раскрытий','Без изменений расчёта'],
    goals:[{name:'Дивиденды',status:'Не оценена',tone:'neutral',description:'Нет подтверждённых данных об эмиссии и будущих выплатах.'},{name:'Сохранение капитала',status:'Без изменения расчёта',tone:'neutral',description:'Неподтверждённые сообщения не меняют сценарные параметры портфеля.'}],
    unknown:'Неизвестны достоверность сообщения, решение совета директоров, условия и сроки возможного размещения.',checks:['Проверить официальные раскрытия СеверТеха.','Уточнить наличие решения о выпуске или размещении.','Не считать размер и последствия эмиссии подтверждёнными до появления документа.']},
};

export function FeedEventDetailView({id}:{id:FeedEventId}){
  const event=feedEvents.find(item=>item.id===id)!;
  const detail=details[id],asset=detail.assetKey?assets[detail.assetKey]:undefined;
  const portfolio=modes.topup,result=calculate(portfolio.amounts,portfolio.cash,month);
  const amount=detail.assetKey?portfolio.amounts[detail.assetKey]||0:result.total;
  const affectedRisk=asset?Math.max(0,-scenarioChange(amount,asset,2,month)):result.monthLoss;
  const [checked,setChecked]=useState<number[]>([]);
  const date=feedEventDate(event.daysAgo);
  const formattedDate=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
  const time=event.date.match(/\d{2}:\d{2}/)?.[0];
  const status=event.quarantine?'bad':event.badge==='Первоисточник'?'good':'neutral';
  const assetHref=detail.assetKey?appHref({page:'asset',key:detail.assetKey}):null;
  return <div className="news-detail-page feed-detail-page">
    <section className="news-detail-hero">
      <div className="news-detail-hero-top"><div className="news-detail-asset"><span className="position-icon">{asset?symbol(asset):<span className="symbol bond">ЦБ</span>}</span><div><strong>{asset?.name||'Банк России'}</strong><small>{asset?`${asset.kind} · ${asset.ticker}`:'Денежно-кредитная политика'}</small></div></div><div className="news-detail-meta"><time dateTime={date}>{icon('calendar')}{formattedDate}{time?` · ${time}`:''}</time><span className={'news-detail-status '+status}>{event.badge}</span></div></div>
      <h1>{event.title}</h1><p>{detail.description}</p>
      <div className="news-facts">{detail.facts.map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    </section>
    <section className="news-detail-impact" aria-labelledby="feed-impact-heading"><h2 id="feed-impact-heading">Влияние на портфель</h2>
      <div className="news-metrics"><div><span>{asset?'Затронутая позиция':'Стоимость портфеля'}</span><strong>{money(amount)}</strong><small>{percent(amount/result.total*100)} портфеля</small></div><div><span>{asset?'Сценарный убыток позиции (1 мес.)':'Сценарный убыток портфеля (1 мес.)'}</span><strong className="negative">{money(-affectedRisk)}</strong><small>{percent(amount?-affectedRisk/amount*100:0)}</small></div><div title={p10Explanation}><span>Изменение P10 из-за события</span><strong>{event.quarantine?'Не учитывается':'Не рассчитано'}</strong><small>Текущий P10: {money(-result.monthLoss)}</small></div></div>
      <p className="news-impact-note">Показатели рассчитаны по заданным параметрам портфеля, а не по новым рыночным данным.</p>
      <div className="news-impact-body"><p>{detail.impact}</p><div className="news-chain" aria-label="Механизм влияния">{detail.chain.map((step,i)=><div key={step}>{i>0&&<span className="news-chain-arrow" aria-hidden="true">{icon('arrow')}</span>}<span>{step}</span></div>)}</div></div>
    </section>
    <div className="news-detail-columns">
      <section className="news-detail-section"><h2>Влияние на цели</h2><div className="news-goals">{detail.goals.map(goal=><article key={goal.name}><div><h3>{goal.name}</h3><span className={'news-detail-status '+goal.tone}>{goal.status}</span></div><p>{goal.description}</p></article>)}</div></section>
      <section className="news-detail-section"><div className="news-heading-row"><h2>Что проверить</h2><span className="feed-count" aria-label={`Проверено ${checked.length} из ${detail.checks.length}`}>{checked.length}/{detail.checks.length}</span></div><div className="news-checklist">{detail.checks.map((check,i)=><label key={check}><input type="checkbox" checked={checked.includes(i)} onChange={event=>{const value=event.currentTarget.checked;setChecked(old=>value?[...old,i]:old.filter(n=>n!==i));}}/><span>{check}</span></label>)}</div></section>
      <section className="news-detail-section"><h2>Что пока неизвестно</h2><div className="news-uncertainty">{icon('warning')}<p title={detail.unknown.includes("P10")?p10Explanation:undefined}>{detail.unknown}</p></div></section>
      <section className="news-detail-section"><h2>Источник события</h2><div className="news-source-card">{icon('source')}<div><strong>{event.source}</strong><small>{event.quarantine?'Сообщение без подтверждения.':'Источник указан в модели; документ публикации не подключён.'}</small>{event.why&&<p>{event.why}</p>}{assetHref&&<a href={assetHref} className="text-button">Данные в карточке бумаги {icon('arrow')}</a>}</div></div></section>
    </div>
    <div className="news-detail-actions">{assetHref&&<a className="button" href={assetHref}>Открыть карточку бумаги {icon('arrow')}</a>}<a className={assetHref?'button secondary':'button'} href={appHref({page:'feed'})}>Вернуться в ленту</a></div>
  </div>;
}
