import {parseLegacyRoute,parseRoute,routePath,type Route} from './model';

const base=import.meta.env.BASE_URL.replace(/\/$/,'');

export const appHref=(route:Route)=>base+routePath(route);

export function routeFromUrl(url:URL):Route {
  if(base&&url.pathname!==base&&!url.pathname.startsWith(base+'/'))return {page:'not-found'};
  return parseRoute(url.pathname.slice(base.length).replace(/\/index\.html$/,'/')+url.search);
}

export function readRoute():Route {
  const url=new URL(location.href);
  const relative=url.pathname.slice(base.length).replace(/\/index\.html$/,'/');
  // Only legacy app bookmarks at the deployment root are migrated; no hash routing remains.
  const legacy=(relative===''||relative==='/')&&url.hash&&url.hash!=='#main';
  const candidate=legacy?parseLegacyRoute(url.hash):routeFromUrl(url);
  const route=legacy&&candidate.page==='not-found'?{page:'portfolio'} as Route:candidate;
  if(route.page!=='not-found'){
    const canonical=appHref(route);
    if(url.pathname+url.search+url.hash!==canonical)history.replaceState(history.state,'',canonical);
  }
  return route;
}


const returnLabels:Record<Route['page'],string>={
  account:'В личный кабинет',portfolio:'К портфелю',feed:'К ленте событий',asset:'К карточке бумаги',
  'asset-risk':'К факторам риска','asset-goal':'К разбору цели',news:'К новости','feed-event':'К событию',
  compare:'К сравнению',report:'К отчёту',assistant:'К помощнику',lab:'К лаборатории','not-found':'Назад'
};
export const hasDetailBack=(route:Route)=>['account','news','feed-event','asset','asset-risk','asset-goal'].includes(route.page);
export function getDetailBack(route:Route){
  if(!hasDetailBack(route))return undefined;
  const {viraReturnTo:href,viraReturnSteps:steps}=history.state||{};
  if(typeof href!=='string'||!Number.isInteger(steps)||steps<1)return undefined;
  const url=new URL(href,location.origin);
  if(url.origin!==location.origin||href===location.pathname+location.search)return undefined;
  const origin=routeFromUrl(url);
  if(origin.page==='not-found')return undefined;
  return {href,steps,label:returnLabels[origin.page],page:origin.page};
}
