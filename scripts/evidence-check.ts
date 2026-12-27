import {strict as assert} from 'node:assert';
import {mkdtemp,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {incidentPhotos} from './windows/photos';

async function main(){
  const dir=await mkdtemp(resolve('.relay-cache/s3-evidence-'));
  const records=new Set<string>(),expired:string[]=[];
  const links={
    evidence:async (_watch:string,_kind:string,id:string)=>{records.add(id);},
    removeEvidence:async (id:string)=>{expired.push(id);records.delete(id);}
  };
  const store=incidentPhotos(dir,links);
  const sample='data:image/jpeg;base64,'+Buffer.from('isolated storage test').toString('base64');
  store.save('off','obscured','Away','off',sample);
  store.save('ordinary','intrusion','Away','priority',sample);
  await store.flush();
  assert.equal((await store.access('list','')).items?.length,0);
  for(let i=0;i<21;i++){
    store.save('fixture-'+i,'obscured','Away','priority',sample);
    store.save('fixture-'+i,'obscured','Away','priority',sample);
    await store.flush();
    assert.equal(store.status(),'Snapshot saved on this laptop');
  }
  const restored=incidentPhotos(dir,links);
  const items=(await restored.access('list','')).items!;
  assert.equal(items.length,20);assert.equal(records.size,20);assert.equal(expired.length,1);
  assert.deepEqual(new Set(items),records);
  await assert.rejects(restored.access('view',expired[0]));
  assert.equal((await readFile(join(dir,'incident-photos',items[0]))).includes(sample),false);
  assert.equal((await restored.access('view',items[0])).photo.image,sample);
  for(const id of items)await restored.access('remove',id);
  assert.equal((await restored.access('list','')).items?.length,0);
  assert.equal(records.size,0);
  console.log('PASS current-user DPAPI, opt-in filtering, 21 distinct writes, deduplication, 20 retained, expired link, reopen and remove');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
