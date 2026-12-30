import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assetTimeline} from '../src/assetHistory.ts';
import {assets,month,scenarioRate,sizes} from '../src/model.ts';

test('dated 21-session snapshots overlap prices and retain their original target dates',()=>{
  for(const [key,asset] of Object.entries(assets)){
    const history=assetTimeline(key,21,true);
    const priceDates=new Set(history.prices.map(point=>point.date));
    const last=history.forecasts.at(-1);
    assert.ok(history.forecasts.some(point=>priceDates.has(point.target)));
    assert.ok(last.target>history.prices.at(-1).date);
    assert.equal(last.issued,history.prices.at(-1).date);
    assert.equal(last.value,sizes(asset.price*(1+scenarioRate(asset,2,month)/100)));
    for(const point of history.forecasts){
      let tradingDays=0;
      const date=new Date(point.issued);
      while(date.toISOString().slice(0,10)<point.target){
        date.setUTCDate(date.getUTCDate()+1);
        if(date.getUTCDay()!==0&&date.getUTCDay()!==6)tradingDays++;
      }
      assert.equal(tradingDays,21);
    }
    const wide=assetTimeline(key,126,true);
    assert.equal(wide.prices.length,127);
    for(const point of history.forecasts)assert.deepEqual(wide.forecasts.find(p=>p.target===point.target),point);
    assert.deepEqual(assetTimeline(key,21,false).forecasts,[]);
  }
});
