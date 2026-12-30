import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assets,calculate,choices,horizons,modes,parseRoute,parseLegacyRoute,routePath,staticRoutePaths,portfolioHistorySeries,projectedAmounts,scenarioContributions,scenarioRate} from '../src/model.ts';

test('preserves the original monthly portfolio and top-up scenarios',()=>{
  const base=calculate(modes.topup.amounts,modes.topup.cash,horizons[21]);
  assert.equal(base.total,100000);
  assert.deepEqual(base.changes,[5596,2126,-7244]);
  const {sorted,preferred}=choices('topup',horizons[21]);
  assert.equal(preferred.id,'add');
  assert.deepEqual(sorted.find(x=>x.id==='add').changes,[6796,2526,-9044]);
  assert.equal(sorted.find(x=>x.id==='alternative').share,32);
});

test('each horizon retains the monthly risk limit and contribution arithmetic',()=>{
  for(const period of Object.values(horizons)){
    const state=modes.topup;
    const result=calculate(state.amounts,state.cash,period);
    assert.equal(result.monthLoss,7244);
    for(let i=0;i<3;i++){
      const rows=scenarioContributions(state.amounts,i,period);
      assert.ok(Math.abs(rows.reduce((sum,row)=>sum+row[3],0)-result.changes[i])<0.011);
    }
    assert.ok(scenarioRate(assets.A,2,period)>=-100);
  }
  assert.equal(portfolioHistorySeries(modes.topup.amounts,modes.topup.cash).at(-1),100000);
});

test('portfolio horizon projects baseline allocation without changing current holdings',()=>{
  const {amounts,cash}=modes.topup;
  const initial={...amounts};
  assert.deepEqual(projectedAmounts(amounts,horizons[21]),{A:31200,B:22660,O1:21147,O2:17119});
  const monthly=calculate(projectedAmounts(amounts,horizons[21]),cash);
  const quarterly=calculate(projectedAmounts(amounts,horizons[63]),cash);
  assert.equal(monthly.total,102126);
  assert.equal(quarterly.total,106378);
  assert.ok(quarterly.share>monthly.share);
  assert.ok(quarterly.stockShare>monthly.stockShare);
  assert.deepEqual(amounts,initial);
  assert.equal(calculate(amounts,cash,horizons[63]).loss,21732);
  assert.equal(calculate(amounts,cash,horizons[126]).loss,41064);
});

test('canonical paths round trip and preserve meaningful state',()=>{
  const cases=[
    ['/portfolio/',{page:'portfolio',mode:'topup',days:'21'}],
    ['/instruments/svtx/?days=7&tab=scenarios',{page:'asset',key:'A',mode:'topup',days:'7',tab:'scenarios'}],
    ['/instruments/svtx/risk/?mode=review&days=7',{page:'asset-risk',key:'A',mode:'review',days:'7'}],
    ['/instruments/vctr/goal/?days=7&tab=scenarios',{page:'asset-goal',key:'B',mode:'topup',days:'7',tab:'scenarios'}],
    ['/compare/?mode=review&days=7&purpose=risk',{page:'compare',mode:'review',days:'7',reduceRisk:true}],
    ['/reports/reduce/?purpose=risk',{page:'report',mode:'topup',days:'21',optionId:'reduce',reduceRisk:true}],
    ['/reports/add/',{page:'report',mode:'topup',days:'21',optionId:'add',reduceRisk:false}],
    ['/news/debt/?mode=review&days=7',{page:'news',newsId:'debt',mode:'review',days:'7'}],
    ['/assistant/',{page:'assistant'}]
  ];
  for(const [path,route] of cases){assert.deepEqual(parseRoute(path),route); assert.equal(routePath(route),path);}
  for(const path of staticRoutePaths)assert.match(path,/^\/(?:[a-z0-9-]+\/)+$/);
  assert.equal(routePath(parseRoute('/portfolio?days=21&unused=x')),'/portfolio/');
  assert.equal(parseRoute('/instruments/missing/').page,'not-found');
  assert.equal(parseRoute('/instruments/missing/risk/').page,'not-found');
  assert.ok(staticRoutePaths.includes('/instruments/svtx/risk/'));
  assert.ok(staticRoutePaths.includes('/instruments/vctr/goal/'));
  assert.equal(parseRoute('/instruments/missing/goal/').page,'not-found');
  assert.equal(parseRoute('/news/missing/').page,'not-found');
  assert.equal(parseRoute('/reports/add/?purpose=risk').page,'not-found');
  assert.equal(parseRoute('/portfolio/extra').page,'not-found');
  assert.equal(parseRoute('/Portfolio/').page,'not-found');
});

test('legacy bookmarks migrate to clean paths without emitting fragments',()=>{
  assert.equal(routePath(parseLegacyRoute('#asset/A/scenarios')),'/instruments/svtx/?tab=scenarios');
  assert.equal(routePath(parseLegacyRoute('#compare/risk/topup/7')),'/compare/?days=7&purpose=risk');
  assert.equal(routePath(parseLegacyRoute('#report/topup/21/add')),'/reports/add/');
  assert.equal(parseLegacyRoute('#asset/missing').page,'not-found');
});

test('matching feed events open their original portfolio news detail',()=>{
  assert.equal(routePath(parseRoute('/feed/events/svtx-floating-debt/')),'/news/debt/');
  assert.equal(routePath(parseRoute('/feed/events/vctr-cash-flow/')),'/news/vector-report/');
  assert.equal(routePath(parseRoute('/feed/events/cbr-key-rate/')),'/feed/events/cbr-key-rate/');
  assert.equal(routePath(parseRoute('/feed/events/svtx-rumor/')),'/feed/events/svtx-rumor/');
});
