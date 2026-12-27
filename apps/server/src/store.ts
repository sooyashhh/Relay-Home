import mongoose from 'mongoose';
import type { Delivery, WatchEvent, WatchIncident } from '@relay/core';
import type { PrivateRun } from './simulation.js';
import type {PowerEvent} from '../../../packages/core/src/home';
export async function openStore(uri: string) {
  const db = await mongoose
    .createConnection(uri, { serverSelectionTimeoutMS: 5000 })
    .asPromise();
  const schema = new mongoose.Schema(
    {
      _id: { type: String, required: true },
      state: { type: mongoose.Schema.Types.Mixed, required: true },
      createdAt: { type: Date, required: true },
      outbox: {
        origin: String,
        next: Date,
        attempts: Number,
      },
      syncedAt: Date,
    },
    { versionKey: false },
  );
  const runs = db.model('Run', schema);
  const audits = db.collection('audit');
  const watches = db.collection<WatchEvent>('watch_events');
  const incidents = db.collection<WatchIncident>('watch_incidents');
  const owners=db.collection<{hash:string;origin:string;expires:Date;label?:string}>('home_devices');
  const power=db.collection<PowerEvent>('hub_power');
  await owners.createIndex({expires:1},{expireAfterSeconds:0});
  await incidents.createIndex({incidentId:1},{unique:true});
  const deliveries = db.collection<Delivery>('deliveries');
  await deliveries.createIndex({ runId: 1, id: 1 }, { unique: true });
  return {
    powerEvents:()=>power.find({},{projection:{_id:0}}).sort({_id:-1}).limit(12).toArray(),
    async recordPower(event:PowerEvent){await power.insertOne({...event});},
    async grant(hash:string,origin:string,expires:Date,label='Browser'){await owners.insertOne({hash,origin,expires,label});},
    async devices(){
      return (await owners.find({expires:{$gt:new Date()}},{projection:{hash:0}}).sort({_id:-1}).toArray())
        .map(d=>({id:d._id.toHexString(),label:d.label??'Browser',created:d._id.getTimestamp(),expires:d.expires}));
    },
    async forgetDevice(id:string){await owners.deleteOne({_id:new mongoose.Types.ObjectId(id)});},
    async authorized(hash:string,origin:string){return !!await owners.findOne({hash,origin,expires:{$gt:new Date()}});},
    async revokeOrigin(origin:string){await owners.deleteMany({origin});},
    async revoke(hash?:string){await owners.deleteMany(hash?{hash}:{});},
    async countOwners(){return owners.countDocuments({expires:{$gt:new Date()}});},
    async watchEvents(): Promise<WatchEvent[]> {
      return watches.find({}, { projection: { _id: 0 } }).sort({ _id: -1 }).limit(30).toArray();
    },
    async recordWatch(event: WatchEvent,incident?:WatchIncident) {
      await watches.insertOne({...event});
      if(incident)await incidents.updateOne({incidentId:incident.incidentId},{$setOnInsert:incident},{upsert:true});
    },
    async watchIncidents(){
      return incidents.find({},{projection:{_id:0}}).sort({_id:-1}).limit(30).toArray();
    },
    async ackWatch(incidentId:string,at:string){
      const updated=await incidents.updateOne({incidentId,acknowledgedAt:null},{$set:{acknowledgedAt:at}});
      return !!updated.matchedCount||!!await incidents.findOne({incidentId});
    },
    async watchDelivery(incidentId:string,channel:string,result:string){
      const unique=result==='received'||result==='queued'||result==='accepted';
      const filter=unique?{incidentId,deliveryAttempts:{$not:{$elemMatch:{channel,result}}}}:{incidentId};
      await incidents.updateOne(filter,{$push:{deliveryAttempts:{$each:[{channel,at:new Date().toISOString(),result}],$slice:-24}}});
    },
    async watchEvidence(watchId:string,kind:string,ref:string){
      await incidents.updateOne({watchId,kind:kind as WatchEvent['kind']},{$addToSet:{evidenceRefs:ref}});
    },
    async removeEvidence(ref:string){
      await incidents.updateMany({evidenceRefs:ref},{$pull:{evidenceRefs:ref}});
    },
    async dispatch(record: Delivery) {
      await deliveries.insertOne({ ...record });
    },
    async acknowledge(
      runId: string,
      id: string,
      acknowledgedAt: string,
      roundTripMs: number,
    ) {
      await deliveries.updateOne(
        { runId, id, roundTripMs: null },
        { $set: { acknowledgedAt, roundTripMs } },
      );
    },
    async traces(runId: string) {
      return deliveries
        .find({ runId }, { projection: { _id: 0 } })
        .sort({ dispatchedAt: 1 })
        .toArray();
    },
    async save(run: PrivateRun, origin?: string) {
      // Commit the completion and pending upload in one MongoDB document.
      const enqueue = origin && run.snapshot.status === 'ended';
      await runs.updateOne(
        { _id: run.snapshot.runId },
        {
          $set: {
            state: run,
            ...(enqueue
              ? { outbox: { origin, next: new Date(), attempts: 0 } }
              : {}),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true },
      );
    },
    due(origin: string) {
      return runs
        .find({ 'outbox.origin': origin, 'outbox.next': { $lte: new Date() } })
        .sort({ 'outbox.next': 1 })
        .limit(4)
        .lean()
        .exec();
    },
    queued(origin: string) {
      return runs.countDocuments({ 'outbox.origin': origin }).exec();
    },
    async delivered(id: string, origin: string) {
      await runs.updateOne(
        { _id: id, 'outbox.origin': origin },
        { $unset: { outbox: 1 }, $set: { syncedAt: new Date() } },
      );
    },
    async retry(id: string, origin: string) {
      const row = await runs
        .findOne({ _id: id, 'outbox.origin': origin }, { outbox: 1 })
        .lean();
      const attempts = row?.outbox?.attempts ?? 0;
      const next = new Date(Date.now() + Math.min(30000, 1000 * 2 ** attempts));
      await runs.updateOne(
        { _id: id, 'outbox.origin': origin },
        { $inc: { 'outbox.attempts': 1 }, $set: { 'outbox.next': next } },
      );
    },
    async latest(): Promise<PrivateRun | null> {
      const doc = await runs.findOne().sort({ createdAt: -1, _id: -1 }).lean();
      return doc?.state ?? null;
    },
    async load(id: string): Promise<PrivateRun | null> {
      return (await runs.findById(id).lean())?.state ?? null;
    },
    async history() {
      const docs = await runs
        .find(
          { 'state.trial': { $ne: null } },
          {
            'state.snapshot.status': 1,
            'state.snapshot.incidents': 1,
            createdAt: 1,
          },
        )
        .sort({ createdAt: -1 })
        .limit(60)
        .lean();
      return docs.map((d) => ({
        runId: d._id,
        createdAt: d.createdAt,
        status: d.state.snapshot.status,
        incidents: d.state.snapshot.incidents.length,
      }));
    },
    async audit(role: string, action: string, result: string) {
      await audits.insertOne({ at: new Date(), role, action, result });
    },
    async healthy() {
      await db.db!.admin().ping();
    },
    close: () => db.close(),
  };
}
export type Store = Awaited<ReturnType<typeof openStore>>;
