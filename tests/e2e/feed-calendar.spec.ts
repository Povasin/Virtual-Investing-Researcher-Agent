import {test,expect,type Page} from '@playwright/test';
import {feedEventDate} from '../../apps/web/src/researchData';

const day=(page:Page,date:string)=>page.locator(`.feed-calendar-days button[data-date="${date}"]`);

async function selectDay(page:Page,date:string){
  for(let i=0;i<3;i++){
    if(await day(page,date).count()){
      await day(page,date).click();
      return;
    }
    const first=await page.locator('.feed-calendar-days button').first().getAttribute('data-date');
    await page.getByRole('button',{name:first&&date<first?'Предыдущий месяц':'Следующий месяц'}).click();
  }
  throw new Error(`Date not visible: ${date}`);
}

test('feed calendar filters inclusive ranges and resets all filters without touching rules',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const cards=page.locator('.feed-card');
  const trigger=page.locator('.feed-calendar-trigger');
  await page.goto('/feed/');
  await page.locator('#demo-login-btn').click();
  await expect(cards).toHaveCount(4);
  const defaultCaption=await trigger.getAttribute('aria-label');
  await expect(trigger).not.toContainText('Выбрать период');
  await expect(page.getByRole('button',{name:'Все даты',exact:true})).toHaveCount(0);

  await trigger.click();
  await selectDay(page,feedEventDate(1));
  await expect(day(page,feedEventDate(1))).toHaveAttribute('aria-pressed','true');
  await expect(page.getByText('Выберите дату окончания')).toBeVisible();
  await selectDay(page,feedEventDate());
  await expect(page.getByRole('dialog',{name:'Выбор периода событий'})).toHaveCount(0);
  await expect(cards).toHaveCount(3);

  // Reverse order and the same-day range work as well.
  await trigger.click();
  await selectDay(page,feedEventDate());
  await selectDay(page,feedEventDate(2));
  await expect(cards).toHaveCount(4);
  await trigger.click();
  await selectDay(page,feedEventDate());
  await selectDay(page,feedEventDate());
  await expect(cards).toHaveCount(2);

  await page.locator('#feed-rule-input').fill('Сохранить это правило');
  await page.locator('#feed-rule-form button[type=submit]').click();
  await page.locator('[data-feed-tab="quarantine"]').click();
  await trigger.click();
  await selectDay(page,feedEventDate(10));
  await selectDay(page,feedEventDate(8));
  await expect(cards).toHaveCount(0);
  await expect(page.locator('.feed-empty-state')).toBeVisible();
  await expect(page.locator('.feed-stream .feed-empty')).toHaveCount(0);
  await page.getByRole('button',{name:'Сбросить фильтры'}).click();
  await expect(cards).toHaveCount(4);
  await expect(trigger).toHaveAttribute('aria-label',defaultCaption!);
  await expect(page.locator('[data-feed-tab="all"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.feed-rule-list')).toContainText('Сохранить это правило');

  await page.setViewportSize({width:375,height:812});
  await trigger.click();
  const bounds=await page.locator('.feed-calendar').boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(375);
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  expect(errors).toEqual([]);
});
