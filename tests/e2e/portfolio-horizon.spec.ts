import {test,expect} from '@playwright/test';
import {assets,calculate,horizons,modes,money,percent,projectedAmounts,scenarioChange,scenarioRate} from '../../apps/web/src/model';

test('portfolio horizon updates P10 and projected composition together',async({page})=>{
  await page.goto('/portfolio/');
  await page.locator('#demo-login-btn').click();
  const summary=page.locator('.allocation-change');
  const riskPanel=page.locator('.compact-risk-panel');
  const {amounts,cash}=modes.topup;
  const row=page.locator('a.asset-row').first();
  for(const period of Object.values(horizons)){
    await page.locator(`#horizon-overview [data-horizon="${period.days}"]`).click();
    const result=calculate(amounts,cash,period);
    const projected=calculate(projectedAmounts(amounts,period),cash);
    await expect(summary.locator('strong')).toHaveText(money(-result.loss,true));
    await expect(summary.locator('span')).toHaveText(`(${percent(-result.loss/result.total*100,true)})`);
    await expect(row.locator('.position-risk strong')).toHaveText(money(scenarioChange(amounts.A,assets.A,2,period),true));
    await expect(row.locator('.position-risk small')).toHaveText(percent(scenarioRate(assets.A,2,period),true));
    await expect(riskPanel.locator('.risk-panel-value').first()).toContainText(percent(projected.share));
    await expect(riskPanel.locator('.risk-panel-value').nth(1)).toContainText(percent(projected.stockShare));
    await expect(riskPanel).toHaveAttribute('title',new RegExp(period.term));
    await expect(riskPanel.locator('h3').first()).toContainText('прогноз');
    await expect(page.locator('.allocation-total')).toHaveText(money(100000));
  }
  await expect(page.locator('.asset-head')).not.toContainText('(1 мес.)');
  await page.reload();
  await expect(summary.locator('strong')).toHaveText(money(-41064,true));
  await expect(page.locator('#horizon-overview [data-horizon="126"]')).toHaveAttribute('aria-pressed','true');
});
