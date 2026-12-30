import {p10Explanation} from './riskHelp';
import {assets,calculate,modes,month,money,percent,scenarioChange,type FeedEventId} from './model';
import {feedEvents,feedEventDate} from './researchData';
import {portfolioNews,type NewsTone} from './portfolioNews';
import {appHref} from './navigation';
import {NewsDetailLayout} from './NewsDetailLayout';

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
  const date=feedEventDate(event.daysAgo);
  const formattedDate=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
  const time=event.date.match(/\d{2}:\d{2}/)?.[0];
  const tone=event.quarantine?'neutral':'warn';
  const assetHref=detail.assetKey?appHref({page:'asset',key:detail.assetKey}):undefined;
  return <NewsDetailLayout {...detail} feed asset={asset} assetHref={assetHref} title={event.title} date={date}
    dateLabel={formattedDate+(time?' · '+time:'')} status={event.quarantine?'Не подтверждено':'Требует внимания'} tone={tone} sourceBadge={event.quarantine?'Слух':event.badge}
    branches={id==='e1'?['Риск сокращения дивидендов','Риск снижения цены']:undefined}
    source={event.source} sourceNote={event.quarantine?'Сообщение без подтверждения.':'Источник указан в модели; документ публикации не подключён.'} sourceReason={event.why}
    metrics={<><div><span>{asset?'Затронутая позиция':'Стоимость портфеля'}</span><strong>{money(amount)}</strong><small>{percent(amount/result.total*100)} портфеля</small></div><div title="Убыток по заданным параметрам месячного сценария; отдельный эффект события не рассчитан."><span>{asset?'Сценарный убыток позиции (1 мес.)':'Сценарный убыток портфеля (1 мес.)'}</span><strong className="negative">{money(-affectedRisk)}</strong><small>{percent(amount?-affectedRisk/amount*100:0)}</small></div>{asset&&!event.quarantine?<div title={p10Explanation+" Доля убытка позиции в общем сценарном убытке; влияние события отдельно не рассчитано."}><span>Вклад позиции в риск портфеля</span><strong>{result.monthLoss>0?percent(affectedRisk/result.monthLoss*100):"—"}</strong><small>Доля общего сценарного убытка</small></div>:<div title={p10Explanation}><span>Изменение P10 из-за события</span><strong>{event.quarantine?'Не учитывается':'Не рассчитано'}</strong><small>Текущий P10: {money(-result.monthLoss)}</small></div>}</>}/>;
}
