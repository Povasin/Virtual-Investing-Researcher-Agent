import {assets,calculate,month,money,percent,stockLimit,sizes,type PortfolioMode} from './model';

export type ScenarioId='hold'|'reduce'|'vctr'|'replace';
export type Trade={key:string;side:'Покупка'|'Продажа';units:number;amount:number;fee:number};
export const scenarioIds:ScenarioId[]=['reduce','vctr','replace','hold'];
const feeRate=.0005;
export const riskPercent=(result:ReturnType<typeof calculate>)=>result.monthLoss/result.total*100;
export function assistantScenario(base:PortfolioMode,id:ScenarioId){
  const amounts={...base.amounts};let cash=base.cash;
  const trades:Trade[]=[];
  const transact=(key:string,side:Trade['side'],units:number)=>{
    if(units<=0)return;
    const amount=sizes(units*assets[key].price),fee=sizes(amount*feeRate);
    amounts[key]=sizes((amounts[key]||0)+(side==='Покупка'?amount:-amount));
    cash=sizes(cash+(side==='Покупка'?-amount:amount)-fee);
    trades.push({key,side,units,amount,fee});
  };
  const saleUnits=Math.floor((amounts.A||0)/assets.A.price);
  if(id==='reduce')transact('A','Продажа',Math.floor(saleUnits/2));
  if(id==='replace'){
    transact('A','Продажа',saleUnits);
    const proceeds=Math.max(0,cash-base.cash);
    transact('B','Покупка',Math.floor(proceeds/(assets.B.price*(1+feeRate))));
  }
  if(id==='vctr')transact('B','Покупка',Math.floor(cash/(assets.B.price*(1+feeRate))));
  const titles={hold:'Оставить без изменений',reduce:'Сократить СеверТех вдвое',vctr:'Купить Вектор на свободные деньги',replace:'Заменить СеверТех на Вектор'};
  const reasons={hold:'Без сделок и комиссий; текущие риски сохраняются.',reduce:'Часть позиции переходит в деньги, снижая зависимость от СеверТеха.',vctr:'Свободные деньги переходят в акции, увеличивая долю Вектора.',replace:'Снижается зависимость от СеверТеха, но растёт концентрация в Векторе.'};
  const result=calculate(amounts,cash,month);
  const fees=sizes(trades.reduce((sum,t)=>sum+t.fee,0));
  const limits=[...(result.share>=45?['Концентрация ≥ 45%']:[]),...(riskPercent(result)>=10?['Риск ≥ 10%']:[]),...(result.stockShare>=stockLimit?['Доля акций ≥ 70%']:[])];
  return {id,title:titles[id],reason:reasons[id],amounts,cash,trades,fees,result,limits};
}
export type AssistantScenario=ReturnType<typeof assistantScenario>;
export type AssistantIntent={id:ScenarioId;stressKey:string;stressPct:number;answer:string;target?:number};
export const initialIntent:AssistantIntent={id:'reduce',stressKey:'A',stressPct:-10,answer:'Сравним сокращение позиции, покупку Вектора, замену бумаги и удержание с учётом лимитов портфеля.'};
export function resolveAssistantQuery(query:string,previous:AssistantIntent,base:PortfolioMode):AssistantIntent{
  const q=query.toLowerCase().replace(/ё/g,'е');
  let next={...previous};
  const assetKey=Object.keys(assets).find(k=>q.includes(assets[k].name.toLowerCase())||q.includes(assets[k].ticker.toLowerCase()));
  const parsed=q.match(/([+−-]?\s*\d+(?:[.,]\d+)?)\s*%/);
  const value=parsed?Number(parsed[1].replace(/\s/g,'').replace('−','-').replace(',','.')):undefined;
  let recognized=true;
  if(/lqdt|лкдт/.test(q))return {...previous,answer:'Для LQDT в текущей модели нет цены и сценарных параметров, поэтому расчёт этой сделки недоступен. Можно сравнить позиции портфеля и свободные деньги.'};
  if(/паден|упад|снизится|выраст|рост цен|стресс|а если|повысится/.test(q)&&value!==undefined){
    if(Math.abs(value)>100)return {...previous,answer:'Для изменения цены укажите значение от −100% до +100%.'};
    next={...next,stressKey:assetKey||next.stressKey,stressPct:/паден|упад|снизится/.test(q)?-Math.abs(value):/а если/.test(q)&&!/[+−-]\s*\d/.test(q)&&next.stressPct<0?-Math.abs(value):value};
    const amount=base.amounts[next.stressKey]||0,delta=sizes(amount*next.stressPct/100);
    return {...next,answer:`При изменении цены «${assets[next.stressKey].name}» на ${percent(next.stressPct,true)} стоимость текущей позиции изменится на ${money(delta,true)}, а всего портфеля — до ${money(calculate(base.amounts,base.cash).total+delta)} при неизменных остальных ценах.`};
  }
  if((/сократ/.test(q)&&value!==undefined&&value!==50)||(/куп|замен|перелож/.test(q)&&/\d\s*(руб|₽|шт|лот|тыс|%)/.test(q)))return {...previous,answer:'Произвольные объёмы сделок пока не поддерживаются. Доступны сокращение СеверТеха вдвое, покупка Вектора на свободные деньги, полная замена и удержание.'};
  if(/замен|перелож/.test(q)&&(/вектор|vctr/.test(q)||!assetKey))next.id='replace';
  else if(/куп|докуп/.test(q)&&assetKey==='B')next.id='vctr';
  else if(/без измен|остав|держать/.test(q))next.id='hold';
  else if(/сократ|снизить риск|уменьшить риск|риски портфеля/.test(q)&&(!assetKey||assetKey==='A'))next.id='reduce';
  else if(/почему|объясни|сравни|цели|риски|комисси|лимит/.test(q)){}
  else recognized=false;
  if(!recognized)return {...previous,answer:'Этот запрос пока не поддерживается расчётной моделью. Попробуйте сократить СеверТех, купить Вектор, сравнить текущие варианты или задать изменение цены в процентах.'};
  if(/риск.*(?:ниже|до|меньше)/.test(q)&&value!==undefined&&value>=0&&value<=100)next.target=value;
  else if(next.id!==previous.id)next.target=undefined;
  const s=assistantScenario(base,next.id),before=calculate(base.amounts,base.cash),risk=riskPercent(s.result);
  const target=next.target!==undefined?` Целевой риск ${percent(next.target)}: ${risk<next.target?'условие выполнено':'условие не выполнено'}.`:'';
  if(/комисси/.test(q))return {...next,answer:`В варианте «${s.title}» комиссия составляет ${money(s.fees)} при ставке 0,05% за операцию. Остаток свободных денег — ${money(s.cash)}.`};
  if(/цел[ьи]|дивиденд/.test(q)&&!/куп|замен|сократ/.test(q))return {...next,answer:`По цели «Сохранение капитала» сценарный убыток составит ${money(s.result.monthLoss)}. ${s.limits.length?'Ограничения: '+s.limits.join(', ')+'.':'Установленные лимиты соблюдены.'} По цели «Дивиденды» данных о будущих выплатах нет; сохранение дохода требует отдельной проверки.`};
  return {...next,answer:`${s.reason} Месячный сценарный убыток: ${money(before.monthLoss)} → ${money(s.result.monthLoss)} (${percent(risk)}). ${s.limits.length?'Ограничения: '+s.limits.join(', ')+'.':'Установленные лимиты соблюдены.'}${target}`};
}
