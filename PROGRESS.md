# Signal City release checklist

## Release A

- [x] Original riverside diorama, suspension bridge, home cutaway and Amina at her laptop, optical access, provider yard, resolver, campus service, and a bridge-side equipment rack.
- [x] Fourteen teaching stops with Watch, Step, previous, next, replay, scrub, pause and speed controls.
- [x] Local search index with ranked results and an empty state. Query text stays at endpoints in the trace.
- [x] Follows the marked connection request through the home gateway and R1, R2 and R3. Device inspection shows the selected prefix, next hop, translated tuple, TTL and changing frame envelopes.
- [x] Camera follow toggle, manual orbit/pan/zoom, camera presets, keyboard device directory, minimap and interactive topology.
- [x] Cold start, warm browser cache, warm resolver cache, expired cache, eligible connection reuse, DNS failure and repair, and one lost response segment.
- [x] Beginner and engineering descriptions, optional predictions with reasoning, searchable glossary, printable instructor material, event filtering and CSV export.

## Verification and evidence

`npm test` runs seven headless tests covering deterministic snapshots, addressing, routing, both translations, protected payload visibility, cache variants, empty results, failure and loss. `npm run typecheck` checks the simulation and lesson catalogue. `npm run build` produces a static production bundle.

`npm run test:browser` exercises the development build in Microsoft Edge with software WebGL. The test drives both playback modes to the rendered result, compares camera position and orbit target across the entire fixed-camera run, inspects the R2 decision, replays step 08, and verifies the DNS failure and repair path. The narrow-layout check uses a 390 × 844 viewport.

- [City overview](evidence/city-overview.png)
- [Riverside viewport](evidence/riverside.png)
- [R2 forwarding evidence](evidence/r2-decision.png)
- [Bridge router device close-up](evidence/r2-device.png)
- [Narrow layout](evidence/mobile.png)
- [Sample baseline, warm and failure traces](evidence/sample-traces.json)
- [60-second software-rendering profile](evidence/performance.json)

The baseline fixture emits 49 events, the warm-browser repeat emits 41, and the DNS-failure fixture stops after 13. The wide view and close-up were inspected visually at 1366 × 768. The close-up shelter was moved clear of vegetation and the bridge railing.

The production fallback was tested with `node tests/fallback.mjs` against the local preview server, with WebGL and browser storage disabled. A typed search, empty result, device lookup, keyboard selection and prediction all completed. The test observed zero external requests.

On the Intel Core i7-8565U test machine, headless Edge 159.0.4402.55 using the SwiftShader software renderer produced 120 animation frames in 60.10 seconds of cold Watch playback at 1366 × 768 and 1× speed. Mean frame time was 500.8 ms, median 499.7 ms and the 95th percentile 649.5 ms. This software-rendered configuration missed the classroom frame-rate target. This is the historical software baseline, saved in [software-baseline.json](evidence/software-baseline.json). The topology view provides a lightweight classroom option.

## Classroom laptop rendering

Headless Edge 159 on Intel UHD Graphics 620 using Direct3D 11 completed the entire cold search with Follow enabled, 1× Watch playback, 1366 × 768 and device pixel ratio 1. The browser returned the River Park results in both runs. Frame intervals were sampled with requestAnimationFrame from playback start through the final teaching stop.

| Build | Mean FPS | Median frame | 95th percentile frame |
| --- | ---: | ---: | ---: |
| [Original GPU run](evidence/gpu-before.json) | 59.95 | 16.7 ms | 16.9 ms |
| [Optimized GPU run](evidence/gpu-after.json) | 59.90 | 16.7 ms | 16.8 ms |

Both runs reached the 60 Hz refresh cadence. The renderer uses diffuse lighting on opaque architecture, simpler distant tree crowns, and an adaptive drawing-buffer resolution during movement. The detailed models and facade textures are retained. Stationary inspections use the original resolution. The water retains its specular material.

Using the same 60-second software benchmark as the original release, SwiftShader improved from 2.00 to 3.85 FPS. Mean frame time fell from 500.8 to 259.5 ms, and the 95th percentile fell from 649.5 to 333.1 ms. Software-only 3D remains below the 30 FPS classroom target. See the [original](evidence/software-baseline.json) and [optimized](evidence/performance.json) profiles.

Run the development server and point LAB_URL at it, then run `node tests/benchmark.mjs` to repeat the full GPU route with installed Microsoft Edge. The software regression suite uses `npm run test:browser`.

## Release B · Networking lab

Release A regression on Intel UHD Graphics 620 at 1366 × 768 in Edge 159 sustained **59.92 FPS** across all fourteen cold-search stops with Follow enabled. Median frame time was 16.7 ms and the 95th percentile was 16.9 ms. The previous optimized run measured 59.90 FPS and 16.8 ms at the 95th percentile. Both rendered the expected results. [Release B regression profile](evidence/gpu-release-b.json)

- [x] S02 joins either teaching SSID, performs DHCP Discover/Offer/Request/Acknowledge, demonstrates local and remote ARP targets, and tests a wrong gateway followed by repair.
- [x] S03 models primary and backup spans, propagation of link-state changes, least-cost route installation, packet loss, withdrawal and restoration. All four starting link combinations are selectable.
- [x] S04 compares IPv4/TCP, IPv6/TCP and IPv6/QUIC. Each profile carries two independent 1,200-byte responses with the same lost results packet. Trace fields show when the map can be released.
- [x] The original web-search fixture has a bridge-down repeat. The marked SYN and return packets traverse R4. The inspector shows the next hop on the backup transit subnet.
- [x] All nine B configurations completed in headless Edge. Browser checks exercised the topology inspectors, worksheet dialogs, return to S01, backup forwarding decision and final search results. Thirteen engine tests, type checking and the production build passed.
- [ ] Observe a learner predicting the ARP target and R4 route before revealing the evidence. The [worksheets and answer key](NETWORK-WORKSHEETS.md) provide the observation tasks.

## Boundaries and next work

Scene distances, materials, addresses, link rates and timings are illustrative. Visited DNS servers are grouped in a resolver inset. The service ranks a four-document local index. The project does not contact a search provider. The simulation groups TLS, loss recovery and background indexing at teaching scale. The baseline uses the bridge route in both directions.

Student observation, physical touch-device validation, and projector testing are pending. The observation script is in INSTRUCTOR.md. Next, run the S02/S03 prediction tasks with a learner and record their reasoning before starting Release C.
## Release C · Voice calls

- [x] S05 market kiosk, moving handset and caller, keypad and keyboard dialing, exchange signalling, reserved time slot, ringing, answer, captioned two-way speech, release and early hang-up.
- [x] S06 office phones, registration, SIP/SDP, RTP sequence and timestamp fields, short and long playout buffers, late-packet illustration and BYE.
- [x] S07 IP-to-booth call with separate signalling translation and media conversion. Busy, control failure and interrupted media produce distinct traces.
- [x] Browser tests manually dialled 204 and cleared all 13 call configurations. Additional checks covered early release, decoding all packaged speech files, successful media only after answer, and cleanup after failed setup.
- [x] Seventeen engine tests, type checking, and the static build passed. All nine networking configurations and the web-search backup route were exercised in Edge.

[Market booth and handset controls](evidence/telephone-booth.png). The voice cases use synthetic speech, illustrative event timing and a single modelled trunk slot. See the voice activity in INSTRUCTOR.md for predictions, evidence and answers. Classroom listening and learner observation remain pending.
Final Release C regression run in Edge 159 on Intel UHD 620, 1366 × 768, 1× Watch with Follow enabled: S01 51.18 FPS, S02 41.95 FPS, S03 45.28 FPS, S04 41.10 FPS. All four completed above the 30 FPS classroom target. S01 previously averaged 59.92 FPS. Raw reports are in evidence/gpu-release-c-S01.json through evidence/gpu-release-c-S04.json.
## Release D · Mobile

- [x] S08 LTE registration, paging, dedicated bearer, two-way voice, unreachable receiver and missing IMS.
- [x] S09 standalone voice, LTE fallback, unavailable voice and non-standalone comparison.
- [x] S10 connected-mode handover with a bus, obstruction, margin, trigger timer, short gap recovery and extended gap drop.
- [x] All 20 engine tests, simulation type checking and static build passed. The Edge browser suite exercised four LTE, four 5G and three mobility profiles.

### Release D regression measurements

Default Watch routes with Follow enabled at 1× on Intel UHD 620 in headless Edge 159, 1366 × 768, device pixel ratio 1. Values are animation callback timings for the whole lesson. Each run checked all stops and the final visible result.

| Lesson | Mean FPS | 95th percentile frame time |
| --- | ---: | ---: |
| [S01 Search](evidence/gpu-release-d-S01.json) | 57.55 | 16.9 ms |
| [S02 DHCP](evidence/gpu-release-d-S02.json) | 58.77 | 16.8 ms |
| [S03 Routing](evidence/gpu-release-d-S03.json) | 59.58 | 16.8 ms |
| [S04 Modern web](evidence/gpu-release-d-S04.json) | 59.97 | 16.9 ms |
| [S05 Booth](evidence/gpu-release-d-S05.json) | 58.74 | 16.9 ms |
| [S06 IP voice](evidence/gpu-release-d-S06.json) | 60.01 | 16.8 ms |
| [S07 Gateway](evidence/gpu-release-d-S07.json) | 56.33 | 17.0 ms |

Next classroom check: ask a learner to explain the LTE fallback path and predict the impact of raising the connected-mode handover margin. Human testing remains pending.

## Classroom release verification

- [x] E · S11 and S12. Tuning, Web Audio output, mute, scopes, obstacles and restored paths. Dedicated 2D diagrams and simulated receiver effects. No physical RF measurements.
- [x] F · S13 through S17. Shared trunk load, edge timing, queue accounting, service control, failure and recovery comparisons, downloaded evidence.
- [x] G · Offline production build, printable recap, teacher materials, keyboard playback, presentation and low-power controls.
- [x] npm test (29 passed), npm run typecheck and npm run build. Edge browser scripts run with node tests/waves-browser.mjs, node tests/presentation.mjs and node tests/classroom.mjs. All 17 lessons ran offline after initial caching with no external requests or page errors. Checks used default scenarios plus selected variants. Presentation used a simulated 1280 by 720 display.
- [ ] Physical projector and beginner trial. On the target laptop, check back-row caption visibility and audio. Ask a beginner to identify the first hop, distinguish signalling from speech, then restore a blocked path and explain the change. Record misunderstandings and retest after revisions.

## Final lesson review

[Lesson checklist and outstanding design details](REVIEW.md) · [Instructor pack](CLASSROOM.md)

- [x] Ran `npm test` with 48 passing checks, `npm run typecheck` and `npm run build`. The build includes roughly 2.06 MB of files before compression. Vite warns about the 663 kB bundled script, approximately 189 kB gzipped.
- [x] Tested networking, calls, AM/FM, propagation and the no-WebGL fallback with the browser scripts in tests. The software-renderer regression also completed all 14 search stops, verified Follow Off, inspected R2 and exercised cached DNS and failure recovery.
- [x] Ran `node tests/classroom.mjs` against the production preview with networking disabled after precaching. Reloaded every lesson. Watched S01–S10 and S13–S17 at 4× with Follow on and low power. Opened S11 audio, checked plotted data and retuned. Blocked and restored S12. Verified S17 exports. [Per-lesson timings](evidence/offline-timings.json) range from 54.5 to 60.0 FPS for the 15 timeline lessons. S11 and S12 use separate interactive canvases without a timed route.
- [x] Tested presentation, keyboard navigation and printing in headless Edge. These automated tests cover a simulated display, not the classroom hardware.

### 14-stop camera-follow benchmark

Headless Microsoft Edge 159.0.4402.72, Intel UHD Graphics 620 via D3D11, 1366 × 768, device pixel ratio 1. Cold S01 Watch, Follow on, 1×, development server. Each row is one complete run. Animation callback intervals approximate display cadence. They are not GPU timestamps.

| Run | Duration | Mean FPS | Median | 95th percentile |
| --- | ---: | ---: | ---: | ---: |
| [Before review](evidence/gpu-pre-review.json) | 62.90 s | 56.36 | 16.7 ms | 19.3 ms |
| [Final adaptive](evidence/gpu-final.json) | 62.77 s | 55.52 | 16.7 ms | 33.3 ms |
| [Final low power](evidence/gpu-final-low.json) | 62.70 s | 57.59 | 16.7 ms | 16.9 ms |

Reproduce with `node tests/benchmark.mjs --final` and `node tests/benchmark.mjs --low --final` against port 5180. The added detail comes with a small mean FPS reduction at default settings. Low power delivered more consistent frames in these runs. The forced [SwiftShader run](evidence/performance.json) managed about 2 FPS at a median of 500 ms. Use Topology on software-only systems.

The final S10 regression includes the no-serving-cell state on drop. S03 keeps traffic on the hill if the selected costs already favoured R4 before the bridge cut. The final browser suite exercises all 20 service profiles in the topology, validation, per-hop SYN inspection, the underground key and narrow-screen skill checks. Native fullscreen worked on a fresh click. Keyboard-only presentation after playback used the in-window layout in headless Edge. Both primary controls fit at 1280 × 720.
