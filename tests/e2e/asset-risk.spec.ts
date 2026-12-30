import {test,expect} from '@playwright/test';
import {assets,calculate,horizons,modes,money,percent,scenarioChange,scenarioRate,sizes} from '../../apps/web/src/model';
import {riskFactorsTitle} from '../../apps/web/src/riskHelp';

test('risk analysis follows instrument horizon and matches the compact goal detail',async({page})=>{
  await page.goto('/instruments/vctr/?tab=scenarios');
  await page.locator('#demo-login-btn').click();
  const asset=assets.B,{amounts,cash}=modes.topup;
  for(const period of Object.values(horizons)){
    await page.locator(`#horizon-chart [data-horizon="${period.days}"]`).click();
    const title=riskFactorsTitle(period.days);
    const link=page.getByRole('link',{name:title,exact:true});
    await expect(link).toBeVisible();
    await link.click();
    const detail=page.locator('.asset-risk-page');
    await expect(detail.getByRole('heading',{name:title,exact:true})).toBeVisible();
    await expect(detail.locator('.news-detail-meta')).toContainText(period.term);
    const rate=scenarioRate(asset,2,period),change=scenarioChange(amounts.B,asset,2,period),total=calculate(amounts,cash,period);
    await expect(detail.locator('.risk-price-top strong')).toHaveText([money(asset.price),money(sizes(asset.price*(1+rate/100)))])
    await expect(detail.locator('.risk-price-change')).toContainText(percent(rate,true));
    await expect(detail.getByRole('heading',{name:'Влияние на портфель',exact:true})).toHaveCount(0);
    const overview=await detail.locator('.news-overview-grid').boundingBox(),factors=await detail.locator('.risk-factors-section').boundingBox();
    expect(Math.abs(overview!.width-factors!.width)).toBeLessThan(2);
    await expect(detail.locator('.risk-concentration strong')).toHaveText(percent((amounts.B+change)/(total.total+total.changes[2])*100));
    for(const name of ['Что проверить','Как получено значение P10','Связанные события и источники'])await expect(detail.getByRole('heading',{name,exact:true})).toHaveCount(0);
    await expect(detail.locator('.news-overview-facts strong')).toHaveText(['+5%','1,2×','+4%']);
    await expect(detail.getByRole('heading',{name:'Показатели сценария P10'})).toHaveCount(0);
    const financial=await detail.locator('.risk-financial-top > div').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().top));
    expect(new Set(financial).size).toBe(1);
    const prices=await detail.locator('.risk-price-top > div').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().top));
    expect(new Set(prices).size).toBe(1);
    expect(prices[0]).toBeGreaterThan(financial[0]);
    await page.locator('.workspace-portfolio-back').click();
    await expect(page.locator(`#horizon-chart [data-horizon="${period.days}"]`)).toHaveAttribute('aria-pressed','true');
  }
  await page.getByRole('link',{name:riskFactorsTitle(126),exact:true}).click();
  await page.reload();
  await expect(page.getByRole('heading',{name:riskFactorsTitle(126)})).toBeVisible();
  await page.getByRole('button',{name:'Источники'}).click();
  const dialog=page.getByRole('dialog',{name:'Источники'});
  await expect(dialog.getByRole('link',{name:/Вектор: финансовая отчётность/})).toBeVisible();
  await dialog.getByRole('button',{name:'Закрыть'}).click();
  await page.setViewportSize({width:375,height:812});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
