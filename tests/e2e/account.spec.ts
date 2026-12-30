import {test,expect} from '@playwright/test';

test('account sections, local settings and broker connection on mobile',async({page})=>{
 await page.setViewportSize({width:375,height:812});
 await page.goto('/portfolio/');
 await page.locator('#demo-login-btn').click();
 await page.locator('.account-trigger').click();
 await page.locator('.account-popup a').first().click();
 const nav=page.locator('.account-nav a'),body=page.locator('.account-body');
 await expect(nav).toHaveCount(9);
 await body.getByLabel('Имя',{exact:true}).fill('Ирина');
 await body.getByText('Сохранить').click();
 await page.reload();
 await expect(body.getByLabel('Имя',{exact:true})).toHaveValue('Ирина');
 for(let i=1;i<9;i++){
  await nav.nth(i).click();
  await expect(page.locator('.account-content h2')).toHaveText((await nav.nth(i).innerText()).trim());
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(i===2)await expect(body.locator('a').first()).toHaveAttribute('href',/instruments/);
  if(i===3){
   await body.getByLabel('Доля одной бумаги').fill('20');
   await body.getByText('Сохранить').click();
   await page.reload();
   await expect(body.getByLabel('Доля одной бумаги')).toHaveValue('20');
  }
  if(i===4){
   await body.getByText('Достижение лимитов риска').click();
   await body.getByText('Сохранить').click();
   await page.reload();
   await expect(body.locator('input').nth(2)).toBeChecked();
  }
  if(i===5){
   await expect(body.getByText('Подключение через API брокера')).toBeVisible();
   await expect(body.locator('input[type=file]')).toHaveCount(0);
  }
 }
});

test('local password change and profile separation',async({page})=>{
 await page.goto('/portfolio/');
 await page.locator('#tab-register').click();
 await page.fill('#reg-name','Тест');
 await page.fill('#reg-identity','test@example.org');
 await page.fill('#reg-password','old1234');
 await page.fill('#reg-password-confirm','old1234');
 await page.locator('#reg-password-confirm').press('Enter');
 await page.locator('.account-trigger').click();
 await page.locator('.account-popup').getByText('Безопасность').click();
 await page.fill('[name=current]','old1234');
 await page.fill('[name=newPassword]','new1234');
 await page.fill('[name=confirm]','new1234');
 await page.getByText('Изменить пароль',{exact:true}).click();
 await expect(page.locator('.account-save')).toContainText('Пароль изменён');
 await page.locator('.account-body').getByText('Выйти').click();
 await page.fill('#login-identity','test@example.org');
 await page.fill('#login-password','new1234');
 await page.locator('#login-password').press('Enter');
 await expect(page.locator('.account-trigger')).toHaveText('Т');
 await page.locator('.account-trigger').click();
 await page.locator('.account-popup').getByText('Выйти').click();
 await page.locator('#demo-login-btn').click();
 await expect(page.locator('.account-trigger')).toHaveText('А');
});

