import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import type { Browser, Page } from 'playwright-core';
import { Pairing } from '../apps/server/src/pairing';
import { createService } from '../apps/server/src/service';
import { openStore } from '../apps/server/src/store';

type Role = 'viewer' | 'examiner';
export async function localSession(uri: string, port: number) {
  const store = await openStore(uri);
  const pairing = new Pairing();
  const service = await createService(store, pairing).catch(async err => {
    await store.close();
    throw err;
  });
  try {
    service.http.listen(port,'127.0.0.1');
    await once(service.http,'listening');
  } catch (err) {
    await service.close();
    throw err;
  }
  return {
    url: 'http://127.0.0.1:' + (service.http.address() as AddressInfo).port,
    radio:service.radio,
    examiner:(token:unknown)=>pairing.role(token)==='examiner',
    code: (role: Role) => pairing.issue(role),
    close: () => service.close(),
  };
}

// Use the real pairing flow in separate temporary profiles. No credentials in links.
export async function pairWindow(browser: Browser, host: {
  url: string; code: (role: Role) => string;
}, role: Role, checking: boolean,prepare?:(page:Page)=>Promise<void>) {
  const page = await browser.newPage({viewport: checking ? {width:1366,height:768} : null});
  if(prepare)await prepare(page);
  await page.goto(host.url + (role==='viewer' ? '/' : '/examiner#hands-on'));
  await page.getByLabel('Pairing code').fill(host.code(role));
  await page.getByRole('button',{name:'Pair device'}).click();
  await page.locator('.plan[aria-busy="false"] canvas, main.guard .guard-title, main.security-home, main.network-watch').first().waitFor({timeout:45000});
  return page;
}
