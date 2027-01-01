# Relay Home design system

Permanent homeowner design direction • 28 Dec 2026 IST. Every new session reads this before frontend work, together with AGENTS.md and HANDOFF.md. This supersedes conflicting visual preferences. All existing engineering, privacy, security, safety, functional and accessibility requirements remain.

## Product intent

Build for a homeowner checking a live entrance, investigating an alert or asking for help under stress. Feel calm, cinematic and precise. Use Phantom Wallet as the reference for hierarchy, dark surfaces and lavender emphasis. Add spatial depth through foreground controls and real camera imagery. The mobile-first responsive PWA is the primary interface across iPhone, Android and desktop. Reuse the existing React components, CSS, icons and libraries. Keep the headless Windows AI hub, Android native capabilities, electrical protection and one-click start. No new Windows frontend, separate mobile UI, heavy 3D engines or unnecessary dependencies.

## Six principles

1. **Visual hierarchy**. Give each screen one dominant focal point. Let scale, contrast and whitespace communicate urgency. Keep detailed settings behind explicit controls. Avoid repeated cards and dashboard clutter.
2. **Eight-point grid**. Align content to a common gutter. Use the 4, 8, 16, 24, 32, 40, 48 and 64 px tokens for spacing. Allow fluid sizing, optical offsets, safe areas and native scene geometry.
3. **Typography**. Use locally delivered Inter or Geist with system fallback. Express the primary protection state at 48–64 px, easing down for long translations and narrow screens. Restrained weights, clear headings, readable body and subtle secondary information. Allow wrapping, scaling and zoom.
4. **Full-bleed immersive hero**. The live camera feed fills the monitoring surface to its edges. Overlay only essential information, using subtle atmospheric gradients to maintain contrast. Provide immediate access to the entire unobstructed frame. Keep marker and gate coordinates aligned with the uncropped image. Never substitute stock imagery or stale pixels when live video is unavailable.
5. **Layered glass**. Float controls over content with restrained translucent panels, thin semi-transparent borders, soft shadows and subtle backdrop blur. Use a legible opaque base before progressive enhancement. Restore solid backgrounds with reduced transparency or high contrast. Do not blur the video itself.
6. **Ambient lighting**. Midnight navy and deep charcoal form the environment. Add subtle light near active content, with soft contextual colour transitions. Reserve emergency red for critical states. Avoid neon, excessive gradients and ornamental glass.

## Shared tokens

| CSS token | Value | Role |
|---|---|---|
| --midnight | #090E1D | Canvas |
| --charcoal | #151622 | Solid surface |
| --lavender | #AB9FF2 | Selection and primary action |
| --white | #F5F5FA | High emphasis text |
| --amber | #E9AC64 | Attention and degraded coverage |
| --critical | #FF747E | Critical alarms and emergency state only |
| --s1 / --s2 / --s3 / --s4 | 4 / 8 / 16 / 24 px | Detail, controls, gutters, groups |
| --s5 / --s6 / --s7 / --s8 | 32 / 40 / 48 / 64 px | Section and control rhythm |
| --status / --heading / --body / --caption | fluid 48–64 / 24 / 16 / 14 px | Type scale |
| --quick / --settle / --sheet | 180 / 240 / 320 ms | Interaction timing |

## Component conventions

- Home puts the live view first with a floating protection pill, large status and compact system health. Use minimal circular icon controls, a floating lower security panel, clear mode selector, reachable SOS and floating bottom navigation. Adapt to landscape, tablet and desktop using the same content and actions. Keep hardware and connection details secondary. Camera-off and loading states must explain the next action.
- Use consistent minimalist line icons with accessible names. Buttons must be keyboard operable and visibly focused. Aim for 48 px touch targets, minimum 44 px. Respect safe areas and avoid fixed navigation obscuring focus or critical actions. Never rely on colour alone. Preserve PIN, consent, trust, QR approval, camera indicators and explicit alert actions.
- Bottom sheets expand naturally. Use subtle spring easing on press, animated state changes and 180–350 ms transitions. Prefer opacity and transform. Honour reduced motion, reduced transparency and forced colours. No motion required to understand state, no continuous decorative animation. Never delay emergency actions or live analysis.
- Apply the same system to onboarding, pairing, cameras, incidents, electrical lab, emergency response and settings. Keep real alerts, replay, practice, uncertain detection, unavailable analysis and disconnected status distinct. Preserve the lab and all established workflows. Avoid generic AI dashboards, excessive cards, decorative borders, emoji icons, oversized ornament and gratuitous gradients.

## Implementation and verification

Implement incrementally alongside critical engineering without interrupting active tests. Keep shared styling in apps/web/home, with shared gate components in apps/web/src. No external font calls, extra telemetry or camera caching. Check actual browser renders at 390 × 844, tablet and desktop, plus 320 px layout. Inspect text contrast, video clarity, full-frame access, loading, navigation, alerts, modes, touch targets, keyboard focus, responsive overflow, overlay placement, reduced motion, opaque fallbacks and rendering cost. Exercise real isolated camera pipeline and existing browser suites. No private imagery in Git.

### Progress

28 Dec • Permanent direction recorded before implementation. Next apply tokens, type and interaction rules to the shared PWA, then refine monitoring with the existing live feed. Continue detailed surface reviews across remaining flows.

28 Dec • Delivered local Inter, shared palette, typography, motion, opaque fallback, navigation and sheets across the PWA. The monitoring surface uses the current frame behind the status and an uncut foreground, clear-view control, amber tentative key, mode selector and entrance editor. CSS reserves space for the mobile dock. Reviewed renders at 320, 390, 768 and 1366 px, including a night frame with three confirmed markers and one uncertain marker. Automated intermediate 1024 px check passed. Reproduce with npm.cmd run build then .\node_modules\.bin\tsx.cmd scripts/monitor-layout.ts after evidence/entry/night-tracks.md. Keep outputs local. Further work includes enlarged type, physical Safari/Android and deeper secondary flows.

28 Dec • Visible monitoring requests fresh RTSP preview at the established 350 ms phone interval. Retain lower traffic on other tabs, in background and with data saver. Check for at least four loopback updates in three seconds. No prediction or marker carried across unmatched frames.

28 Dec • Final cadence check, rendered night RTSP stream, homeowner camera release, QR approval, emergency sheet, electrical lab and 3D drill verified in Chrome. The GPU test measures the worker separately. Keep the preview labelled as sampled footage and uncertain tracks separate from alerts.

28 Dec • Lab > Recording uses the shared gate overlay, compact source label, frame stepping and event list. Preserve central video visibility at 390 px, separate local file choices and the unobstructed toggle. Browser checks at 320, 390, 768 and 1366 px.

28 Dec • Single shared LabTools for production and examination. The electrical view uses a responsive power triangle, two duration meters and three explicit fault presets. Results shows one experiment at a time with zero-based paired bars and textual equivalents. Reviewed .relay-cache/exam-check images at phone and projection scale.

29 Dec • Lab → 3D home keeps the existing room quiz and adds Visitor, Door, Window and Sensor. Use status text, a time-stamped decision list and the room highlight together. Reviewed forced entry at 390 px, contact loss at 320 px, window at 768 px and visitor at 1366 px. Transitions use one shared plan and its existing static fallback.

29 Dec • Wait for the completed incident dialog animation before capturing the 390 px browser fixture. Keep private browser renders outside Git. Preserve the distinction between recorded results and active monitoring.

29 Dec • Results reuses the current chart, typography and switcher. One inline action with a 44 px touch target changes the run or unit. Labels name each detector on the event view. Checked 320, 390, 768 and 1366 px, including precision, misses and timing qualifiers.

29 Dec • Results → Alert extends the existing experiment switcher. One dominant outcome, four aligned readings, separate receipt area and disabled dispatch by construction. Reviewed 320, 390, 768 and 1366 px in the shared lab.

29 Dec evening • The final guide follows the existing responsive Results → Alert and Night controls. Keep the captured PowerPoint views local. No visual redesign required for the field worksheet.

29 Dec • First-time trust, QR scan and explicit approval now have a single primary action, tabular comparison digits, countdown and expandable help. The lab emphasizes the waveform, active power and breaker state with quiet navy surfaces. Reviewed the 320/390/768/1366 px onboarding views, phone/tablet/desktop lab and monitoring renders, clear footage, focus, contrast, touch sizes and reduced motion. Keep QR claims and live images out of public artifacts.

30 Dec • Exam audit paired phone and projection widths. Keep four-cycle time span, separate RMS scales, undefined PF at zero VA and actual fault duration legible. An active SOS action in the connected lab needs visible feedback even though local simulation controls do not dispatch.

30 Dec • Inspected paired mobile/desktop screenshots of onboarding, monitor, setup, coverage, editor, alerts, incident sheet, settings and all lab tools. Retested 390 px edit completion and Arm entrance above the dock. Noncritical permission denial uses amber. The connected Lab now shows initial SOS status. Up-to-date desktop and mobile screenshots remain in .relay-cache/monitor-layout and .relay-cache/exam-check.

30 Dec • Final RC review inspected the Windows setup light and dark views, recorder, denial and sharing, offline room quiz and alert views. Preserve local projector-readable screenshots for QA only. Further presentation-room verification requires the students.

1 Jan 2027 • Reuse Watch for above the phone feed. Local view shows the live camera with fixed zone geometry. Show hub analysis switches to sampled frames with matching markers. Inspect phone-whole, phone-theft-mirror and phone-whole-desktop in ignored cache.

1 Jan 2027 • Shared Recorded CCTV intake uses one lavender Choose CCTV video action, a labelled no-dispatch state, full uncropped player, timeline and local acknowledgement. Mobile stacks controls and desktop uses two columns. Checked 390, 820 and 1366px screenshots. Refined gate contrast, selection visibility and jump to frame.

1 Jan 2027 • Final renders reviewed for laptop intake and ordered home actions, paired mobile event detail and tablet entrance selection. Keep the previously analyzed two-file form separate and out of the way while testing a direct clip.
