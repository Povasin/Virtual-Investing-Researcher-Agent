import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formatGoalStatus,loadPositionGoals,savePositionGoals} from '../src/positionGoals.ts';

const storage=()=>{
  const map=new Map();
  return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};
};
const defaults={B:'Дивиденды'},keys=['A','B'];
test('goals persist for an account, deletion does not restore defaults, and accounts are isolated',()=>{
  const store=storage();
  const read=id=>loadPositionGoals(store,id,defaults,keys);
  assert.equal(read('first').A,undefined);
  assert.equal(read('first').B.title,'Дивиденды');
  const goal={title:'Рост капитала',tracking:'price',direction:'gte',target:350};
  assert.equal(savePositionGoals(store,'First',{A:goal}),true);
  assert.deepEqual(read('first'),{A:goal});
  assert.equal(read('second').A,undefined);
  assert.equal(read('second').B.title,'Дивиденды');
  assert.equal(savePositionGoals(store,'first',{}),true);
  assert.deepEqual(read('first'),{});
});
test('price goal is achieved only if the selected price condition is fulfilled',()=>{
  const high={title:'Рост капитала',tracking:'price',direction:'gte',target:350};
  assert.deepEqual(formatGoalStatus(high,300),{label:'Сохраняется',tone:'good'});
  assert.equal(formatGoalStatus(high,350).label,'Достигнута');
  assert.equal(formatGoalStatus(high,undefined).label,'Нет данных');
  const low={...high,direction:'lte',target:250};
  assert.equal(formatGoalStatus(low,250).label,'Достигнута');
  assert.equal(formatGoalStatus(low,300).label,'Сохраняется');
  assert.deepEqual(formatGoalStatus({title:'Дивиденды',tracking:'manual',status:'active'},300),{label:'Сохраняется',tone:'good'});
  assert.equal(formatGoalStatus({title:'Дивиденды',tracking:'manual',status:'paused'},300).label,'Приостановлена');
});
test('extended goal details persist while legacy goals remain readable',()=>{
  const store=storage();
  const details={horizon:'3 года',expectedAnnualReturn:12.5,maxDrawdown:15,reason:'Стабильные выплаты',reviewConditions:'Сокращение дивидендов',notes:'Мои условия'};
  const goal={title:'Дивиденды',tracking:'manual',status:'active',details};
  const legacy={title:'Рост капитала',tracking:'manual',status:'active'};
  assert.equal(savePositionGoals(store,'First',{A:goal,B:legacy}),true);
  assert.deepEqual(loadPositionGoals(store,'First',defaults,keys),{A:goal,B:legacy});
  assert.equal(savePositionGoals(store,'First',{A:{...goal,details:{...details,maxDrawdown:101}},B:legacy}),true);
  assert.deepEqual(loadPositionGoals(store,'First',defaults,keys),{B:legacy});
});
test('demo goals show contrasting statuses once and preserve subsequent changes',()=>{
  const store=storage(),identity='investor@tbank.ru',assetKeys=['A','B','O1','O2'];
  const existing={title:'Моя цель',tracking:'manual',status:'active',details:{notes:'Мои условия'}};
  savePositionGoals(store,identity,{A:existing});
  const goals=loadPositionGoals(store,identity,{},assetKeys);
  assert.deepEqual(Object.values(goals).map(goal=>goal.status),['violated','attention','active','paused']);
  assert.equal(goals.A.title,existing.title);
  assert.deepEqual(goals.A.details,existing.details);
  assert.deepEqual(formatGoalStatus(goals.A,300),{label:'Цель нарушена',tone:'bad'});
  delete goals.A;
  savePositionGoals(store,identity,goals);
  assert.equal(loadPositionGoals(store,identity,{},assetKeys).A,undefined);
  assert.deepEqual(loadPositionGoals(store,'another-account',{},assetKeys),{});
});
