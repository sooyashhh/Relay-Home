import type {WatchEvent} from './watch';
import {shouldCapture} from './protection';

type Kind=WatchEvent['kind'];
const explanation:Record<Kind,string>={
  intrusion:'A tracked person crossed the entry line inward and stayed inside the protected area.',
  recovered:'Two fresh camera checks confirmed that video resumed.',
  armed:'The watch started with a fresh reference view.',
  disarmed:'The watch accepted a disarm request. Detection ended.',
  interrupted:'The previous watch ended unexpectedly. The camera may need attention.',
  changed:'The marked area stayed different from its starting view. Check whether the item moved.',
  movement:'The detector saw continued movement inside the selected area.',
  obscured:'The camera lost visible detail. Darkness, glare or a covered lens can cause this.',
  lost:'The watch stopped receiving fresh camera frames. Check power and the connection.',
  doorPass:'Motion crossed the marked doorway. Check who entered or left.',
  windowPass:'Motion crossed the marked window. The direction and cause are unknown.',
  secondPass:'Another crossing followed the first. The visitor allowance covers one passage.',
  doorChange:'The door area looked different for at least five seconds.',
  windowChange:'The window area looked different for at least five seconds.',
  disturbance:'The detector saw separate bursts of movement close together at an opening.',
  sustained:'Movement continued near the opening. Check what was moving.',
  sceneShift:'Changes outside the marked area suggest a moved or obstructed camera.',
  detailChange:'The local pattern around the opening changed. Check the frame and latch.',
  expected:'The watch recorded one previously allowed passage.',
  personSeen:'The camera detected a person without a confirmed family match.',
  unmatched:'The face did not match an enrolled profile. A poor viewing angle can cause this.',
  groupSeen:'The camera could not isolate one person. Check the group.',
  familySeen:'A possible family match was logged. Independent area alarms remain active.',
  visionLost:'Person or face analysis was interrupted. Detection coverage may be reduced.',
  replayRisk:'The face check flagged possible presentation of a photo or screen. This can be a false warning.',
  loitering:'Unconfirmed presence lasted beyond the current protection threshold.',
  returnVisits:'Several presence episodes occurred in 90 seconds. They may involve different people.',
  repeatAttempts:'Separate bursts near an opening reached the mode threshold within 90 seconds. Intent is unknown.',
  possibleFall:'A person went from upright to a sustained low posture. Check on the person. No emergency call was placed.',
};
export function describeEvent(kind:Kind){
  return {reason:explanation[kind]??'Review the activity at the camera.',
    policy:shouldCapture('priority',kind)?'Eligible for an encrypted still if enabled. Check the camera device for availability.':
      'Current policy excludes this event from snapshots.'};
}
