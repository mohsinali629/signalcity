# Signal City

Start with the [17-lesson review](REVIEW.md) and [instructor pack](CLASSROOM.md). The compass opens the path layers. Expand Event trace in S01 to follow the marked SYN one hop at a time. Settings in S02, S03 and S15 include validated model inputs and previews.

An interactive, local Next Generation Networks teaching lab. Release A follows a search from Amina’s laptop across the river to a campus search service, then back through the home gateway to the browser. All city geometry, the document index and the protocol trace are built locally.

## Run the lab

Use Node.js 22.12 or later and npm. From this directory run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a static deployment, run `npm run build` and serve the contents of `dist/` from a web server. `npm run preview` serves the production build locally. The browser needs no account, storage access, external assets or network service. An initial dependency installation requires access to the npm registry.

## Try Release A

1. Enter a local search or choose **Search for River Park**. **Step by step** plays one stop, then holds. **Watch** runs through to the result. The fourteen timeline segments are seek controls.
2. In step 08, open the focused bridge router or select R2 in Topology. Inspect the prefix, next hop, link envelopes and hop limit. **Replay step** traces the request again. **Focus device** frames the physical equipment.
3. Turn **Follow camera** off during playback. The simulation continues at the current camera pose. Drag to orbit, right-drag to pan, and scroll or pinch to zoom. Dragging suspends follow. The compass offers camera presets.
4. Open **Scenario settings** to warm or expire DNS, reuse a connection, drop a response segment or fail name resolution. A warm repeat still performs a search. A missing local document produces an empty result page. A failed lookup stops before a connection is opened.
5. Open **Event trace** for individual event selection, protocol filtering and CSV export. **Devices** provides keyboard access to the same objects as the city and topology. **Notes** contains predictions, a glossary, sources and printable instructor notes.

Use Space for playback, left/right arrows for steps and Escape to dismiss a dialog. Backgrounding the tab pauses the lesson. Reduced-motion preference starts with a fixed camera. If WebGL is unavailable, the topology and lesson remain interactive.

## Release B networking lessons

Use the **Network lab** selector above the city. S02 starts offline and lets you select a teaching SSID, obtain a lease, test local and remote delivery, misconfigure the gateway and repair it. S03 models bridge and hill crossings with editable initial link states. The selected route, withdrawal and restoration appear in the trace. S04 runs the same query in three profiles. Compare IPv4/TCP with IPv6/TCP for addressing and IPv6/TCP with IPv6/QUIC for transport.

Each lesson supports Watch, Step, seeking, camera follow, topology, device inspection and protocol filtering. **Notes** opens a printable worksheet. The [activity pack](NETWORK-WORKSHEETS.md) includes all three exercises and an instructor key. In S01, choose **Bridge down · use hill route** to follow the marked SYN through R4.

Run the development server on port 5180, then run `node tests/network-browser.mjs` for all nine Release B configurations and the S01 backup route. Run `node tests/benchmark.mjs --release-b` separately for the Release A cold-search regression profile. Both use installed Edge and accept a development URL via LAB_URL.

## Verification

```sh
npm test
npm run typecheck
npm run build
```

For browser checks, run the development server at port 5173 and then run `npm run test:browser`. On Windows the test uses installed Microsoft Edge. On another system set `BROWSER_PATH` to a Chromium executable. Set `LAB_URL` to override the development URL. The development build exposes a read-only playback snapshot for the tests. Screenshots are written to `evidence/`.

## Model and authoring

- `src/engine.js` generates ordered events and independent state snapshots. Presentation speed never affects simulated time. All branches use a fixed fixture. Hop decisions read the longest matching prefix. TCP and UDP retain separate translation records.
- `src/content.js` defines the English stop catalogue, device directory, glossary and local index. To add a stop, provide a title, district, explanation and device ID, then emit events with its step index. The renderer follows device IDs independently of protocol.
- `src/city.js` creates the architectural diorama, reusable geometry, textures, markers and camera controller. Bind a new physical device ID to a world-space anchor. The current city is a compressed, original scene.
- `src/main.js` controls playback, focus, inspection and local experiment selection. An additional lesson needs its own event factory and catalogue registration in the player. The geometry renderer can be reused.
- The local HTTPS exchange is a teaching model. TLS uses labelled milestones, DNS uses an illustrative private hierarchy, and the loss branch groups retransmission. Times are scheduled examples. The model starts with an IPv4 lease, Wi-Fi association and configured provider neighbours. No packets are transmitted to the fictional addresses.

See [release progress](PROGRESS.md), [classroom activity](INSTRUCTOR.md) and [asset credits](ASSETS.md).

## Release C · Voice calls

Select S05, S06 or S07 from **Network lab**. Lift the handset, dial **204** with the keypad or number keys, and press **Call 204**. Check the line, answer, listen to the exchange, then hang up. **Audio** enables local tones and two captioned, synthetic speech samples. Calls use fictional numbers and require no microphone or external service.

**S05** follows the copper local loop and a digital trunk. Inspect ISUP reservation, ringing, answer and release, then try subscriber busy, no answer or trunk exhaustion. **S06** separates SIP registration and negotiation from RTP playout. Compare the same variable-delay packet with 20 ms and 60 ms buffers. **S07** maps SIP call control to ISUP and RTP media to a trunk slot. Compare a control failure with an answered call whose media path is interrupted.

Open the topology during a call to inspect endpoint, control and media functions. **Watch** automates the call; **Step by step** supports manual dialing and early hang-up. Audio, timings, codec calculations and jitter examples illustrate protocol behavior. The audio samples are locally rendered teaching clips.

Run `node tests/voice-browser.mjs` for the manual call journeys, `node tests/network-browser.mjs` for Release B, and `node tests/benchmark.mjs --release-c` for S01–S04 performance, with the development server at port 5180.
## Release D · Mobile calls

Choose S08, S09 or S10 in **Network lab**. **Scenario settings** changes the service profile. Start **Watch** for continuous playback or advance one step at a time. **Enable voice** plays the captioned teaching sample during the active media phase. Expand the event trace to inspect individual messages.

- **S08** compares LTE paging for an idle receiver against an existing radio connection. Try an unreachable receiver or missing IMS registration and inspect why voice setup fails.
- **S09** compares standalone Voice over New Radio with LTE fallback, unavailable service and an LTE-anchored non-standalone profile. Inspect N3 and N6 on the UPF path.
- **S10** follows Bilal across a compressed 54 m corridor. West and east cell power are plotted against position. Start with a 3 dB margin and 400 ms trigger. The brief advantage from shadowing expires before the normal switch. Change the margin or trigger to explore switching sensitivity. The short outage recovers, while the extended gap reaches the 600 ms drop deadline.

The power traces, −110 dBm threshold, speeds, timer samples and coverage discs are illustrative. Timing is stretched for playback. The audio uses the existing synthetic phrase on a loop. These profiles are local teaching examples.

With the development server on port 5180, run `node tests/mobile-browser.mjs` for the 11 mobile profiles and `node tests/benchmark.mjs --release-d` for the seven earlier default routes.

## Releases E through G

Select S11 or S12 for the interactive wave bench, or S13 through S17 for converged services and the match-day investigation. See the [classroom guide](CLASSROOM.md) for offline setup, activities, answers and model limitations. For offline playback use the production preview and wait for **Offline assets ready** before disconnecting.
