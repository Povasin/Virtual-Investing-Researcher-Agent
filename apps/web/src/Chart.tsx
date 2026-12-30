import {p10Explanation} from './riskHelp';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {drawChart,type ChartPoint,type ChartOptions} from './chartMath';
import {money,percent,series,type Horizon} from './model';
import type {AssetTimeline} from './assetHistory';
import {css} from './ui';
export type ChartKind=ChartOptions['kind'];
export function ChartFrame({title,subtitle,values,kind,price,horizon,picker,timeline}:{title:string;subtitle:string;values:number[];kind:ChartKind;price:number;horizon:Horizon;picker:ReactNode;timeline?:AssetTimeline}) {
 const canvas=useRef<HTMLCanvasElement>(null),tip=useRef<HTMLSpanElement>(null),points=useRef<ChartPoint[]>([]);
 const [hidden,setHidden]=useState<Set<number>>(()=>new Set());
 const signature=JSON.stringify([title,kind,price,horizon.days,values,timeline]);
 const latestForecast=timeline?.forecasts.at(-1);
 const forecastDescription=latestForecast?'. P10 по фиксированным параметрам модели, горизонт 21 торговый день. Последнее значение '+money(latestForecast.value)+' на '+latestForecast.target+', расчёт от '+latestForecast.issued:'';
 useEffect(()=>setHidden(new Set()),[signature]);
 useEffect(()=>{
  if(!canvas.current)return;
  const element=canvas.current;
  const repaint=()=>{points.current=drawChart(element,{kind,values,price,days:kind==='history'?Math.min(horizon.days,values.length-1):horizon.days,timeline},hidden);if(tip.current)tip.current.hidden=true;};
  const observer=new ResizeObserver(repaint);observer.observe(element);repaint();return()=>observer.disconnect();
 },[signature,hidden]);
 return <section className="card chart-card"><div className="card-title"><div><h2>{title}</h2>{subtitle&&<p className="sub">{subtitle}</p>}</div>{kind!=='portfolio'&&picker}</div>
 {latestForecast&&<div className="asset-history-legend" aria-label="Линии графика"><span><i aria-hidden="true"/>Цена</span><span title={p10Explanation+' Значения рассчитаны по фиксированным параметрам модели.'}><i className="p10-line" aria-hidden="true"/>P10 по модели</span></div>}
 <div className="chart-holder"><canvas ref={canvas} id="chart" role="img" title={latestForecast?p10Explanation:kind==='history'?`Значения заданы в модели · доступно ${Math.min(horizon.days,values.length-1)} торговых дней`:undefined} aria-label={title+'. '+(kind==='history'?'Значения заданы в модели. Последняя цена '+money(values.at(-1)!)+forecastDescription:horizon.term+'. '+series.map((s,i)=>s.name+' '+(kind==='portfolio'?money(values[i],true):percent(values[i],true))).join(', '))}
 onPointerMove={event=>{const el=tip.current;if(!el)return;const rect=event.currentTarget.getBoundingClientRect();const px=event.clientX-rect.left,py=event.clientY-rect.top;const point=points.current.reduce<ChartPoint|null>((best,item)=>!best||Math.hypot(item.x-px,item.y-py)<Math.hypot(best.x-px,best.y-py)?item:best,null);if(!point||Math.hypot(point.x-px,point.y-py)>22){el.hidden=true;return;}el.textContent=point.label+' · '+money(point.value);el.hidden=false;el.style.left=Math.max(0,Math.min(point.x+10,rect.width-el.offsetWidth))+'px';el.style.top=Math.max(0,point.y-30)+'px';}}
 onPointerLeave={()=>{if(tip.current)tip.current.hidden=true;}}/><span ref={tip} id="chart-tip" className="chart-tooltip" hidden/></div>
 {kind!=='history'&&<div className="legend" aria-label="Сценарии графика">{series.map((item,index)=><button key={item.name} type="button" className="legend-btn" data-series={index} aria-pressed={!hidden.has(index)} onClick={()=>setHidden(old=>{const next=new Set(old);if(next.has(index))next.delete(index);else if(next.size<2)next.add(index);return next;})}><span className="legend-name"><i className={item.css} aria-hidden="true" style={css('--series:'+item.color)}/>{item.name}</span><strong>{kind==='portfolio'?money(values[index],true):percent(values[index],true)}</strong>{kind==='portfolio'&&<small>{percent(values[index]/price*100,true)}</small>}</button>)}</div>}</section>;
}
