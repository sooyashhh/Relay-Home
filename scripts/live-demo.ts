import { chromium, type Browser } from '@playwright/test';
import { createInterface } from 'node:readline';
import { localSession, pairWindow } from './demo-session';
import { testService } from './test-service';

async function launch() {
  const checking = process.argv.includes('--check');
  const host = checking ? await testService() : await localSession('mongodb://127.0.0.1:27017/relay_hands_on',4317);
  let chrome: Browser | undefined;
  try {
    chrome = await chromium.launch({
      channel:'chrome',headless:checking,
      handleSIGINT:false,
      args: checking ? ['--enable-unsafe-swiftshader'] : [],
    });
    const browser = chrome;
    const viewer = await pairWindow(browser,host,'viewer',checking);
    const examiner = await pairWindow(browser,host,'examiner',checking);
    await examiner.getByText('Web dashboard',{exact:true}).waitFor();
    if (checking) {
      await examiner.getByRole('button',{name:'Start demo'}).waitFor();
      console.log('PASS | Both Chrome contexts paired. Apartment and examiner controls ready.');
      return;
    }
    console.log('Both windows ready. Project the resident window only.');
    console.log('Type viewer for an Android pairing code. Type quit to close this demo.');
    const input = createInterface({input:process.stdin,output:process.stdout});
    try {
      await new Promise<void>(resolve => {
        const stop = () => resolve();
        const closed = () => { if (viewer.isClosed() && examiner.isClosed()) stop(); };
        browser.once('disconnected',stop);
        viewer.once('close',closed);
        examiner.once('close',closed);
        input.once('SIGINT',stop);
        input.on('line',line => {
          const command = line.trim().toLowerCase();
          if (command==='viewer') console.log('Viewer code ' + host.code('viewer'));
          if (command==='quit') stop();
        });
        closed();
      });
    } finally {input.close();}
  } finally {
    try {await chrome?.close();} finally {await host.close();}
  }
}
launch().catch(error=>{
  console.error(error instanceof Error ? error.message : 'Unable to launch the demo');
  process.exitCode=1;
});
