import {p10Explanation} from './riskHelp';
import {HeroIllustration} from './HeroIllustration';
import {LabView} from './LabView';
import {useRef,useState} from 'react';
import { icon } from './ui';
import {appHref} from './navigation';
import { feedEvents,feedEventDate,type LabState,type FeedState } from './researchData';

function FeedRules({rules}:{rules:string[]}) {
  const dialogRef=useRef<HTMLDialogElement>(null);
  const [dialogOpen,setDialogOpen]=useState(false);
  const ruleItems=()=>rules.length?rules.map((rule,index)=><div className="feed-rule-item" role="listitem" key={rule}>
    <span className="feed-rule-symbol" aria-hidden="true"><span className="feed-rule-check">✓</span></span>
    <span className="feed-rule-text">{rule}</span>
    <button type="button" data-remove-rule={index} aria-label={`Удалить правило: ${rule}`}>×</button>
  </div>):<p className="feed-empty">Нет активных правил.</p>;
  return <aside className="feed-rules" aria-labelledby="feed-rules-title">
    <div className="feed-section-head"><h2 id="feed-rules-title">Мои правила</h2><span className="feed-count" aria-label={`Правил: ${rules.length}`}>{rules.length}</span></div>
    <section className="feed-rule-panel">
      <div className="feed-rule-list" role="list" aria-label="Активные правила" tabIndex={0}>{ruleItems()}</div>
      <button className="feed-all-rules-btn" type="button" aria-haspopup="dialog" onClick={()=>{setDialogOpen(true);dialogRef.current?.showModal();}}>Все правила {icon('arrow')}</button>
    </section>
    <dialog className="feed-rules-dialog" ref={dialogRef} aria-labelledby="all-rules-title" onClose={()=>setDialogOpen(false)}>
      <div className="feed-section-head"><h2 id="all-rules-title">Все правила</h2><button className="feed-dialog-close" type="button" aria-label="Закрыть список правил" onClick={()=>dialogRef.current?.close()}>×</button></div>
      {dialogOpen&&<div className="feed-rule-list feed-rule-list-full" role="list" aria-label="Все активные правила" tabIndex={0}>{ruleItems()}</div>}
    </dialog>
  </aside>;
}

function FeedEventCard({event:ev}:{event:typeof feedEvents[number]}) {
  const tone=ev.quarantine?'bad':ev.badge==='Первоисточник'?'good':'neutral';
  return <a className={'card feed-card'+(ev.quarantine?' feed-card-muted':'')} href={appHref({page:'feed-event',feedEventId:ev.id})} aria-label={`Открыть новость: ${ev.title}`}>
    <div className="feed-event-icon" aria-hidden="true"><span className={ev.quarantine?'feed-icon-muted':ev.ticker==='SVTX'?'feed-icon-yellow':ev.ticker==='VCTR'?'feed-icon-green':'feed-icon-neutral'}>{ev.quarantine?'?':ev.ticker==='SVTX'?'СТ':ev.ticker==='VCTR'?'В':'ЦБ'}</span></div>
    <div className="feed-event-content">
      <h3>{ev.title}</h3>
      <p className="feed-event-summary" title={ev.summary.includes("P10")?p10Explanation:undefined}>{ev.summary}</p>
    </div>
    <div className="feed-event-source"><strong>{icon('calendar')}<span>{ev.date}</span></strong><span>{icon('source')}<span>{ev.source}</span></span></div>
    <span className={`feed-event-status ${tone}`}><span className="feed-status-mark" aria-hidden="true">{tone==='good'?'✓':tone==='bad'?'!':'·'}</span><span>{ev.badge}</span>{icon('arrow')}</span>
  </a>;
}

export function ResearchView({page,labState,feedState,resetFeedFilters}:{page:string;labState:LabState;feedState:FeedState;resetFeedFilters:()=>void}) {
function feedPage() {
  const {start,end}=feedState.dateRange;
  const visible = feedEvents.filter(ev => {
    const date=feedEventDate(ev.daysAgo);
    if ((start&&date<start)||(end&&date>end)) return false;
    if (feedState.tab === "all") return true;
    if (feedState.tab === "quarantine") return Boolean(ev.quarantine);
    if (feedState.tab === "official") return !ev.quarantine;
    return !ev.quarantine && ev.matched;
  });
  const filters = [["all","Все"],["matched","Под мои правила"],["official","Официальные источники"],["quarantine","Шум и слухи"]] as const;
  return <>
    <div className="feed-dashboard-grid">
    <section className="feed-hero" aria-labelledby="feed-title">
      <div className="feed-hero-copy">
        <p className="feed-kicker">Санитар портфеля</p>
        <h1 id="feed-title">Персональная лента событий</h1>
        <p>Укажите, за чем следить — VIRA отберёт важные события и объяснит, почему они важны для вашего портфеля.</p>
          <form id="feed-rule-form" className="feed-rule-form">
            <label className="sr-only" htmlFor="feed-rule-input">За чем следить?</label>
            <input id="feed-rule-input" className="prompt-input" type="text" placeholder="Например, новые иски"/>
            <button type="submit" className="button">Добавить правило <span aria-hidden="true">+</span></button>
          </form>
      </div>
      <HeroIllustration className="feed-hero-art" name="feed-clean.png"/>
    </section>
      <FeedRules rules={feedState.rules}/>
      <section className="feed-stream" aria-labelledby="feed-events-title">
        <div className="feed-section-head"><h2 id="feed-events-title">События</h2><span className="feed-count" aria-label={`Событий: ${visible.length}`}>{visible.length}</span></div>
        <div className="feed-tabs" role="group" aria-label="Категории событий">
          {filters.map(([id,label])=><button type="button" key={id} data-feed-tab={id} aria-pressed={feedState.tab===id}>{label}</button>)}
        </div>
        <div className="feed-list">
          {visible.length ? visible.map(ev => <FeedEventCard key={ev.id} event={ev}/>) : <div className="feed-empty-state">
            <p role="status">{start?(feedState.tab==='all'?'Нет событий за выбранный период':'Нет событий за выбранный период в этой категории'):'Нет событий по выбранной категории'}</p>
            <button type="button" className="button" onClick={resetFeedFilters}>Сбросить фильтры</button>
          </div>}
        </div>
      </section>
    </div>
  </>;
}

return page==='lab'?<LabView labState={labState}/>:feedPage();
}
