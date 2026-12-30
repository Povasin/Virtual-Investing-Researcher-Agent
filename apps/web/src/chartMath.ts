import { series,money,percent } from './model';
import archive from '../../../data/educational/portfolio-archive.json';
import type {AssetTimeline} from './assetHistory';

const tradingDates=Object.keys(archive.topup.closes).sort();
const dateFormatter=new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit',timeZone:'UTC'});
const fullDateFormatter=new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'});
export interface ChartOptions {kind:'portfolio'|'history'|'asset';values:number[];price:number;days:number;timeline?:AssetTimeline}
export interface ChartPoint { x:number;y:number;value:number;label:string }

type PlotCoordinate={x:number;y:number;value:number};
// The same bounded curve interpolation is used for portfolio and lab charts.
function traceSmoothLine(context:CanvasRenderingContext2D,coordinates:PlotCoordinate[]){
  coordinates.forEach((p,i)=>{
    if(i===0){context.moveTo(p.x,p.y);return;}
    const a=coordinates[i-1],prev=coordinates[Math.max(0,i-2)],next=coordinates[Math.min(coordinates.length-1,i+1)];
    const dx=(p.x-a.x)/3;
    const clampY=(value:number)=>Math.max(Math.min(a.y,p.y),Math.min(Math.max(a.y,p.y),value));
    context.bezierCurveTo(a.x+dx,clampY(a.y+(p.y-prev.y)/6),p.x-dx,clampY(p.y-(next.y-a.y)/6),p.x,p.y);
  });
}

export const formatLabReturn=(value:number)=>(value>0?'+':'')+value.toLocaleString('ru-RU',{maximumFractionDigits:1})+'%';

export function drawLabChart(canvas:HTMLCanvasElement,strategy:number[],benchmark:number[],dates:readonly string[]):ChartPoint[]{
  const width=canvas.clientWidth,height=canvas.clientHeight,ratio=window.devicePixelRatio||1;
  if(!width||!height)return [];
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  const ctx=canvas.getContext('2d');if(!ctx)return [];
  ctx.scale(ratio,ratio);
  const font=getComputedStyle(canvas).fontFamily;
  ctx.font=`12px ${font}`;
  const left=38,right=12,top=32,bottom=28;
  const plotWidth=Math.max(1,width-left-right),plotHeight=Math.max(1,height-top-bottom);
  const max=Math.max(20,Math.ceil(Math.max(...strategy,...benchmark)/5)*5);
  const min=Math.min(0,Math.floor(Math.min(...strategy,...benchmark)/5)*5);
  const y=(value:number)=>top+(max-value)*plotHeight/(max-min);
  ctx.textAlign='right';ctx.textBaseline='middle';
  for(let tick=min;tick<=max;tick+=5){
    const ordinate=y(tick);ctx.strokeStyle='#f0f0f1';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(left,ordinate);ctx.lineTo(width-right,ordinate);ctx.stroke();
    ctx.fillStyle='#596271';ctx.fillText(`${tick}%`,left-8,ordinate);
  }
  const times=dates.map(date=>new Date(date).getTime());
  const lastDate=dates.length-1,span=Math.max(1,times[lastDate]-times[0]);
  const x=(index:number)=>left+(times[index]-times[0])*plotWidth/span;
  const dateLabels=dates.map(date=>fullDateFormatter.format(new Date(date)));
  const dateLabelWidth=Math.max(...dateLabels.map(label=>ctx.measureText(label).width));
  const tickCount=Math.min(5,dates.length,Math.max(2,Math.floor(plotWidth/(dateLabelWidth+28))+1));
  const labelIndices=Array.from({length:tickCount},(_,i)=>Math.round(i*lastDate/Math.max(1,tickCount-1)));
  for(const index of labelIndices){ctx.textAlign=index===0?'left':index===lastDate?'right':'center';ctx.fillStyle='#596271';ctx.fillText(dateLabels[index],x(index),height-9);}
  const toPoints=(values:number[])=>values.map((value,i)=>({x:x(i),y:y(value),value}));
  const curves=[{name:'IMOEX',points:toPoints(benchmark),color:'#a7adb7',dash:[5,5]},{name:'Стратегия',points:toPoints(strategy),color:'#222a37',dash:[]}];
  for(const curve of curves){
    ctx.beginPath();ctx.strokeStyle=curve.color;ctx.lineWidth=curve.name==='Стратегия'?2.4:1.7;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(curve.dash);
    traceSmoothLine(ctx,curve.points);ctx.stroke();ctx.setLineDash([]);
  }
  const main=curves[1].points;
  ctx.font=`600 11px ${font}`;
  const labelWidth=Math.max(...strategy.map(value=>ctx.measureText(formatLabReturn(value)).width))+16;
  const marks=Math.min(main.length,7,Math.max(2,Math.floor(plotWidth/(labelWidth+15))+1));
  const selected=new Set(Array.from({length:marks},(_,i)=>Math.round(i*(main.length-1)/Math.max(1,marks-1))));
  for(const [i,p] of main.entries()){
    if(!selected.has(i))continue;
    const text=formatLabReturn(p.value),w=ctx.measureText(text).width+14;
    const bx=Math.max(left-4,Math.min(p.x-w/2,width-w-2));
    const nearby=main.filter(point=>point.x>=bx-6&&point.x<=bx+w+6);
    const by=Math.max(2,Math.min(p.y,...nearby.map(point=>point.y))-29),last=i===main.length-1;
    ctx.beginPath();ctx.roundRect(bx,by,w,20,5);ctx.fillStyle=last?'#ffdd2d':'#f4f4f5';ctx.fill();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#272a30';ctx.fillText(text,bx+w/2,by+10);
    ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fillStyle=last?'#ffdd2d':'#222a37';ctx.fill();
    if(last){ctx.strokeStyle='#222a37';ctx.lineWidth=1.5;ctx.stroke();}
  }
  return curves.flatMap(curve=>curve.points.map((point,i)=>({...point,label:`${curve.name} · ${dateLabels[i]}`})));
}

export function drawChart(canvas:HTMLCanvasElement,options:ChartOptions,hidden=new Set<number>()):ChartPoint[] {
  const ratio=window.devicePixelRatio||1;
  const width=canvas.clientWidth, height=canvas.clientHeight;
  if(!width||!height) return [];
  canvas.width=Math.round(width*ratio);
  canvas.height=Math.round(height*ratio);
  const context=canvas.getContext("2d");
  if(!context) return [];
  context.scale(ratio,ratio);
  const portfolio=options.kind==="portfolio";
  const history=options.kind==="history";
  const lines=history?[options.values]:options.values.map(delta=>{
    const endChange=portfolio?delta:options.price*delta/100;
    return Array.from({length:options.days+1},(_,day)=>options.price+endChange*day/options.days);
  });
  const timeline=history?options.timeline:undefined;
  const forecasts=timeline?.forecasts??[];
  const numbers=[...lines.flat(),...forecasts.map(point=>point.value)];
  const min=Math.min(...numbers),max=Math.max(...numbers);
  const targetStep=(max-min)/4||1;
  const unit=10**Math.floor(Math.log10(targetStep));
  const step=history?Math.max(1,Math.ceil(targetStep)):([1,2,5,10].find(scale=>scale>=targetStep/unit)??10)*unit;
  const floorTick=Math.floor((min-step*.2)/step);
  const ceilTick=Math.ceil((max+step*.15)/step);
  context.font="12px "+getComputedStyle(canvas).fontFamily;
  const labelWidth=Math.max(...Array.from({length:ceilTick-floorTick+1},(_,i)=>context.measureText(money((floorTick+i)*step)).width));
  const left=portfolio?67:Math.ceil(labelWidth)+12,right=history?18:12,top=history?36:12,bottom=25;
  const plotWidth=Math.max(1,width-left-right),plotHeight=height-top-bottom;
  const dates=history?(timeline?.prices.map(point=>point.date)??tradingDates.slice(-options.values.length)):[];
  const axisDates=[...new Set([...dates,...forecasts.map(point=>point.target)])].sort();
  const firstTime=Date.parse(axisDates[0]??''),lastTime=Date.parse(axisDates.at(-1)??'');
  const fractionAt=(date:string)=>(Date.parse(date)-firstTime)/Math.max(1,lastTime-firstTime);
  const xDate=(date:string)=>left+fractionAt(date)*plotWidth;
  const x=(i:number,count:number)=>timeline?xDate(dates[i]):left+i*plotWidth/Math.max(1,count-1);
  const y=(value:number)=>top+(ceilTick-value/step)*plotHeight/(ceilTick-floorTick);
  context.textAlign="right";
  context.textBaseline="middle";
  for(let tick=floorTick;tick<=ceilTick;tick++){
    const value=tick*step;
    const ordinate=y(value);
    context.strokeStyle=history?"#f1f1f2":"#e6eaf0";
    context.lineWidth=1;
    context.beginPath();context.moveTo(left,ordinate);context.lineTo(width-right,ordinate);context.stroke();
    context.fillStyle="#596271";
    const axisLabel=portfolio?(value/1000).toLocaleString("ru-RU")+" тыс.":money(value);
    context.fillText(axisLabel,left-8,ordinate);
  }
  const axisDays:Record<number,number[]>={1:[0,1],7:[0,3,7],21:[0,7,14,21],63:[0,21,42,63],126:[0,42,84,126]};
  const tickCount=Math.min(axisDates.length,Math.max(2,Math.min(timeline?6:5,Math.floor(plotWidth/75)+1)));
  const tickDates=Array.from({length:tickCount},(_,i)=>{
    const index=Math.round(i*(axisDates.length-1)/Math.max(1,tickCount-1));
    return axisDates[index];
  });
  const lastObserved=dates.at(-1);
  if(forecasts.length&&lastObserved&&!tickDates.includes(lastObserved)&&tickDates.length>2){
    // Keep the latest observed date readable between the history and future targets.
    const position=fractionAt(lastObserved)*plotWidth;
    if(position>46&&plotWidth-position>46){
      const nearest=tickDates.slice(1,-1).reduce((a,b)=>Math.abs(xDate(a)-xDate(lastObserved))<Math.abs(xDate(b)-xDate(lastObserved))?a:b);
      tickDates[tickDates.indexOf(nearest)]=lastObserved;
      tickDates.sort();
    }
  }
  const historyLabels:[number,string][]=tickDates.map(date=>[
    timeline?fractionAt(date):axisDates.indexOf(date)/Math.max(1,axisDates.length-1),dateFormatter.format(new Date(date))
  ]);
  const labels:[number,string][]=history?historyLabels:(axisDays[options.days]??[0,options.days]).map(day=>[
    day/options.days,day===0?"Сегодня":width<380&&day!==options.days?String(day):`${day}-й день`
  ]);
  context.fillStyle="#596271";
  labels.forEach(([fraction,label])=>{
    context.textAlign=fraction===0?"left":fraction===1?"right":"center";
    context.fillText(label,left+fraction*plotWidth,height-9);
  });
  const points:ChartPoint[]=[];
  if(forecasts.length){
    const coords=forecasts.map(point=>({x:xDate(point.target),y:y(point.value),value:point.value}));
    context.beginPath();context.strokeStyle='#ad3651';context.lineWidth=2;context.lineCap='round';context.lineJoin='round';
    context.setLineDash([6,5]);
    traceSmoothLine(context,coords);context.stroke();context.setLineDash([]);
    points.push(...coords.map((point,i)=>({...point,label:'P10 '+fullDateFormatter.format(new Date(forecasts[i].target))+' · расчёт '+fullDateFormatter.format(new Date(forecasts[i].issued))+' · '+percent(forecasts[i].rate,true)})));
  }
  lines.forEach((values,index)=>{
    if(hidden.has(index)) return;
    const style=history?{color:"#222a37",dash:[]}:series[index];
    const coordinates=values.map((value,i)=>({x:x(i,values.length),y:y(value),value}));
    context.beginPath();context.strokeStyle=style.color;context.lineWidth=history?2.3:2.6;
    context.setLineDash(style.dash);context.lineCap="round";context.lineJoin="round";
    if(history)traceSmoothLine(context,coordinates);
    else coordinates.forEach((p,i)=>i===0?context.moveTo(p.x,p.y):context.lineTo(p.x,p.y));
    context.stroke();context.setLineDash([]);
    const end=coordinates.at(-1)!;
    if(history){
      context.font="600 11px "+getComputedStyle(canvas).fontFamily;
      const badgeWidth=Math.max(...values.map(value=>context.measureText(money(value)).width))+16;
      const actualWidth=Math.max(1,end.x-coordinates[0].x);
      const marks=Math.min(coordinates.length,7,Math.max(2,Math.floor(actualWidth/(badgeWidth+10))+1));
      const selected=new Set(Array.from({length:marks},(_,i)=>Math.round(i*(coordinates.length-1)/Math.max(1,marks-1))));
      coordinates.forEach((p,i)=>{
        if(!selected.has(i))return;
        const label=money(p.value),w=context.measureText(label).width+14;
        const bx=Math.max(left-4,Math.min(p.x-w/2,width-w-2));
        const nearby=coordinates.filter(q=>q.x>=bx-6&&q.x<=bx+w+6);
        const by=Math.min(p.y,...nearby.map(q=>q.y))-30;
        context.beginPath();context.roundRect(bx,by,w,20,5);context.fillStyle=i===coordinates.length-1?"#ffdd2d":"#f4f4f5";context.fill();
        context.textAlign="center";context.textBaseline="middle";context.fillStyle="#272a30";context.fillText(label,bx+w/2,by+10);
        context.beginPath();context.arc(p.x,p.y,4.1,0,Math.PI*2);context.fillStyle=i===coordinates.length-1?"#ffdd2d":style.color;context.fill();
        if(i===coordinates.length-1){context.strokeStyle=style.color;context.lineWidth=1.5;context.stroke();}
      });
    }else{
      context.beginPath();context.arc(end.x,end.y,3.6,0,Math.PI*2);context.fillStyle=style.color;context.fill();
    }
    points.push(...coordinates.map((p,i)=>({...p,label:history?(timeline?'Цена · ':'')+fullDateFormatter.format(new Date(dates[i])):"name" in style?style.name:"Цена"})));
  });
  if(forecasts.length){
    const last=forecasts.at(-1)!,endX=xDate(last.target),endY=y(last.value);
    const font=getComputedStyle(canvas).fontFamily;
    context.fillStyle='#ad3651';context.beginPath();context.arc(endX,endY,4.2,0,Math.PI*2);context.fill();
    context.font=`600 11px ${font}`;context.textAlign='center';context.textBaseline='middle';
    const label='P10 '+money(last.value),w=context.measureText(label).width+14;
    const bx=Math.max(left-4,Math.min(endX-w/2,width-w-2)),by=Math.max(2,endY-29);
    context.beginPath();context.roundRect(bx,by,w,20,5);context.fillStyle='#f8e2e7';context.fill();
    context.fillStyle='#982e47';context.fillText(label,bx+w/2,by+10);
  }
  return points;
}


