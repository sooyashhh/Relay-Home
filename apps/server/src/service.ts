import express from 'express';
import { firstChange } from './hazards.js';
import { readFile } from 'node:fs/promises';
import { loadEntryModel } from './entry-model.js';
import { createServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import type { ListenerTLS } from './transport.js';
import { randomInt, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { Server } from 'socket.io';
import { z } from 'zod';
import { labActions, type WatchMode, type Role, type ExaminerControl } from '@relay/core';
import { advance, awaitingReading, begin, beginLab, stepLab, prepare, trials } from './simulation.js';
import type { Store } from './store.js';
import { Pairing } from './pairing.js';
import { createWatch } from './watch.js';
import {homeowner} from './homeowner';
import { startSync, type SyncConfig } from './sync.js';

const command = z.discriminatedUnion('action', [
  z.strictObject({action:z.literal('lab'),runId:z.uuid(),hour:z.int().min(0).max(23),perimeter:z.boolean().optional()}),
  z.strictObject({action:z.literal('step'),runId:z.uuid(),seq:z.int().min(1).max(19),operation:z.enum(labActions)}),
  z.strictObject({action:z.literal('branch'),runId:z.uuid(),seq:z.int().min(1).max(19)}),
  z.strictObject({
    action: z.literal('prepare'),
    runId: z.uuid(),
    sensor: z.enum(['smoke', 'shelf', 'panel']),
  }),
  z.strictObject({
    action: z.literal('submit'),
    runId: z.uuid(),
    sensor: z.enum(['smoke', 'shelf', 'panel']),
    reading: z.union([z.int().min(0).max(100).nullable(), z.boolean()]),
  }),
  z
    .object({
      action: z.literal('start'),
      runId: z.uuid(),
      trial: z.enum(trials),
      seed: z.number().int().min(0).max(2147483647),
    })
    .strict(),
  z
    .object({
      action: z.enum(['pause', 'resume', 'end', 'reset', 'repeat']),
      runId: z.uuid(),
    })
    .strict(),
]);
const pair = z
  .object({
    role: z.enum(['viewer', 'examiner']),
    code: z.string().regex(/^\d{6}$/),
  })
  .strict();
class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function createService(
  store: Store,
  pairing: Pairing,
  intervalMs = 1000,
  config?: SyncConfig,
  tls?: ListenerTLS,
  sourceKind:'live'|'replay'='live',
) {
  const saved = await store.latest();
  let current = saved ?? begin(null, randomInt(1, 2147483647));
  function privateControl():ExaminerControl|null{
    return current.trial==='free-play'?{runId:current.snapshot.runId,lab:true}:current.control??null;
  }
  if (!saved) await store.save(current);
  const sync = config && startSync(store, config);
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4kb' }));
  const http = tls ? createHttpsServer(tls, app) : createServer(app);
  const io = new Server(http, { maxHttpBufferSize: 8192, serveClient: false });
  let pending = Promise.resolve();
  const traceWrites = new Set<Promise<unknown>>();
  function track(write: Promise<unknown>) {
    traceWrites.add(write);
    void write
      .catch(() => console.error('Delivery trace write failed'))
      .finally(() => traceWrites.delete(write));
  }
  function serial<T>(work: () => Promise<T>) {
    const next = pending.then(work);
    pending = next.then(
      () => {},
      () => {},
    );
    return next;
  }
  const watch = await createWatch(store, state => {
    for (const socket of io.sockets.sockets.values()) {
      const role=pairing.role(socket.handshake.auth.token);
      if(role) socket.emit('watch',role==='examiner'?state:{...state,events:[]});
    }
  },Date.now,sourceKind);
  async function publish(next: typeof current) {
    await store.save(next, config?.origin);
    const { runId, incidents, samples } = next.snapshot;
    const detected = incidents.at(-1);
    const event =
      detected &&
      detected.detectedSeq === samples.at(-1)?.seq &&
      (runId !== current.snapshot.runId ||
        !current.snapshot.incidents.some((i) => i.id === detected.id))
        ? detected
        : null;
    current = next;
    for (const socket of io.sockets.sockets.values()) {
      const role = pairing.role(socket.handshake.auth.token);
      if (!role) {
        socket.disconnect(true);
        continue;
      }
      if (role === 'examiner') socket.emit('control', privateControl());
      if (!event || role !== 'viewer' || !socket.data.client) {
        socket.emit('snapshot', current.snapshot);
        continue;
      }
      const id = randomUUID();
      const changed = firstChange(samples, event);
      const record = {
        id,
        runId,
        incidentId: event.id,
        display: socket.data.client.display,
        onsetSeq: event.onsetSeq,
        firstChangeSeq: changed.seq,
        detectedSeq: event.detectedSeq,
        detectionDelayMs: samples.at(-1)!.simMs - changed.simMs,
        intervalMs,
        dispatchedAt: new Date().toISOString(),
        acknowledgedAt: null,
        roundTripMs: null,
      };
      const sent = performance.now();
      socket.emit('snapshot', current.snapshot);
      const write = store.dispatch(record);
      socket.data.delivery = { id, runId, incidentId: event.id, sent, write };
      track(write);
    }
  }
  async function change(role: Role, payload: unknown) {
    if (role !== 'examiner') {
      await store.audit(role, 'command', 'denied');
      throw new RequestError(403, 'Examiner pairing required');
    }
    const parsed = command.safeParse(payload);
    if (!parsed.success) throw new RequestError(400, 'Invalid command');
    const cmd = parsed.data;
    return serial(async () => {
      const { status, runId } = current.snapshot;
      if (runId !== cmd.runId)
        throw new RequestError(409, 'The current run has changed');
      let next = structuredClone(current);
      if (cmd.action==='lab'&&(status==='ended'||status==='routine')){
        next=beginLab(cmd.hour,cmd.perimeter);
      } else if(cmd.action==='step'){
        if(cmd.seq!==next.snapshot.samples.length||!stepLab(next,cmd.operation))
          throw new RequestError(409,'This action is unavailable at the current observation');
      } else if(cmd.action==='branch'&&status==='ended'&&current.trial==='free-play'){
        // Fork only before the first warning. Never reissue old contacts or receipts.
        if(cmd.seq>current.snapshot.samples.length||current.snapshot.incidents.some(i=>i.detectedSeq<=cmd.seq))
          throw new RequestError(409,'Choose a point before the first alert');
        next.snapshot.runId=randomUUID();
        next.snapshot.status='paused';
        next.snapshot.samples=next.snapshot.samples.slice(0,cmd.seq);
        next.snapshot.incidents=[];
      } else if (cmd.action === 'prepare' && (status === 'ended' || status === 'routine')) {
        next = prepare(cmd.sensor);
      } else if (cmd.action === 'submit' && status === 'paused' &&
        awaitingReading(current) && next.control?.sensor === cmd.sensor) {
        if ((cmd.sensor === 'smoke') === (typeof cmd.reading === 'boolean'))
          throw new RequestError(400, 'Invalid sensor reading');
        next.control.reading = cmd.reading;
        next.snapshot.status = 'running';
        advance(next);
      } else if (
        cmd.action === 'start' &&
        (status === 'ended' || status === 'routine')
      )
        next = begin(cmd.trial, cmd.seed);
      else if (cmd.action === 'repeat' && status === 'ended' && current.trial) {
        next = current.trial==='free-play'?beginLab(current.snapshot.samples[0].household!.hour,!!current.snapshot.samples[0].perimeter):begin(current.trial, current.seed);
        if (current.control)
          next.control = { ...current.control, runId: next.snapshot.runId };
      }
      else if (cmd.action === 'pause' && status === 'running')
        next.snapshot.status = 'paused';
      else if (cmd.action === 'resume' && current.trial!=='free-play' && status === 'paused' && !awaitingReading(current))
        next.snapshot.status = 'running';
      else if (
        cmd.action === 'end' &&
        (status === 'running' || status === 'paused')
      )
        next.snapshot.status = 'ended';
      else if (cmd.action === 'reset' && status === 'ended')
        next = begin(null, randomInt(1, 2147483647));
      else
        throw new RequestError(409, 'Command unavailable for this run state');
      await store.audit(role, cmd.action, 'accepted');
      await publish(next);
      return next.snapshot;
    });
  }
  app.get('/health', async (_req, res) => {
    try {
      await store.healthy();
      res.json({ service: 'Relay Home', storage: 'MongoDB', status: 'ready' });
    } catch {
      res.status(503).json({ status: 'storage unavailable' });
    }
  });
  app.post('/api/pair', async (req, res) => {
    const input = pair.safeParse(req.body);
    if (!input.success) throw new RequestError(400, 'Enter a six-digit code');
    const result = pairing.redeem(
      req.socket.remoteAddress ?? 'local',
      input.data.role,
      input.data.code,
    );
    await store.audit(
      input.data.role,
      'pair',
      result.status === 200 ? 'accepted' : 'denied',
    );
    res
      .set('Cache-Control', 'no-store')
      .status(result.status)
      .json(
        result.status === 200
          ? { token: result.token }
          : {
              error:
                result.status === 429
                  ? 'Try again in a minute'
                  : 'Code expired or incorrect',
            },
      );
  });
  // Separate credentials for phone sensors. No access to the apartment, controls,
  // other cameras, event history or resident sockets with this token.
  const phonePairing = new Pairing();
  let phoneToken:string|undefined;
  // Allow a disconnected sensor to learn that its own session ended on the
  // laptop, without returning anything about subsequent watches.
  const endedPhones=new Map<string,string>();
  app.post('/api/phone/pair',async(req,res)=>{
    const input=z.strictObject({code:z.string().regex(/^\d{6}$/)}).safeParse(req.body);
    if(!input.success)throw new RequestError(400,'Enter a six-digit camera code');
    const result=phonePairing.redeem(req.socket.remoteAddress??'local','viewer',input.data.code);
    if(result.status!==200)throw new RequestError(result.status,result.status===429?'Try again in a minute':'Camera code expired or incorrect');
    await serial(async()=>{
      if(watch.read().id)throw new RequestError(409,'Disarm before connecting a camera');
      phoneToken=result.token;
    });
    res.set('Cache-Control','no-store').json({token:result.token});
  });
  app.post('/api/phone/watch', async(req,res)=>{
    const key=req.headers.authorization?.replace(/^Bearer /,'');
    const state=await serial(async()=>{
      if(key&&phonePairing.role(key)&&req.body?.action==='pulse'&&
        endedPhones.has(key)&&endedPhones.get(key)===req.body.id)return {id:null};
      if(!key||key!==phoneToken||!phonePairing.role(key))throw new RequestError(401,'Pair the phone camera again');
      const result=await watch.act(req.body,'phone');
      if(!result.id)phoneToken=undefined;
      return result;
    });
    res.set('Cache-Control','no-store').json({...state,events:[]});
  });
  app.use('/api', (req, res, next) => {
    const role = pairing.role(
      req.headers.authorization?.replace(/^Bearer /, ''),
    );
    if (!role) return next(new RequestError(401, 'Pair this device'));
    res.locals.role = role;
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.get('/api/snapshot', (_req, res) => res.json(current.snapshot));
  let networkCamera:((request:unknown)=>Promise<unknown>)|undefined;
  const home=await homeowner(store,{read:watch.read,ack:id=>serial(()=>watch.acknowledge(id)),
    camera:cmd=>networkCamera?.({...cmd as object,...((cmd as {action:string}).action==='read'?{observer:true}:{})}),disarm:(id,pin)=>serial(async()=>{
      const current=watch.read();
      if(!current.background||current.source!=='laptop')throw new RequestError(403,'Disarm this sensor on its owning device');
      await watch.act({action:'disarm',id,pin});
    })});
  app.use('/home',home.router());
  app.post('/api/home-devices',home.setup);
  app.post('/api/review',...home.reviewRoute(true));
  app.post('/api/watch/camera',async(req,res)=>{
    if(res.locals.role!=='examiner'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress??''))
      throw new RequestError(403,'Open local camera setup on the hub');
    if(!networkCamera)throw new RequestError(404,'Start the Windows hub to connect a network camera');
    res.json(await networkCamera(req.body));
  });
  app.get('/api/watch/incidents',async(_req,res)=>{
    if(res.locals.role!=='examiner')throw new RequestError(403,'Private console required');
    res.json(await store.watchIncidents());
  });
  app.post('/api/watch/link', async (_req,res)=>{
    if(res.locals.role!=='examiner')throw new RequestError(403,'Private console required');
    if(watch.read().id)throw new RequestError(409,'Disarm the current watch first');
    res.json({code:phonePairing.issue('viewer')});
  });
  app.post('/api/watch', async (req,res) => {
    if (res.locals.role!=='examiner') throw new RequestError(403,'Private console required');
    res.json(await serial(async()=>{
      const prior=watch.read();
      const result=await watch.act(req.body);
      if(phoneToken&&prior.source==='phone'&&prior.id&&!result.id){
        for(const token of endedPhones.keys())if(!phonePairing.role(token))endedPhones.delete(token);
        endedPhones.set(phoneToken,prior.id);
      }
      phoneToken=undefined;
      return result;
    }));
  });
  app.get('/api/traces/:id', async (req, res) => {
    if (!z.uuid().safeParse(req.params.id).success)
      throw new RequestError(400, 'Invalid run');
    res.json(await store.traces(req.params.id));
  });
  app.get('/api/benchmark', async (_req, res) => {
    try {
      const active = loadEntryModel(process.env.RELAY_ENTRY_MODEL);
      const bundled = loadEntryModel();
      if (!active || JSON.stringify(active) !== JSON.stringify(bundled))
        throw new Error('No matching model');
      const [results, cases] = await Promise.all(
        ['results', 'cases'].map(async (name) =>
          JSON.parse(
            await readFile(resolve('ml/artifacts', name + '.json'), 'utf8'),
          ),
        ),
      );
      if (
        results.version !== active.version ||
        results.eligible !== cases.length
      )
        throw new Error('No matching benchmark');
      res.json({ results, cases });
    } catch {
      res.status(503).json({ error: 'Benchmark unavailable for this model' });
    }
  });
  app.post('/api/command', async (req, res) =>
    res.json(await change(res.locals.role, req.body)),
  );
  app.get('/api/history', async (_req, res) => res.json(await store.history()));
  app.get('/api/synced', async (_req, res) => {
    if (!sync || !config) return res.json({ enabled: false });
    const queued = await store.queued(config.origin);
    try {
      res.json({ enabled: true, queued, runs: await sync.history() });
    } catch {
      res.json({ enabled: true, queued, runs: null });
    }
  });
  app.get('/api/synced/:id', async (req, res) => {
    if (!sync || !z.uuid().safeParse(req.params.id).success)
      throw new RequestError(404, 'Unknown run');
    try {
      res.json(await sync.replay(req.params.id));
    } catch {
      throw new RequestError(503, 'Synced replay unavailable');
    }
  });
  app.get('/api/runs/:id/:view', async (req, res) => {
    const { id, view } = req.params;
    if (view === 'reveal' && res.locals.role !== 'examiner') {
      await store.audit(res.locals.role, 'reveal', 'denied');
      throw new RequestError(403, 'Examiner pairing required');
    }
    if (!z.uuid().safeParse(id).success || !['replay', 'reveal'].includes(view))
      throw new RequestError(404, 'Unknown run');
    const run = await store.load(id);
    if (!run) throw new RequestError(404, 'Unknown run');
    if (view === 'replay') return res.json(run.snapshot);
    if (run.snapshot.status !== 'ended')
      throw new RequestError(409, 'End the trial before reveal');
    const entry = run.snapshot.samples.find((s) => s.entry)?.entry ?? null;
    const expected =
      run.trial === 'unusual-entry'
        ? true
        : run.trial === 'familiar-entry'
          ? false
          : null;
    const outcome = (flag?: boolean) =>
      expected === null || flag == null
        ? 'Unavailable'
        : flag === expected
          ? 'Correct'
          : flag
            ? 'False alert'
            : 'Miss';
    res.json({
      trial: run.control ? 'Hands-on ' + run.control.sensor : run.trial,
      ...(run.control ? { reading: run.control.reading } : {}),
      seed: run.seed,
      ruleDetected: run.snapshot.incidents.length > 0,
      entry,
      ruleOutcome: outcome(entry?.fixedReview),
      modelOutcome: outcome(entry?.model?.review),
      modelDecision: entry?.model?.review ?? null,
    });
  });
  const web = resolve('apps/web/dist');
  app.use(express.static(web));
  // Limit the dotfile check to the web root even inside a hidden parent directory.
  app.get('/examiner', (_req, res) => res.sendFile('index.html', { root: web }));
  app.use(
    (
      err: Error & { status?: number },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      void _next;
      const status = err.status ?? 500;
      if (status >= 500) console.error(err.message);
      res
        .status(status)
        .json({ error: status >= 500 ? 'Server unavailable' : err.message });
    },
  );
  io.use((socket, next) =>
    pairing.role(socket.handshake.auth.token)
      ? next()
      : next(new Error('Pair this device')),
  );
  io.on('connection', (socket) => {
    const watchState=watch.read();
    socket.emit('watch',pairing.role(socket.handshake.auth.token)==='examiner'?
      watchState:{...watchState,events:[]});
    socket.on('rendered', (data) => {
      const received = performance.now(),
        d = socket.data.delivery;
      if (
        !d ||
        pairing.role(socket.handshake.auth.token) !== 'viewer' ||
        data?.runId !== d.runId ||
        data?.incidentId !== d.incidentId
      )
        return;
      delete socket.data.delivery;
      const at = new Date().toISOString();
      track(
        d.write.then(() =>
          store.acknowledge(d.runId, d.id, at, received - d.sent),
        ),
      );
    });
    function sendReadiness() {
      const sockets = [...io.sockets.sockets.values()];
      const clients = sockets
        .filter(
          (s) =>
            pairing.role(s.handshake.auth.token) === 'viewer' && s.data.client,
        )
        .map((s) => s.data.client);
      for (const s of sockets) {
        if (pairing.role(s.handshake.auth.token) === 'examiner')
          s.emit('readiness', clients);
      }
    }
    socket.on('preferences', (payload) => {
      if (pairing.role(socket.handshake.auth.token) !== 'viewer') return;
      const client = z
        .object({
          display: z.enum(['Android app', 'Web dashboard']),
          sound: z.boolean(),
        })
        .strict()
        .safeParse(payload);
      if (!client.success) return;
      socket.data.client = client.data;
      sendReadiness();
    });
    socket.on('disconnect', sendReadiness);
    sendReadiness();
    if (pairing.role(socket.handshake.auth.token) === 'examiner')
      socket.emit('control', privateControl());
    socket.emit('snapshot', current.snapshot);
    socket.on('command', async (payload, ack) => {
      if (typeof ack !== 'function') return;
      try {
        const role = pairing.role(socket.handshake.auth.token);
        if (!role) throw new RequestError(401, 'Pair this device');
        ack({ status: 200, snapshot: await change(role, payload) });
      } catch (err) {
        ack({ status: err instanceof RequestError ? err.status : 500 });
      }
    });
  });
  let ticking = false;
  const monitor=setInterval(()=>{
    if(watch.read().id) void serial(()=>watch.check()).catch(()=>console.error('Watch storage unavailable'));
  },1000);
  const timer = setInterval(() => {
    if (ticking) return;
    ticking = true;
    serial(async () => {
      if (
        current.snapshot.status === 'ended' ||
        current.snapshot.status === 'paused'
      )
        return;
      const next = structuredClone(current);
      advance(next);
      await publish(next);
    })
      .catch((err) => console.error('Observation write failed:', err.message))
      .finally(() => {
        ticking = false;
      });
  }, intervalMs);
  return {
    http,
    // Internal capability for the Windows host. The LAN listener cannot
    // access examiner commands, the apartment socket or simulation data.
    radio:{
      home,
      delivery:store.watchDelivery,
      evidence:store.watchEvidence,
      removeEvidence:store.removeEvidence,
      incidents:store.watchIncidents,
      acknowledge:(id:string)=>serial(()=>watch.acknowledge(id)),
      registerCamera:(handle:typeof networkCamera)=>{networkCamera=handle;},
      read:watch.read,
      desktop:(command:unknown)=>serial(()=>watch.act(command,'laptop',true)),
      async arm(ip:string,code:string,mode:WatchMode,pin:string){
        return serial(async()=>{
          if(watch.read().id)throw new RequestError(409,'Watch busy');
          const grant=phonePairing.redeem(ip,'viewer',code);
          if(grant.status!==200)throw new RequestError(grant.status,'New camera code needed');
          const active=await watch.act({action:'arm',mode,pin},'phone');
          phoneToken=grant.token;
          return {id:active.id!,token:grant.token};
        });
      },
      async update(token:string,body:{action:'disarm'|'pulse';id:string}){
        return serial(async()=>{
          if(!token||token!==phoneToken||watch.read().id!==body.id)
            return {id:null};
          const result=await watch.act(body,'phone');
          if(!result.id)phoneToken=undefined;
          return {id:result.id,feedLost:result.feedLost};
        });
      },
    },
    async close() {
      clearInterval(timer);
      clearInterval(monitor);
      await new Promise<void>((r) => io.close(() => r()));
      await pending;
      await Promise.allSettled(traceWrites);
      await sync?.close();
      await store.close();
    },
  };
}
