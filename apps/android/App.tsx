import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  AppState,
  Image,
  NativeModules,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text as NativeText,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { io, type Socket } from 'socket.io-client';
import { PhoneWatch, allowNotices, notice, validEndpoint } from './PhoneWatch';
import { Continuous } from './Continuous';
import { watchLabels, type WatchState } from '../../packages/core/src/watch';
import {
  apartment,
  circuitSummary,
  branchLoads,
  watts,
  drillTitle,
  assessPerimeter,perimeterFacts,
  activityLabel,
  entryComparison,
  timeline,
  visibleContacts,
  latestEntry,
  hourLabel,
  planDepth,
  planWidth,
  rooms,
  type Snapshot,
} from '../../packages/core/src';
const native = NativeModules.RelayResident as {
  emulator: boolean;
  dark: boolean;
  setDark(value: boolean): void;
  save(id: string, json: string): Promise<void>;
  recent(limit: number): Promise<string[]>;
  playOnce(id: string): Promise<void>;
};
import image from './assets/apartment.png';
import nightImage from './assets/apartment-night.png';
import HobEffect from './HobEffect';
import PowerOverlay from './PowerOverlay';
import ResidentFigure from './ResidentFigure';
const Dark = React.createContext(false);
function Text({ style, ...props }: React.ComponentProps<typeof NativeText>) {
  const dark = React.useContext(Dark);
  return (
    <NativeText
      {...props}
      style={[
        { color: dark ? '#e5efeb' : '#223932', fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  );
}
function ReadingAge({ receivedAt }: { receivedAt: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);
  return (
    <NativeText>
      {' '}
      · last reading{' '}
      {Math.max(0, Math.floor((now - Date.parse(receivedAt)) / 1000))} s ago
    </NativeText>
  );
}
function Button({ title, action }: { title: string; action: () => void }) {
  const s = React.useContext(Dark) ? night : day;
  return (
    <Pressable accessibilityRole="button" style={s.button} onPress={action}>
      <Text style={s.buttonText}>{title}</Text>
    </Pressable>
  );
}
export default function App() {
  const [dark, setDark] = useState(native.dark ?? false);
  // One preference for all overlays, including those mounted after a pause.
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    let pending = true;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (value) => {
        pending = false;
        setReduceMotion(value);
      },
    );
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (pending) setReduceMotion(value);
    });
    return () => {
      pending = false;
      subscription.remove();
    };
  }, []);
  const s = dark ? night : day;
  const [base, setBase] = useState(native.emulator ? 'http://10.0.2.2:4317' : 'http://127.0.0.1:4317'),
    [code, setCode] = useState('');
  const [session, connect] = useState<{ url: string; token: string } | null>(
      null,
    ),
    [online, setOnline] = useState(false);
  const [live, setLive] = useState<Snapshot | null>(null),
    [archive, setArchive] = useState<Snapshot | null>(null),
    [rows, setRows] = useState<Snapshot[]>([]);
  const [tab, setTab] = useState<'Home' | 'Incidents' | 'Insights'>('Home'),
    [error, report] = useState(''),
    [busy, setBusy] = useState(false);
  const [sound, setSound] = useState(false),
    [room, select] = useState<string>('kitchen'),
    [zoom, setZoom] = useState(false);
  const [loading, setLoading] = useState(true);
  const [historyLimit, setHistoryLimit] = useState(6);
  const [cursor, setCursor] = useState(0);
  const [power, setPower] = useState(false);
  const [events, showEvents] = useState(false);
  const hear = useRef(false);
  const transport = useRef<Socket | null>(null);
  const audioPreference = useRef(false);
  const [camera,setCamera]=useState(false);
  const [continuous,setContinuous]=useState(true);
  useEffect(()=>{
    if(continuous||camera)return;
    const listener=BackHandler.addEventListener('hardwareBackPress',()=>{setContinuous(true);return true;});
    return ()=>listener.remove();
  },[continuous,camera]);
  const [security,setSecurity]=useState<WatchState|null>(null);
  const [notices,setNotices]=useState(false);
  const [warning,setWarning]=useState('');
  const source=security?.source==='phone'?'Phone camera':'Laptop camera';
  const signal=security?.feedLost?'lost':security?.alarm;
  useEffect(()=>{
    if(!notices||!security?.id||!signal||!online)return;
    void notice(security.id,signal,source).catch(()=>false).then(ok=>{
      if(!ok)setWarning('Check notification settings for Theft watch.');
    });
  },[notices,security?.id,source,signal,online]);
  async function toggleAlerts(){
    setWarning('');
    if(notices){setNotices(false);return;}
    if(await allowNotices().catch(()=>false))setNotices(true);
    else setWarning('Notifications blocked. Live alerts still appear here.');
  }
  function toggleSound(value: boolean) {
    audioPreference.current = value;
    setSound(value);
    if (transport.current?.connected)
      transport.current.emit('preferences', {
        display: 'Android app',
        sound: value,
      });
  }
  hear.current = sound && !archive && !camera && !continuous;
  const width = useWindowDimensions().width - 32;
  useEffect(() => {
    native
      .recent(1)
      .then((r) => {
        const cached = r.length ? (JSON.parse(r[0]) as Snapshot) : null;
        setLive((current) => current ?? cached);
      })
      .catch(() => report('Cache unavailable'))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (!session) return;
    const socket = io(session.url, {
      auth: { token: session.token },
      transports: ['websocket'],
    });
    let previous: Snapshot | null = null;
    transport.current = socket;
    socket.on('watch', (state:WatchState)=>setSecurity(state));
    socket.on('connect', () =>
      socket.emit('preferences', {
        display: 'Android app',
        sound: audioPreference.current,
      }),
    );
    socket.on('snapshot', (snap: Snapshot) => {
      setLive(snap);
      setOnline(true);
      report('');
      native
        .save(snap.runId, JSON.stringify(snap))
        .catch(() => report('Could not cache this reading'));
      const last = snap.samples.at(-1);
      if (
        hear.current &&
        previous?.runId === snap.runId &&
        previous.samples.at(-1)?.seq === (last?.seq ?? 0) - 1
      ) {
        for (const i of snap.incidents)
          if (i.detectedSeq === last?.seq)
            native
              .playOnce(i.id)
              .catch(() => report('Alert sound unavailable'));
      }
      previous = snap;
    });
    socket.on('disconnect', () => {
      previous = null;
      setOnline(false);
    });
    socket.on('connect_error', (e) => {
      setOnline(false);
      if (e.message === 'Pair this device') {
        connect(null);
        report('Session ended. Pair again to see live readings.');
      } else report('Trying to reconnect to the laptop…');
    });
    return () => {
      socket.disconnect();
      transport.current = null;
    };
  }, [session]);
  async function pair() {
    setBusy(true);
    report('');
    try {
      const url = base.trim().replace(/\/$/, '');
      if (!validEndpoint(url))
        throw new Error('Use HTTPS, the emulator host, or USB loopback.');
      const res = await fetch(url + '/api/pair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'viewer', code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCode('');
      setArchive(null);
      connect({ url, token: data.token });
    } catch (e) {
      report(String(e));
    } finally {
      setBusy(false);
    }
  }
  async function navigate(t: typeof tab) {
    showEvents(false);
    setTab(t);
    setArchive(null);
    if (t === 'Incidents') {
      setHistoryLimit(6);
      setLoading(true);
      try {
        setRows((await native.recent(30)).map((v) => JSON.parse(v)));
      } catch {
        report('Cache unavailable');
      } finally {
        setLoading(false);
      }
    }
  }
  const view = archive ?? live;
  const moving =
    !reduceMotion &&
    online &&
    !archive &&
    (view?.status === 'running' || view?.status === 'routine');
  const last = archive ? archive.samples[cursor] : live?.samples.at(-1);
  const household = last?.household;
  const entry =
    view &&
    latestEntry(view.samples, archive ? cursor : view.samples.length - 1);
  const firstContact = view?.samples.find((s) => s.household?.doorOpen)?.seq;
  const focusLiving =
    !!last?.perimeter || !!last?.activity || (!!firstContact && !!last && firstContact <= last.seq);
  useEffect(() => {
    select(focusLiving ? 'living' : 'kitchen');
    setZoom(false);
  }, [view?.runId, focusLiving]);
  const incident = view?.incidents
    .filter((i) => last && i.detectedSeq <= last.seq)
    .at(-1);
  const active =
    !!incident &&
    (incident.recoveredSeq === null || incident.recoveredSeq > last!.seq);
  useEffect(() => {
    if (incident) select(incident.room);
  }, [incident?.id]);
  const selected = rooms.find((r) => r.id === room)!;
  const rendered = useRef('');
  useEffect(() => {
    if (
      continuous || camera ||
      !online ||
      archive ||
      tab !== 'Home' ||
      !active ||
      !incident ||
      !live ||
      rendered.current === incident.id
    )
      return;
    const { runId } = live;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (
          transport.current?.connected &&
          AppState.currentState === 'active'
        ) {
          rendered.current = incident.id;
          transport.current.emit('rendered', {
            runId,
            incidentId: incident.id,
          });
        }
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [online, archive, tab, active, incident?.id, live?.runId,continuous,camera]);
  if(continuous)return <View style={s.screen}><Continuous dark={dark} back={()=>setContinuous(false)}
    theme={()=>{native.setDark(!dark);setDark(!dark);}} /></View>;
  if(camera)return <View style={s.screen}><PhoneWatch endpoint={session?.url??base} dark={dark} back={()=>setCamera(false)} /></View>;
  const factor = zoom ? Math.min(1.8, planDepth / (selected.d + 1)) : 1;
  const scale = (width / planWidth) * factor,
    dx = zoom
      ? width / 2 - (selected.x + selected.w / 2 + apartment.marginX) * scale
      : 0;
  const height = (width * planDepth) / planWidth,
    dy = zoom
      ? height / 2 - (selected.z + selected.d / 2 + apartment.marginZ) * scale
      : 0;
  return (
    <Dark.Provider value={dark}>
      <View style={s.screen}>
        {security?.id&&<View style={{backgroundColor:signal||!online?'#ffe1ca':'#cbf1e1',padding:12}}>
          <NativeText accessibilityRole="alert" style={{fontSize:16,fontWeight:'700',color:'#223932'}}>
            {source} · {!online?'Connection lost':signal?watchLabels[signal]:'Watch armed'}
          </NativeText>
        </View>}
        <ScrollView
          contentContainerStyle={s.page}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.row}>
            <Text style={s.brand}>Relay Home</Text>
            <Text style={s.muted}>Simulation</Text>
            <Button
              title={dark ? 'Light' : 'Dark'}
              action={() => {
                native.setDark(!dark);
                setDark(!dark);
              }}
            />
          </View>
          <View style={s.row}>
            <Button title="Security home" action={()=>setContinuous(true)} />
            <Button title="Phone camera" action={()=>setCamera(true)} />
          </View>
          {session&&<Button title={notices?'Alerts on':'Enable alerts'} action={toggleAlerts} />}
          {!!warning&&<Text accessibilityRole="alert">{warning}</Text>}
          {!session && (
            <View style={s.panel}>
              <Text style={s.h2}>Pair resident device</Text>
              <Text>Laptop endpoint</Text>
              <TextInput
                accessibilityLabel="Laptop endpoint"
                autoCapitalize="none"
                autoCorrect={false}
                value={base}
                onChangeText={setBase}
                style={s.input}
              />
              <Text>Viewer code</Text>
              <TextInput
                accessibilityLabel="Viewer code"
                value={code}
                onChangeText={setCode}
                maxLength={6}
                keyboardType="number-pad"
                style={s.input}
              />
              <Pressable
                disabled={busy || code.length !== 6}
                style={s.button}
                onPress={pair}
              >
                <Text style={s.buttonText}>
                  {busy ? 'Pairing…' : 'Pair device'}
                </Text>
              </Pressable>
            </View>
          )}
          {!!error && <Text accessibilityRole="alert">{error}</Text>}
          {loading && !view && <Text>Opening saved readings…</Text>}
          {view && (
            <>
              <View style={s.row}>
                {(['Home', 'Incidents', 'Insights'] as const).map((t) => (
                  <Button title={t} key={t} action={() => navigate(t)} />
                ))}
              </View>
              <Text style={s.h1}>
                {archive ? 'Saved run' : tab === 'Home' ? 'Home overview' : tab}
              </Text>
              <Text>
                {archive
                  ? 'Cached history'
                  : online
                    ? view.status
                    : 'Disconnected'}
                {!online && !archive && last && (
                  <ReadingAge receivedAt={last.receivedAt} />
                )}
                {active && incident ? ' · ' + drillTitle(incident) : ''}
              </Text>
              {(tab === 'Home' || archive) && (
                <>
                  <View
                    renderToHardwareTextureAndroid={!moving}
                    style={{
                      width,
                      height,
                      position: 'relative',
                      overflow: 'hidden',
                      backgroundColor: dark ? '#162427' : '#eeeadd',
                    }}
                  >
                    <Image
                      fadeDuration={0}
                      source={dark ? nightImage : image}
                      resizeMode="stretch"
                      style={{
                        position: 'absolute',
                        width: width * factor,
                        height: height * factor,
                        left: dx,
                        top: dy,
                      }}
                    />
                    {rooms.map((r) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={r.name}
                        key={r.id}
                        onPress={() => select(r.id)}
                        style={{
                          position: 'absolute',
                          left: dx + (r.x + apartment.marginX) * scale,
                          top: dy + (r.z + apartment.marginZ) * scale,
                          width: r.w * scale,
                          height: r.d * scale,
                          backgroundColor:
                            r.id === incident?.room && active
                              ? 'rgba(210,145,46,.4)'
                              : 'transparent',
                          borderWidth: r.id === room ? 2 : 0,
                          borderColor: dark ? '#a2e2ca' : '#397461',
                        }}
                      />
                    ))}
                    {active &&
                      (incident?.kind === 'smoke' ||
                        incident?.kind === 'fire') && (
                        <HobEffect
                          fire={incident.kind === 'fire'}
                          dx={dx}
                          dy={dy}
                          scale={scale}
                          moving={moving && view.status === 'running'}
                        />
                      )}
                    {power && last?.circuit && (
                      <PowerOverlay
                        dx={dx}
                        dy={dy}
                        scale={scale}
                        circuit={last.circuit}
                        moving={moving}
                      />
                    )}
                    {household?.residents.map((p, i) => {
                      if (p.place === 'outside' || !last) return null;
                      const prior =
                        view.samples[
                          (archive ? cursor : view.samples.length - 1) - 1
                        ]?.household?.residents[i];
                      return (
                        <ResidentFigure
                          key={view.runId + i}
                          {...p}
                          seq={moving ? last.seq : 0}
                          index={i}
                          dx={dx}
                          dy={dy}
                          scale={scale}
                          priorX={prior?.x ?? p.x}
                          priorZ={prior?.z ?? p.z}
                          posture={i === 0 ? last.activity?.posture : undefined}
                          moving={moving}
                        />
                      );
                    })}
                  </View>
                  <View style={s.row}>
                    <Button
                      title={zoom ? 'Full home' : 'Zoom to room'}
                      action={() => setZoom(!zoom)}
                    />
                    <Button
                      title={power ? 'Hide power' : 'Power flow'}
                      action={() => setPower(!power)}
                    />
                  </View>
                  {archive && (
                    <View style={s.panel}>
                      <Text>
                        Silent replay ·{' '}
                        {last
                          ? 'Observation ' +
                            last.seq +
                            ' · ' +
                            last.simMs / 1000 +
                            ' s'
                          : 'No observations'}
                      </Text>
                      <View style={s.row}>
                        {cursor > 0 && (
                          <Button
                            title="Previous"
                            action={() => setCursor(cursor - 1)}
                          />
                        )}
                        {cursor < archive.samples.length - 1 && (
                          <Button
                            title="Next"
                            action={() => setCursor(cursor + 1)}
                          />
                        )}
                        <Button
                          title="Exit replay"
                          action={() => navigate('Home')}
                        />
                      </View>
                    </View>
                  )}
                  <View style={s.panel}>
                    <Text style={s.h2}>{selected.name}</Text>
                    {(power ||
                      (incident &&
                        ['fault', 'overload', 'fluctuation'].includes(
                          incident.kind ?? '',
                        ))) &&
                      (last?.circuit ? (
                        <>
                          <Text>{circuitSummary(last.circuit)}</Text>
                          <Text>
                            Panel fault ·{' '}
                            {last.circuit.fault == null
                              ? 'Unknown'
                              : last.circuit.fault
                                ? 'Indicated'
                                : 'None'}
                          </Text>
                          {power && (
                            <>
                              <Text>
                                Motion shows relative load · 50 Hz · PF 1
                              </Text>
                              {last.circuit.branches.map((b) => (
                                <Text key={b.room}>
                                  {
                                    branchLoads.find((l) => l.room === b.room)
                                      ?.name
                                  }{' '}
                                  · {watts(b.powerW)}
                                </Text>
                              ))}
                            </>
                          )}
                        </>
                      ) : (
                        <Text>Power data unavailable</Text>
                      ))}
                    {room === 'kitchen' ? (
                      <>
                        <Text>
                          Smoke index (synthetic) · {last?.smokeIndex ?? '—'}
                        </Text>
                        <Text>
                          Temperature · {last?.temperatureC ?? '—'} °C
                        </Text>
                        <Text>
                          LPG index (synthetic) · {last?.gasIndex ?? '—'}
                        </Text>
                      </>
                    ) : room === 'living' && household ? (
                      <>
                        {last?.activity && (
                          <Text>
                            Resident activity · {activityLabel(last.activity)}
                          </Text>
                        )}
                        {last?.perimeter&&view?<View>
                          <Text>{assessPerimeter(view.samples.slice(0,archive?cursor+1:undefined))?.title}</Text>
                          <Text>{perimeterFacts(last)}</Text>
                        </View>:<Text>
                          Front door · {household.doorOpen ? 'Open' : 'Closed'}{' '}
                          · {household.occupants} at home
                        </Text>}
                        <Text>
                          Simulated hour · {hourLabel(household.hour)}
                        </Text>
                        <Text>
                          Shelf item ·{' '}
                          {last?.itemPresent == null
                            ? 'Unknown'
                            : last.itemPresent
                              ? 'Present'
                              : 'Absent'}
                        </Text>
                        {entry && (
                          <>
                            <Text style={s.h2}>
                              {entry.review
                                ? 'Review entry time'
                                : 'Familiar entry time'}
                            </Text>
                            <Text>{entry.explanation}</Text>
                            {entryComparison(entry).map((line) => (
                              <Text key={line}>{line}</Text>
                            ))}
                            <Text>
                              Routine comparison · Observation {entry.seq}
                            </Text>
                          </>
                        )}
                      </>
                    ) : (
                      <Text>No sensor stream for this room.</Text>
                    )}
                    {incident && last && (
                      <View style={s.drill}>
                        <Text accessibilityRole="header" style={s.h2}>
                          {drillTitle(incident)}
                        </Text>
                        <Text>
                          {active
                            ? (incident.severity ?? 'Warning')
                            : 'Readings recovered'}{' '}
                          · {incident.source}
                        </Text>
                        <Text>{incident.evidence}</Text>
                        <Text>
                          Observation {incident.detectedSeq} ·{' '}
                          {incident.detectedSeq - 1} s
                        </Text>
                        <Text selectable>Incident {incident.id}</Text>
                        {visibleContacts(incident, last.seq).map((c) => (
                          <Text key={c.id}>{c.text}</Text>
                        ))}
                      </View>
                    )}
                    {!!household && room !== 'kitchen' && (
                      <Text>
                        In this room ·{' '}
                        {
                          household.residents.filter((p) => p.place === room)
                            .length
                        }
                      </Text>
                    )}
                  </View>
                  {archive && last && (
                    <>
                      <Button
                        title={events ? 'Hide timeline' : 'Event timeline'}
                        action={() => showEvents(!events)}
                      />
                      {events && (
                        <View style={s.panel}>
                          {timeline(archive, cursor).map((e) => (
                            <Button
                              key={e.id}
                              title={e.time + ' s · ' + e.label}
                              action={() => setCursor(e.index)}
                            />
                          ))}
                        </View>
                      )}
                    </>
                  )}
                </>
              )}
              {tab === 'Incidents' && !archive && (
                <View style={s.panel}>
                  <Text style={s.h2}>Cached runs</Text>
                  {loading && <Text>Opening saved runs…</Text>}
                  {rows.slice(0, historyLimit).map((r) => (
                    <Button
                      key={r.runId}
                      title={
                        r.runId + ' · ' + r.incidents.length + ' incidents'
                      }
                      action={() => {
                        setCursor(Math.max(0, r.samples.length - 1));
                        setArchive(r);
                        select(
                          r.samples.some(
                            (s) => s.household?.doorOpen || !!s.activity,
                          )
                            ? 'living'
                            : 'kitchen',
                        );
                        setZoom(false);
                      }}
                    />
                  ))}
                  {rows.length > historyLimit && (
                    <Button
                      title="Show earlier runs"
                      action={() => setHistoryLimit((n) => n + 6)}
                    />
                  )}
                </View>
              )}
              {tab === 'Insights' && (
                <View style={s.panel}>
                  <Text style={s.h2}>{view.inference}</Text>
                  <Text>
                    The clock rule flags entries from 22:00 to 05:59. The entry
                    model compares timing with 28 prior days. Positive
                    contributions raise the score. Without a model, hours seen
                    on fewer than 10% of calibration days prompt a quiet review.
                    A review never triggers an emergency.
                  </Text>
                  <Text>
                    Two high smoke readings trigger a warning. Concurrent heat
                    raises the priority. Sustained LPG readings or a missing
                    item after an entry are checked separately.
                  </Text>
                  <Text>
                    Drill calls and inbox deliveries stay inside the simulation.
                  </Text>
                </View>
              )}
              <Text selectable>Run {view.runId}</Text>
              <View style={s.row}>
                <Text>Alert sound</Text>
                <Switch
                  accessibilityLabel="Alert sound"
                  value={sound}
                  onValueChange={toggleSound}
                />
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </Dark.Provider>
  );
}
function styles(dark: boolean) {
  const ink = dark ? '#e5efeb' : '#293e35';
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: dark ? '#111b1d' : '#f6f6ed' },
    page: { padding: 16, gap: 12 },
    brand: {
      fontSize: 23,
      fontWeight: '700',
      color: dark ? '#b7edda' : '#27483e',
    },
    muted: { color: dark ? '#b0c6c2' : '#4f6056' },
    h1: { fontSize: 29, fontWeight: '700', color: ink },
    h2: { fontSize: 19, fontWeight: '600', color: ink },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
    },
    panel: {
      padding: 16,
      gap: 10,
      borderRadius: 14,
      backgroundColor: dark ? '#192628' : '#fffef7',
    },
    drill: {
      gap: 6,
      padding: 12,
      borderRadius: 10,
      backgroundColor: dark ? '#4a3422' : '#f9e9ce',
    },
    input: {
      borderWidth: 1,
      borderColor: '#9caea1',
      borderRadius: 8,
      padding: 10,
      color: ink,
    },
    button: {
      minHeight: 44,
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: dark ? '#527267' : '#afc3b5',
      borderRadius: 8,
      paddingHorizontal: 11,
      paddingVertical: 7,
    },
    buttonText: { color: dark ? '#a2e2ca' : '#285242', fontWeight: '600' },
  });
}
const night = styles(true),
  day = styles(false);
