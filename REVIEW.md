# Signal City · Lesson review

Use the numbered selector. On timeline lessons, compare a profile in Scenario settings, then expand the trace and step through individual events. Click a row to inspect the decision. The compass menu controls the city layers. The optional skill check below each lesson keeps progress in memory for this tab only.

| Lesson | Evidence to reproduce | Comparison or repair |
| --- | --- | --- |
| S01 Search | Expand the trace and follow SYN-1 through R2. Inspect its forwarding fields and nested headers. | Repeat with the bridge down, a DNS timeout, or cached resolution. |
| S02 Joining | Check DHCP order and the two ARP targets. Change the laptop host and prefix in the preview. | Leave the printer local and break the gateway. Restore the lease. |
| S03 Routing | Compare R2 and R4 before the cut. Change the per-link costs to 35 and 20 to prefer R4 with both links up. | Withdraw both crossings, restore and verify the selected cost. |
| S04 Modern web | Compare IPv6 discovery and the map stream release time. | Contrast loss under TCP and QUIC. |
| S05 Booth | Lift, dial 204, answer, inspect slot 7, release. | Busy, no answer and full trunk each end with a free slot. |
| S06 IP voice | Inspect SIP and RTP independently. Compare late arrivals with the playout deadline. | Try jitter, a larger buffer and silent media. |
| S07 Gateway | Identify the signalling translator and media gateway. | Compare failed setup with answered but silent speech. |
| S08 LTE | Compare idle and connected paging. Follow the user path in both directions. | Test unreachable receiver and missing IMS registration. |
| S09 Standalone 5G | Compare the UPF user path with AMF and SMF decisions. | Disable VoNR with and without LTE fallback. Compare the NSA anchor. |
| S10 Mobility | Compare power, margin and timer while crossing. | Short outage recovers. Extended outage drops the call and removes the serving link. |
| S11 Radio | Compare the source, AM and FM, change programme and detune one receiver. | Retune and repeat with sound muted. |
| S12 Propagation | Place a wall on an optical path and compare radio and infrared. | Open the path, then check rooftop clearance. |
| S13 Video | Count shared and independent trunk copies. | Constrain the on-demand segment transfer and check rebuffering. |
| S14 Edge | Follow the crossing sensor to the display. Compare each latency component. | Overload the edge and compare raw samples with counts. |
| S15 Scheduling | Reconcile bits in each class and change queue capacity. | Compare FIFO, bounded voice priority and admission under two slices. |
| S16 Programmability | Separate policy installation, placement and draining. | Pause control and check old versus new sessions. |
| S17 Match day | Trace the westbound speech leg, cut and reconvergence. Export CSV and JSON. | Compare multicast, priority, local search, radio impairment and restoration against the clean run. |

## Scope and classroom checks

The city is a compressed diorama. The underground layer is a sectional overlay. The signal paths illustrate selected events and can aggregate intermediate equipment. The depicted rack, phone animations and mobile core are teaching models. The wave benches use their own 2D diagrams and controls. They do not implement the full city playback or a real RF receiver. The fibre calculator is a separate worked example. Changing it does not reschedule the trace. Scenario links carry named profiles, while JSON records additional settings.

The advanced interaction list in the design brief remains partly implemented. Examples include free walking with building collision, draggable topology layout, detailed live ports on every device, fully articulated actors and a remote-handset camera inset. Instructor review is needed for free-text reasoning. A real classroom, projector and assistive-technology trial remain pending. See [the classroom pack](CLASSROOM.md) for the lesson keys and [progress](PROGRESS.md) for the beginner test script.

## Reproduce the review

From the project directory, use `npm run dev -- --port 5180 --strictPort` and `npm run preview -- --port 4173 --strictPort` in separate terminals after building. The scripts use Playwright Core and installed Microsoft Edge. In a PowerShell terminal run the following. For consistent frame measurements, run one benchmark at a time and keep other GPU workloads closed.

```powershell
$env:LAB_URL = 'http://127.0.0.1:5180/'
npm test
npm run typecheck
node tests/benchmark.mjs --final
node tests/benchmark.mjs --low --final
node tests/network-browser.mjs
node tests/mobile-browser.mjs
node tests/voice-browser.mjs
node tests/waves-browser.mjs
node tests/fallback.mjs
node tests/browser.mjs
node tests/final-browser.mjs
node tests/presentation.mjs
node tests/classroom.mjs
```

The development server exposes a test-only state getter. The production checks use the visible UI, browser events and the offline cache. The final browser check seeks each service profile, tests the 390 px layout and exercises configuration and the underground layer. The offline check runs each default lesson from a fresh page after the first successful cache installation. The software test is intentionally slow.
