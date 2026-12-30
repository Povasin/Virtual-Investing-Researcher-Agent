import archive from '../../../data/educational/asset-p10-archive.json' with {type:'json'};

export interface PriceObservation { date:string; value:number }
export interface P10Snapshot { issued:string; target:string; rate:number; value:number }
export interface AssetTimeline { prices:PriceObservation[]; forecasts:P10Snapshot[] }

export function assetTimeline(key:string,days:number,showP10:boolean):AssetTimeline {
  const asset=archive[key as keyof typeof archive];
  if(!asset)return {prices:[],forecasts:[]};
  const prices=asset.prices.slice(-Math.max(2,days+1)).map(([date,value])=>({date:String(date),value:Number(value)}));
  const first=prices[0].date,last=prices.at(-1)!.date;
  const forecasts=showP10?asset.p10
    .map(([issued,target,rate,value])=>({issued:String(issued),target:String(target),rate:Number(rate),value:Number(value)}))
    .filter(point=>point.target>=first&&point.issued<=last):[];
  return {prices,forecasts};
}
