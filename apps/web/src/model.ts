export interface Asset { name:string; ticker:string; kind:string; initials:string; style:string; price:number; returns:number[]; history:number[]; stats:string[][]; notes:string[]; events:string[][] }
export interface PortfolioMode { name:string; cash:number; amounts:Record<string,number>; goals?:Partial<Record<string,string>> }
export interface Horizon { days:number; label:string; term:string }
export type Decision = 'confirm' | 'reject';
export type AssetTab = 'history' | 'scenarios' | 'book';
export type NewsFilter = 'all' | 'direct' | 'indirect';
export type FeedTab = 'matched' | 'official' | 'quarantine';
export const series = [
  { name:"Оптимистичный", color:"#16744f", dash:[], css:"" },
  { name:"Базовый", color:"#4a8ec6", dash:[8,4], css:"dash" },
  { name:"Пессимистичный", color:"#ad3449", dash:[2,5], css:"dot" }
];
export const assets: Record<string, Asset> = {
  A:{ name:"СеверТех", ticker:"SVTX", kind:"Акция", initials:"СТ", style:"risk",
    price:300, returns:[12,4,-18], history:[260,264,262,267,265,270,268,274,273,280,275,283,277,291,286,292,287,296,289,299,294,300],
    stats:[["Выручка","↑ 8%"],["Чистый долг / EBITDA","3,1×"],["Свободный денежный поток","↓ 11%"]],
    notes:["Рост выручки поддерживает базовый сценарий.", "Рост расходов на обслуживание долга может ухудшить денежный поток."],
    events:[["Эмитент обновил условия финансирования","Прямая связь","Более высокая стоимость долга может увеличить процентные расходы.","СеверТех сообщает, что часть долга рефинансируется по плавающей ставке. В учебном сценарии рост ставки повышает расходы эмитента."],
      ["Поставщик повысил тариф на комплектующие","Косвенная связь","Компоненты поставщика используются в основном продукте СеверТеха.","Учебная выдержка из примечаний к отчёту описывает договор с поставщиком. Рост тарифа влияет на себестоимость при неизменной цене продажи."]]},
  B:{ name:"Вектор", ticker:"VCTR", kind:"Акция", initials:"В", style:"b",
    price:220, returns:[7,3,-7], history:[188,190,189,193,191,195,193,198,196,200,198,207,203,206,211,210,213,209,215,216,219,220],
    stats:[["Выручка","↑ 5%"],["Чистый долг / EBITDA","1,2×"],["Свободный денежный поток","↑ 4%"]],
    notes:["Долговая нагрузка ниже, чем у СеверТеха.", "Покупка на всю выручку от А повышает концентрацию."],
    events:[["Вектор опубликовал учебную отчётность","Прямая связь","Денежный поток вырос на 4% по учебным данным.","В этой версии учебного отчёта выручка выросла на 5%, а свободный денежный поток на 4%."]]},
  O1:{ name:"Город Финанс", ticker:"Выпуск 01", kind:"Облигация", initials:"ГФ", style:"bond",
    price:1000, returns:[1.2,.7,-.8], history:[978,980,979,982,981,984,983,986,986,988,986,992,991,995,992,990,994,998,996,998,999,1000],
    stats:[["Номинал","1 000 ₽"],["Тип купона","Фиксированный"],["Валюта","RUB"]],
    notes:["Фиксированный купон задан учебными условиями выпуска.", "При росте рыночных ставок цена может снизиться."],
    events:[["Обновлены параметры учебного выпуска","Прямая связь","В модели используется фиксированный купон.","Демонстрационный выпуск номинирован в рублях. Параметры заданы для проверки карточки инструмента."]]},
  O2:{ name:"Энергия", ticker:"Выпуск 02", kind:"Облигация", initials:"Э", style:"bond",
    price:1000, returns:[1.2,.7,-.8], history:[974,977,976,980,979,982,981,983,983,985,990,989,992,994,992,997,996,998,999,997,999,1000],
    stats:[["Номинал","1 000 ₽"],["Тип купона","Фиксированный"],["Валюта","RUB"]],
    notes:["Учебные параметры выпуска доступны.", "Данные стакана в этом снимке отсутствуют."],
    events:[["Доступны параметры учебного выпуска","Прямая связь","Стакан для этого снимка недоступен.","Карточка сохраняет параметры инструмента и условные сценарии. Снимок заявок отсутствует в учебном наборе."]]}
};
export const modes: Record<string, PortfolioMode> = {
  review:{ name:"Проверка портфеля", cash:0, amounts:{ A:30000,B:22000,O1:25000,O2:23000 }, goals:{B:"Дивиденды",O1:"Сохранение капитала",O2:"Сохранение капитала"} },
  topup:{ name:"Пополнение портфеля", cash:10000, amounts:{ A:30000,B:22000,O1:21000,O2:17000 }, goals:{B:"Дивиденды",O1:"Сохранение капитала",O2:"Сохранение капитала"} }
};

export const horizons: Record<string, Horizon> = {
  1:{days:1,label:"1D",term:"1 торговый день"},
  7:{days:7,label:"7D",term:"7 торговых дней"},
  21:{days:21,label:"1M",term:"21 торговый день"},
  63:{days:63,label:"3M",term:"63 торговых дня"},
  126:{days:126,label:"6M",term:"126 торговых дней"}
};

export const month=horizons[21];

export const money = (value:number, signed=false) => {
  const prefix = value < 0 ? "−" : signed && value > 0 ? "+" : "";
  return prefix + Math.abs(value).toLocaleString("ru-RU",{maximumFractionDigits:2}) + " ₽";
};
export const percent = (value:number, signed=false) => {
  const prefix = value < 0 ? "−" : signed && value > 0 ? "+" : "";
  return prefix + Math.abs(value).toLocaleString("ru-RU",{maximumFractionDigits:2}) + "%";
};
export const sizes = (value:number) => Math.round((value + Number.EPSILON)*100)/100;

export function scenarioRate(item:Asset,index:number,period:Horizon=month) {
  return Math.max(-100,item.returns[index]*period.days/month.days);
}

export function scenarioChange(amount:number,item:Asset,index:number,period:Horizon=month) {
  return sizes(amount*scenarioRate(item,index,period)/100);
}

export function projectedAmounts(amounts:Record<string,number>,period:Horizon,index=1):Record<string,number> {
  return Object.fromEntries(Object.entries(amounts).map(([key,amount])=>[key,sizes(amount+scenarioChange(amount,assets[key],index,period))]));
}

export const stockLimit = 70;

export function calculate(amounts:Record<string,number>, cash:number,horizon:Horizon=month) {
  const total = Object.values(amounts).reduce((sum,value)=>sum+value,cash);
  const stockAmount = Object.entries(amounts).reduce((sum,[key,amount])=>sum+(assets[key].kind==="Акция"?amount:0),0);
  const stockShare = stockAmount/total*100;
  const totalChange = (index:number,period:Horizon)=>sizes(Object.entries(amounts).reduce(
    (sum,[key,value])=>sum+scenarioChange(value,assets[key],index,period),0));
  const changes = series.map((_,index)=>totalChange(index,horizon));
  const share = Math.max(...Object.values(amounts))/total*100;
  const loss = Math.max(0,-changes[2]);
  const monthLoss = Math.max(0,-totalChange(2,month));
  const concentrationLimit=share>=45;
  const lossLimit=monthLoss/total>=.1;
  return {total,changes,share,stockAmount,stockShare,loss,monthLoss,concentrationLimit,lossLimit,limit:concentrationLimit||lossLimit};
}

export function portfolioHistorySeries(amounts:Record<string,number>, cash:number) {
  const len = assets.A.history.length;
  const out = [];
  for (let i = 0; i < len; i++) {
    let sum = cash;
    for (const [key, amount] of Object.entries(amounts)) {
      const item = assets[key];
      sum += amount * (item.history[i] / item.price);
    }
    out.push(sizes(sum));
  }
  return out;
}

export function choices(mode:string,horizon:Horizon,reduceRisk=false) {
  const state=modes[mode];
  const base={...state.amounts};
  const review=reduceRisk||mode==="review";
  const options=review ? [
    {id:"hold",title:"Держать СеверТех",amounts:base,cash:state.cash},
    {id:"sell",title:"Продать и оставить деньги",amounts:{...base,A:0},cash:state.cash+base.A},
    reduceRisk
      ? {id:"reduce",title:"Сократить СеверТех вдвое",amounts:{...base,A:base.A/2},cash:state.cash+base.A/2}
      : {id:"replace",title:"Заменить на Вектор",amounts:{...base,A:0,B:base.B+base.A},cash:state.cash}
  ] : [
    {id:"hold",title:"Оставить деньги",amounts:base,cash:state.cash},
    {id:"add",title:"Докупить СеверТех",amounts:{...base,A:base.A+state.cash},cash:0},
    {id:"alternative",title:"Купить Вектор",amounts:{...base,B:base.B+state.cash},cash:0}
  ];
  const calculated=options.map(option=>({...option,...calculate(option.amounts,option.cash,horizon)}));
  const baseline=calculated[0];
  const eligible=calculated.filter(option=>!option.limit && (option===baseline || (review?
    option.loss<baseline.loss || option.share<baseline.share : option.changes[1]>baseline.changes[1])));
  eligible.sort((a,b)=>review?a.loss-b.loss||a.share-b.share:b.changes[1]-a.changes[1]);
  return {baseline,preferred:eligible[0],sorted:[...eligible,...calculated.filter(option=>!eligible.includes(option))]};
}

export function scenarioContributions(amounts:Record<string,number>,index:number,horizon:Horizon):[string,number,number,number][] {
  return Object.entries(amounts).filter(([,amount])=>amount>0).map(([key,amount])=>{
    const item=assets[key];
    return [item.name,amount,scenarioRate(item,index,horizon),scenarioChange(amount,item,index,horizon)];
  });
}

export const instrumentSlugs:Record<string,string>={A:'svtx',B:'vctr',O1:'city-finance-01',O2:'energy-02'};
export const reportOptions=['hold','add','alternative','sell','replace','reduce'] as const;
export const newsIds=['debt','vector-report','city-finance-terms','liquidity'] as const;
export type NewsId=typeof newsIds[number];
export const feedEventSlugs={e1:'svtx-floating-debt',e2:'cbr-key-rate',e3:'vctr-cash-flow',e4:'svtx-rumor'} as const;
export type FeedEventId=keyof typeof feedEventSlugs;
export const feedEventNewsIds:Partial<Record<FeedEventId,NewsId>>={e1:'debt',e3:'vector-report'};
export function feedEventRoute(id:FeedEventId):Route{
  const newsId=feedEventNewsIds[id];
  return newsId?{page:'news',newsId}:{page:'feed-event',feedEventId:id};
}
const validReport=(id:string,mode:string,risk:boolean)=>
  (risk||mode==='review'?['hold','sell',risk?'reduce':'replace']:['hold','add','alternative']).includes(id);

/** Canonical application paths (relative to the deployment root). */
export function routePath(route:Route):string {
  let path:string;
  switch(route.page){
    case 'account': path='/account/';break;
    case 'asset': path=`/instruments/${instrumentSlugs[route.key!]}/`;break;
    case 'asset-goal': path=`/instruments/${instrumentSlugs[route.key!]}/goal/`;break;
    case 'asset-risk': path=`/instruments/${instrumentSlugs[route.key!]}/risk/`;break;
    case 'report': path=`/reports/${route.optionId}/`;break;
    case 'news': path=`/news/${route.newsId}/`;break;
    case 'feed-event': path=`/feed/events/${feedEventSlugs[route.feedEventId!]}/`;break;
    case 'not-found': return '/404/';
    default: path=`/${route.page}/`;
  }
  const query=new URLSearchParams();
  if(route.page==='account'&&route.key)query.set('section',route.key);
  if(['account','portfolio','asset','asset-risk','asset-goal','compare','report','news'].includes(route.page)){
    if(route.mode==='review')query.set('mode','review');
    if(route.days&&route.days!=='21'&&Object.hasOwn(horizons,route.days))query.set('days',route.days);
  }
  if((route.page==='asset'||route.page==='asset-goal')&&route.tab&&route.tab!=='history')query.set('tab',route.tab);
  if((route.page==='compare'||route.page==='report')&&route.reduceRisk)query.set('purpose','risk');
  return path+(query.size?'?'+query.toString():'');
}

export function parseRoute(url:string):Route {
  const [pathname,search='']=url.split('?');
  const path=pathname.replace(/\/$/,'');
  const query=new URLSearchParams(search);
  const mode=query.get('mode')==='review'?'review':'topup';
  const requestedDays=query.get('days')||'21';
  const days=Object.hasOwn(horizons,requestedDays)?requestedDays:'21';
  const reduceRisk=query.get('purpose')==='risk';
  const requestedTab=query.get('tab');
  const tab:AssetTab=requestedTab==='scenarios'||requestedTab==='book'?requestedTab:'history';
  if(path==='/account')return {page:'account',key:query.get('section')||undefined,mode,days};
  if(path===''||path==='/portfolio')return {page:'portfolio',mode,days};
  if(path==='/compare')return {page:'compare',mode,days,reduceRisk};
  if(path==='/assistant'||path==='/lab'||path==='/feed')return {page:path.slice(1) as 'assistant'|'lab'|'feed'};
  const event=path.match(/^\/feed\/events\/([a-z-]+)$/);
  if(event){const id=(Object.keys(feedEventSlugs) as FeedEventId[]).find(key=>feedEventSlugs[key]===event[1]);if(id){const route=feedEventRoute(id);return route.page==='news'?{...route,mode,days}:route;}}
  const news=path.match(/^\/news\/([a-z-]+)$/);
  if(news&&newsIds.includes(news[1] as NewsId))return {page:'news',newsId:news[1] as NewsId,mode,days};
  const instrumentGoal=path.match(/^\/instruments\/([a-z0-9-]+)\/goal$/);
  if(instrumentGoal){
    const key=Object.keys(instrumentSlugs).find(k=>instrumentSlugs[k]===instrumentGoal[1]);
    if(key)return {page:'asset-goal',key,mode,days,tab};
  }
  const instrumentRisk=path.match(/^\/instruments\/([a-z0-9-]+)\/risk$/);
  if(instrumentRisk){
    const key=Object.keys(instrumentSlugs).find(k=>instrumentSlugs[k]===instrumentRisk[1]);
    if(key)return {page:'asset-risk',key,mode,days};
  }
  const instrument=path.match(/^\/instruments\/([a-z0-9-]+)$/);
  if(instrument){
    const key=Object.keys(instrumentSlugs).find(k=>instrumentSlugs[k]===instrument[1]);
    if(key)return {page:'asset',key,mode,days,tab};
  }
  const report=path.match(/^\/reports\/([a-z-]+)$/);
  if(report&&validReport(report[1],mode,reduceRisk))return {page:'report',mode,days,optionId:report[1],reduceRisk};
  return {page:'not-found'};
}

/** Old bookmarks are accepted only at the boundary, then replaced with clean URLs. */
export function parseLegacyRoute(hash:string):Route {
  const [page,key,view,optionId,purpose]=hash.slice(1).split("/");
  if(page==="report" && Object.hasOwn(modes,key) && Object.hasOwn(horizons,view) && validReport(optionId,key,purpose==='risk')){
    return {page,mode:key,days:view,optionId,reduceRisk:purpose==="risk"};
  }
  if(page==="asset" && Object.hasOwn(assets,key)) return {page,key,tab:view==="scenarios"||view==='book'?view:"history"};
  if(page==="compare" && key==="risk" && Object.hasOwn(modes,view) && Object.hasOwn(horizons,optionId)){
    return {page,mode:view,days:optionId,reduceRisk:true};
  }
  if(page==="compare") return {page};
  if(page==="assistant" || page==="lab" || page==="feed") return {page};
  return page==='portfolio'?{page:'portfolio'}:{page:'not-found'};
}

// Every known route has a static entry point, including on GitHub Pages.
export const staticRoutePaths=['/account/','/portfolio/','/compare/','/assistant/','/lab/','/feed/',
  ...Object.values(instrumentSlugs).map(slug=>`/instruments/${slug}/`),
  ...Object.values(instrumentSlugs).map(slug=>`/instruments/${slug}/risk/`),
  ...Object.values(instrumentSlugs).map(slug=>`/instruments/${slug}/goal/`),
  ...reportOptions.map(id=>`/reports/${id}/`),...newsIds.map(id=>`/news/${id}/`),...Object.values(feedEventSlugs).map(slug=>`/feed/events/${slug}/`)];


export type Calculation=ReturnType<typeof calculate>;
export type Option=ReturnType<typeof choices>["sorted"][number];
export interface ViewState { mode:string; horizon:Horizon; tab:AssetTab; newsFilter:NewsFilter }
export interface Route {page:"account"|"portfolio"|"asset"|"asset-risk"|"asset-goal"|"compare"|"report"|"assistant"|"lab"|"feed"|"news"|"feed-event"|"not-found";key?:string;mode?:string;days?:string;tab?:AssetTab;optionId?:string;reduceRisk?:boolean;newsId?:NewsId;feedEventId?:FeedEventId}
