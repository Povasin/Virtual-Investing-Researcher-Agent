import type {Asset} from './model';
import {formatGoalStatus,goalStatuses,type PositionGoal} from './positionGoals';
import {money} from './model';
import {icon} from './ui';

export function GoalViolationCard({assetKey,item,goal,detailHref}:{assetKey:string;item:Asset;goal?:PositionGoal;detailHref:string}) {
  const status=goal?formatGoalStatus(goal,item.price):{label:'Нет цели',tone:'neutral'};
  const isSeverTech=assetKey==='A'&&goal?.title==='Рост капитала'&&status===goalStatuses.violated;
  const isVector=assetKey==='B'&&goal?.title==='Дивиденды'&&status===goalStatuses.attention;
  const title=status===goalStatuses.violated?'Причина нарушения цели':'Состояние цели';
  let label=status.label, value:string|undefined;
  if(goal?.tracking==='price'){label='Текущая цена';value=money(item.price);}
  else if(isSeverTech){label='Свободный денежный поток';value=item.stats[2][1].replace('↓ ','−');}
  else if(isVector){label='Выплаты требуют проверки';}
  else if(assetKey==='O1'&&goal?.title==='Сохранение капитала'&&status===goalStatuses.active){label='Фиксированный купон';}
  const glyph=status.tone==='bad'?'down':status.tone==='warn'?'warning':status.tone==='good'?'chart':'source';
  return <section className={'card feature goal-violation-card goal-state-card '+status.tone} aria-labelledby="asset-verdict-title">
    <h2 id="asset-verdict-title">{title}</h2>
    <div className="goal-violation-reason">
      <div className="goal-state-signal"><span className="goal-state-icon">{icon(glyph)}</span><strong>{label}</strong>{value&&<span className="goal-state-value">{value}</span>}</div>
      {isSeverTech&&<div className="goal-state-signal"><span className="goal-state-icon">{icon('branches')}</span><strong>{item.stats[1][0]}</strong><span className="goal-state-value">{item.stats[1][1]}</span></div>}
      {isVector&&<div className="goal-state-signal good"><span className="goal-state-icon">{icon('chart')}</span><strong>{item.stats[2][0]}</strong><span className="goal-state-value">{item.stats[2][1].replace('↑ ','+')}</span></div>}
      {goal?.tracking==='price'&&<div className="goal-state-signal"><span className="goal-state-icon">{icon('branches')}</span><strong>{goal.direction==='gte'?'Целевая цена от':'Целевая цена до'}</strong><span className="goal-state-value">{money(goal.target)}</span></div>}
    </div>
    {goal&&<a className="button" href={detailHref}>Подробнее</a>}
  </section>;
}
