import type {FeedEventId} from './model';
export type LabPresetId='momentum'|'div';
export type DemoLabState={scenario:LabPresetId;hypothesis:string;universe:string;entryRule:string;exitRule:string;commission:string;ret:string;drawdown:string;sharpe:string;trades:string;curve:number[];dates:readonly string[]};
export type LabState=DemoLabState|{scenario:'custom';hypothesis:string};

// Illustration values only: these curves do not come from market simulations.
const labDemoDates=['2024-12-30','2025-03-30','2025-06-30','2025-09-30','2025-12-30','2026-03-30','2026-06-30','2026-09-30','2026-12-30'] as const;
export const labPresets:Record<LabPresetId,DemoLabState>={
  momentum:{
    scenario:'momentum',
    hypothesis:"Покупать ликвидные акции MOEX после снижения на 5% за неделю, если по ним нет красных раскрытий на e-disclosure, и держать 21 торговую сессию.",
    universe:"Топ-15 ликвидных акций Мосбиржи",
    entryRule:"Просадка ≥ 5% за 5 дней, без красных раскрытий",
    exitRule:"21 торговая сессия или стоп −8%",
    commission:"0,05% за сделку",ret:"+18,4%",drawdown:"−7,2%",sharpe:"1,42",trades:"24 сделки",
    curve:[0,2.4,6.1,4.8,11.3,10.2,15.7,17.1,18.4],dates:labDemoDates
  },
  div:{
    scenario:'div',
    hypothesis:"Покупать акции с подтверждёнными дивидендами за 30 дней до отсечки при долговой нагрузке ниже 2.0x EBITDA",
    universe:"Топ-15 ликвидных акций Мосбиржи",
    entryRule:"Дивдоходность ≥ 10% + Долг/EBITDA ≤ 2,0×",
    exitRule:"За 2 дня до отсечки или стоп −6%",
    commission:"0,05% за сделку",ret:"+14,8%",drawdown:"−5,1%",sharpe:"1,65",trades:"18 сделок",
    curve:[0,1.8,3.9,3.2,7.7,8.6,11.6,12.9,14.8],dates:labDemoDates
  }
};
export const labBenchmarkCurve=[0,1.3,2.2,1.5,4.7,4.2,6.6,7.2,9.1];
export const initialLabState:LabState={...labPresets.momentum,hypothesis:''};
export function getLabStateForHypothesis(hypothesis:string):LabState {
  return Object.values(labPresets).find(preset=>preset.hypothesis===hypothesis)||{scenario:'custom',hypothesis};
}

export const initialFeedState = {
  tab: "all",
  dateRange: {start:"",end:""},
  rules: [
    "Отмена или снижение дивидендов по моим акциям",
    "Рост долга под плавающую ставку в сносках МСФО",
    "Решения ЦБ РФ по ключевой ставке"
  ]
};
export type FeedDateRange=typeof initialFeedState.dateRange;
// The demonstration events are relative to the current Moscow calendar day.
export function feedEventDate(daysAgo=0){
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const date=new Date(today+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()-daysAgo);
  return date.toISOString().slice(0,10);
}
export type FeedEvent={id:FeedEventId;daysAgo:number;badge:string;source:string;date:string;title:string;ticker:string;ruleIdx:number;matched:boolean;why:string;summary:string;quarantine?:boolean};
export const feedEvents:FeedEvent[] = [
  { id:"e1", daysAgo:0, badge:"Первоисточник", source:"e-disclosure.ru", date:"Сегодня, 11:20", title:"СеверТех: рефинансирование части долга по плавающей ставке", ticker:"SVTX", ruleIdx:1, matched:true,
    why:"В тексте раскрытия и примечании МСФО указан переход части обязательств на плавающую ставку при падении FCF на 11%.",
    summary:"Рост стоимости обслуживания долга напрямую влияет на цель «Сохранение капитала» и усиливает месячный риск позиции." },
  { id:"e2", daysAgo:1, badge:"Первоисточник", source:"cbr.ru", date:"Вчера, 13:30", title:"Банк России сохранил жёсткий сигнал по ключевой ставке", ticker:"Портфель", ruleIdx:2, matched:true,
    why:"Прямое официальное заявление ЦБ РФ по ключевой ставке — затрагивает эмитентов с плавающим долгом.",
    summary:"Высокая ставка сохраняет привлекательность фондов денежного рынка (LQDT) и давит на закредитованные компании." },
  { id:"e3", daysAgo:2, badge:"Деловые СМИ", source:"Интерфакс", date:"2 дня назад", title:"Вектор: свободный денежный поток вырос на 4% г/г", ticker:"VCTR", ruleIdx:0, matched:false,
    why:"",
    summary:"Позитивная динамика выручки (+5%) и низкая долговая нагрузка (1,2× Чистый долг / EBITDA) поддерживают дивидендный профиль." },
  { id:"e4", daysAgo:0, badge:"Не учитывается", source:"Telegram-канал «Инсайд Рынка»", date:"Сегодня, 14:05", title:"Слух: СеверТех якобы готовит допэмиссию на 20%", ticker:"SVTX", ruleIdx:-1, matched:false, quarantine:true,
    why:"Отсеяно в шум: анонимный канал без подтверждения на e-disclosure.ru или в деловых СМИ.",
    summary:"Сообщение не влияет на светофор и расчёт риска P10 до появления официального раскрытия." }
];

// By default show the current month through today, extending the start if an
// available demonstration event falls in the preceding month.
export function feedDefaultDateRange():FeedDateRange {
  const end=feedEventDate();
  const start=[end.slice(0,7)+'-01',...feedEvents.map(event=>feedEventDate(event.daysAgo))].sort()[0];
  return {start,end};
}



export type FeedState = typeof initialFeedState;
