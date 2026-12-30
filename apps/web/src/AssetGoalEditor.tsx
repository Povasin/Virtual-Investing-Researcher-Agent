import {useRef,useState,type FormEvent} from 'react';
import {money} from './model';
import {formatGoalStatus,type PositionGoal,type PositionGoalDetails} from './positionGoals';
import {icon,pill} from './ui';

const suggestions=['Дивиденды','Рост капитала','Сохранение капитала','Покупка по целевой цене'];
const emptyDetails={horizon:'',expectedAnnualReturn:'',maxDrawdown:'',reason:'',reviewConditions:'',notes:''};
type GoalDraft=typeof emptyDetails;

function draftFrom(details:PositionGoalDetails|undefined):GoalDraft {
  return {...emptyDetails,...details,expectedAnnualReturn:details?.expectedAnnualReturn?.toString()??'',maxDrawdown:details?.maxDrawdown?.toString()??''};
}

export function AssetGoalEditor({price,goal,onChange}:{price:number;goal?:PositionGoal;onChange:(goal:PositionGoal|undefined)=>boolean}){
  const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
  const [title,setTitle]=useState('');
  const [details,setDetails]=useState<GoalDraft>(emptyDetails);
  const [error,setError]=useState('');
  const currentStatus=goal?formatGoalStatus(goal,price):null;
  function updateDetail(key:keyof GoalDraft,value:string){setDetails(current=>({...current,[key]:value}));setError('');}
  function open(){
    setTitle(goal?.title??'');
    setDetails(draftFrom(goal?.details));
    setError('');dialog.current?.showModal();
  }
  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const name=title.trim();
    if(!name){setError('Введите название цели.');return;}
    const annual=details.expectedAnnualReturn.trim()===''?undefined:Number(details.expectedAnnualReturn);
    const drawdown=details.maxDrawdown.trim()===''?undefined:Number(details.maxDrawdown);
    if(annual!==undefined&&!Number.isFinite(annual)){setError('Укажите корректную ожидаемую доходность.');return;}
    if(drawdown!==undefined&&(!Number.isFinite(drawdown)||drawdown<0||drawdown>100)){setError('Допустимая просадка должна быть от 0 до 100%.');return;}
    const savedDetails:PositionGoalDetails={horizon:details.horizon.trim(),expectedAnnualReturn:annual,maxDrawdown:drawdown,reason:details.reason.trim(),reviewConditions:details.reviewConditions.trim(),notes:details.notes.trim()};
    const next:PositionGoal=goal?{...goal,title:name,details:savedDetails}:{title:name,details:savedDetails,tracking:'manual',status:'active'};
    if(!onChange(next)){setError('Не удалось сохранить цель. Проверьте доступность локального хранилища.');return;}
    dialog.current?.close();
  }
  function remove(){
    if(!onChange(undefined)){setError('Не удалось удалить цель. Проверьте доступность локального хранилища.');return;}
    dialog.current?.close();
  }
  return <section className={'asset-goal-summary'+(goal?' has-goal':'')} aria-label="Инвестиционная цель">
    <div className="asset-goal-info" aria-live="polite">
      <span className="metric-name">Инвестиционная цель</span>
      <div className="asset-goal-value">{goal?<strong>{goal.title}</strong>:<strong className="asset-goal-unset">Цель не указана</strong>}</div>
      {goal?.tracking==='price'&&<small className="asset-goal-criterion">Цена {goal.direction==='gte'?'от':'до'} {money(goal.target)}</small>}
    </div>
    {currentStatus&&<div className="asset-goal-status" aria-live="polite">{pill(currentStatus.tone,currentStatus.label)}</div>}
    <button ref={trigger} className={goal?'asset-goal-edit':'button asset-goal-trigger'} type="button" aria-haspopup="dialog" aria-label={goal?'Изменить цель':undefined} title={goal?'Изменить цель':undefined} onClick={open}>{goal?icon('edit'):<>Добавить цель {icon('plus')}</>}</button>
    <dialog ref={dialog} className="asset-goal-dialog" aria-labelledby="asset-goal-title" onClose={()=>trigger.current?.focus()}>
      <div className="asset-goal-dialog-head">
        <h2 id="asset-goal-title">{goal?'Изменить цель':'Добавить цель'}</h2>
        <button className="feed-dialog-close" type="button" aria-label="Закрыть" onClick={()=>dialog.current?.close()}>×</button>
      </div>
      <form className="asset-goal-form" onSubmit={save}>
        <div className="asset-goal-targets">
          <div className="asset-goal-field"><label htmlFor="position-goal-name">Цель инвестирования</label><input id="position-goal-name" className="prompt-input" value={title} onChange={event=>setTitle(event.target.value)} maxLength={100} placeholder="Например, дивиденды" required list="position-goal-suggestions"/><datalist id="position-goal-suggestions">{suggestions.map(text=><option key={text} value={text}/>)}</datalist></div>
          <div className="asset-goal-field"><label htmlFor="position-goal-horizon">Горизонт инвестирования</label><input id="position-goal-horizon" className="prompt-input" value={details.horizon} onChange={event=>updateDetail('horizon',event.target.value)} maxLength={80} placeholder="Например, 3 года"/></div>
          <div className="asset-goal-field"><label htmlFor="position-goal-return">Ожидаемая доходность, % годовых</label><input id="position-goal-return" className="prompt-input" type="number" step="any" inputMode="decimal" value={details.expectedAnnualReturn} onChange={event=>updateDetail('expectedAnnualReturn',event.target.value)} placeholder="%"/></div>
          <div className="asset-goal-field"><label htmlFor="position-goal-drawdown">Допустимая просадка, %</label><input id="position-goal-drawdown" className="prompt-input" type="number" min="0" max="100" step="any" inputMode="decimal" value={details.maxDrawdown} onChange={event=>updateDetail('maxDrawdown',event.target.value)} placeholder="%"/></div>
        </div>
        <div className="asset-goal-thesis">
          <div className="asset-goal-field"><label htmlFor="position-goal-reason">Причина покупки</label><textarea id="position-goal-reason" className="prompt-input" value={details.reason} onChange={event=>updateDetail('reason',event.target.value)} maxLength={1000} rows={3} placeholder="Почему вы выбрали эту бумагу?"/></div>
          <div className="asset-goal-field"><label htmlFor="position-goal-review">Условия пересмотра цели</label><textarea id="position-goal-review" className="prompt-input" value={details.reviewConditions} onChange={event=>updateDetail('reviewConditions',event.target.value)} maxLength={1000} rows={3} placeholder="При каких событиях ваша идея изменится?"/></div>
        </div>
        <div className="asset-goal-field"><label htmlFor="position-goal-notes">Дополнительно</label><textarea id="position-goal-notes" className="prompt-input" value={details.notes} onChange={event=>updateDetail('notes',event.target.value)} maxLength={1500} rows={3} placeholder="Другие условия, ожидания или важные для вас детали"/></div>
        {error&&<p className="asset-goal-error" role="alert">{error}</p>}
        <div className="asset-goal-dialog-actions">{goal&&<button type="button" className="asset-goal-delete" onClick={remove}>Удалить цель</button>}<button type="button" className="button secondary" onClick={()=>dialog.current?.close()}>Отмена</button><button type="submit" className="button">Сохранить</button></div>
      </form>
    </dialog>
  </section>;
}
