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
    if(url.pathname+url.search+url.hash!==canonical)history.replaceState(null,'',canonical);
  }
  return route;
}
