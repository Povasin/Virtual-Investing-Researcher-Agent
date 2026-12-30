export const goalStatuses={
  active:{label:'Сохраняется',tone:'good'},
  achieved:{label:'Достигнута',tone:'good'},
  attention:{label:'Требует внимания',tone:'warn'},
  violated:{label:'Цель нарушена',tone:'bad'},
  paused:{label:'Приостановлена',tone:'neutral'}
} as const;

export type GoalStatus=keyof typeof goalStatuses;
export type PositionGoalDetails={
  horizon?:string;
  expectedAnnualReturn?:number;
  maxDrawdown?:number;
  reason?:string;
  reviewConditions?:string;
  notes?:string;
};
export type PositionGoal=({details?:PositionGoalDetails}&(
  |{title:string;tracking:'manual';status:GoalStatus}
  |{title:string;tracking:'price';direction:'gte'|'lte';target:number}));
export type PositionGoals=Partial<Record<string,PositionGoal>>;
type StoragePort=Pick<Storage,'getItem'|'setItem'>;
const demoIdentity='investor@tbank.ru';
const demoGoalExamples:PositionGoals={
  A:{title:'Рост капитала',tracking:'manual',status:'violated'},
  B:{title:'Дивиденды',tracking:'manual',status:'attention'},
  O1:{title:'Сохранение капитала',tracking:'manual',status:'active'},
  O2:{title:'Сохранение капитала',tracking:'manual',status:'paused'}
};

export function goalStorageKey(identity:string){
  return 'vira_position_goals_v1:'+identity.trim().toLowerCase();
}

export function formatGoalStatus(goal:PositionGoal,price:number|undefined){
  if(goal.tracking==='manual')return goalStatuses[goal.status];
  if(typeof price!=='number'||!Number.isFinite(price)||price<=0)return {label:'Нет данных',tone:'neutral'} as const;
  const reached=goal.direction==='gte'?price>=goal.target:price<=goal.target;
  return goalStatuses[reached?'achieved':'active'];
}

function isGoal(value:unknown):value is PositionGoal {
  if(!value||typeof value!=='object')return false;
  const g=value as Record<string,unknown>;
  if(typeof g.title!=='string'||!g.title.trim()||g.title.length>100)return false;
  if(g.details!==undefined&&!isDetails(g.details))return false;
  if(g.tracking==='manual')return typeof g.status==='string'&&Object.hasOwn(goalStatuses,g.status);
  return g.tracking==='price'&&(g.direction==='gte'||g.direction==='lte')&&typeof g.target==='number'&&Number.isFinite(g.target)&&g.target>0;
}

function isDetails(value:unknown):value is PositionGoalDetails {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const d=value as Record<string,unknown>;
  for(const [key,limit] of Object.entries({horizon:80,reason:1000,reviewConditions:1000,notes:1500})){
    if(d[key]!==undefined&&(typeof d[key]!=='string'||(d[key] as string).length>limit))return false;
  }
  if(d.expectedAnnualReturn!==undefined&&(typeof d.expectedAnnualReturn!=='number'||!Number.isFinite(d.expectedAnnualReturn)))return false;
  if(d.maxDrawdown!==undefined&&(typeof d.maxDrawdown!=='number'||!Number.isFinite(d.maxDrawdown)||d.maxDrawdown<0||d.maxDrawdown>100))return false;
  return true;
}

export function loadPositionGoals(storage:StoragePort,identity:string,defaults:Partial<Record<string,string>>,assetKeys:readonly string[]):PositionGoals {
  const fallback:PositionGoals=Object.fromEntries(Object.entries(defaults).filter(([key,title])=>assetKeys.includes(key)&&title?.trim()).map(([key,title])=>[key,{title:title!,tracking:'manual',status:'active'}]));
  let goals=fallback;
  try{
    const raw=storage.getItem(goalStorageKey(identity));
    if(raw!==null){
      const data:unknown=JSON.parse(raw);
      if(data&&typeof data==='object'&&!Array.isArray(data))goals=Object.fromEntries(Object.entries(data).filter(([key,value])=>assetKeys.includes(key)&&isGoal(value)));
    }
    const exampleKey=goalStorageKey(identity)+':examples-v2';
    if(identity.trim().toLowerCase()===demoIdentity&&storage.getItem(exampleKey)!=='1'){
      const examples={...goals};
      for(const key of assetKeys){
        const preset=demoGoalExamples[key],existing=goals[key];
        if(!preset||preset.tracking!=='manual'||existing?.tracking==='price')continue;
        examples[key]=existing?{...existing,status:preset.status}:preset;
      }
      goals=examples;
      if(savePositionGoals(storage,identity,goals))storage.setItem(exampleKey,'1');
    }
  }catch{/* Preserve the last valid goals if local storage is unavailable. */}
  return goals;
}

export function savePositionGoals(storage:StoragePort,identity:string,goals:PositionGoals):boolean {
  try{storage.setItem(goalStorageKey(identity),JSON.stringify(goals));return true;}catch{return false;}
}
