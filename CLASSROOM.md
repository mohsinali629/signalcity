# Signal City · Instructor pack

## Set up the classroom

**Classroom ZIP** · Extract the entire folder. With Node.js 22.12 or later installed, run `node serve-classroom.mjs` in that folder, then visit http://127.0.0.1:4173/ and wait for **Offline assets ready**. This serves the included build without installing dependencies. If the port is busy, use `node serve-classroom.mjs 4174` and change the address to match. Keep the terminal open while the browser first loads the files. Press Ctrl+C to stop the server.

Use **Classroom → Low power** for integrated graphics. If your browser runs 3D entirely in software, select **Topology**. The protocol controls, trace and teaching content still work there.

See [the 17-lesson checklist](REVIEW.md) for a short exercise and comparison in every lesson.

Use the production build for offline work. From the project folder, run `npm ci`, `npm run build`, then `npm run preview -- --port 4173`. Open http://127.0.0.1:4173/ in a normal browser profile. Wait for **Offline assets ready** at the bottom of the page. The production service worker caches the local interface, script, stylesheet, artwork and programme audio. Keep the same browser profile, origin and port. Browser storage eviction or clearing the site removes the cache.

For a managed school site, serve the complete `dist` folder at the root of an HTTPS origin. Serve `sw.js` with a JavaScript MIME type and revalidation enabled. Deploy a complete build together. Each build uses a content-derived cache name. Reopen all tabs when a new worker is waiting. The development server serves live source and does not install the offline worker.

Open **Classroom** for a printable recap, evidence CSV, scenario JSON, lesson link, low-power rendering, presentation mode, concept lookup and reference links. Shared links identify the lesson and named profile. They omit typed searches and custom slider positions. The JSON includes the simulation seed, numerical handover policy and wave control values where applicable. CSV evidence includes event fields, which can contain the local query. Use fictional queries for shared work.

Keyboard users can tab to Network lab, choose a lesson with the arrow keys, then tab to Watch or the timeline. Enter activates a focused button. Outside form controls, Space toggles playback and left/right move between stops. Escape closes a dialog. Use Topology for device inspection without 3D. In the wave labs use Tab to focus sliders and arrows to adjust them. Demonstrate mute and the written observations before distributing headphones.

## Activities and answers

For earlier activities, see [web search and voice](INSTRUCTOR.md) and [networking](NETWORK-WORKSHEETS.md). For mobile, compare paging versus connected state in S08, identify the active radio after fallback in S09 and record the first sustained neighbour advantage in S10. A connected receiver skips paging. Fallback uses LTE. A transient advantage that expires before the timer completes does not trigger handover.

### S11 · What survives interference?

Use the same music segment, distance and noise. Compare the clean source, amplitude modulation (AM) and frequency modulation (FM) before selecting the broadcast filters. Freeze the scope. Identify the yellow AM envelope or frequency spacing marks. Turn off the bus receiver and check the home receiver. Repeat with the hill and more noise.

**Answer.** AM varies amplitude. FM varies instantaneous frequency. The receivers select independently. The audio is a processed example. Filter bandwidth, interference and signal strength all affect the comparison. An excessive AM depth folds the detected envelope.

### S12 · Recover a link

Compare the 100 MHz and 2.4 GHz wavelengths. Insert the wall in the infrared path. Restore service by moving the transmitter through the wall plane or opening the door. Repeat outdoors using the obstructed 18 GHz path. Try dish alignment and raising both masts.

**Answer.** The wavelengths are about 3 m and 125 mm. The optical model requires line of sight or an allowed ceiling bounce. Raising the masts improves clearance. The link budget adds gains and subtracts losses in decibels. These are teaching parameters, not surveyed coverage.

### S13–S16 · Controlled comparisons

1. In S13, record trunk and branch demand for three viewers. Explain why the provider can prune a branch after the final listener leaves.
2. In S14, compare the edge and remote paths with the same payload. Find where the overloaded server loses its advantage.
3. In S15, reconcile offered, served, queued and dropped traffic over one second. Identify the cost of favouring voice.
4. In S16, pause the controller. Identify which old flow survives and where a new session waits.

**Key.** Multicast uses 6 Mbit/s on the trunk, and individual streams use 18 Mbit/s. The shared branch still has three deliveries. In S14 the 32 ms compute queue more than offsets shorter propagation. In S15 each class must balance, and delivery cannot exceed 16,000 kbit in one second. Voice priority changes service order. The slice profile also limits admitted bulk traffic. Persistent controller rules survive a pause. The second media function accepts new sessions only when steering is available.

### S17 · Match-day objective sheet

Seed 517. Keep Bilal's west-sector call usable, return Amina's stadium result and preserve playback in three west-bank homes. Start with the clean baseline. Predict which services share the east-to-west crossing. Repeat with the cut, then choose one intervention from the table. Inspect the forwarding and application events.

| Evidence | Baseline | Cut | Intervention |
| --- | --- | --- | --- |
| Event ID and simulated time | | | |
| Call gaps, ms | | | |
| Search completion, ms or pending | | | |
| Westbound input, Mbit/s | | | |
| Minimum playback buffer, ms | | | |

**Marking.** Award one point for a valid observed event, one for a numeric result with units, one for a causal explanation of the selected fix and one for a realistic limitation. The on-screen check verifies evidence and text completeness. The instructor grades causal reasoning. Multiple remedies are valid.

**Key.** Three live copies, background downloads and voice offer 22.1 Mbit/s. A cut at 200 ms interrupts forwarding for 80 ms. The 16 Mbit/s path then faces 6.1 Mbit/s excess. Sharing one live copy reduces demand to 10.1 Mbit/s, leaving 5.9 Mbit/s before the separate 24 kbit burst. Priority protects voice under congestion but cannot remove a route outage. Local breakout shortens the search. Restoring the main link restores capacity.

**Model limits.** S15 and S17 use a deterministic one-second, 1 ms queue model, 1 kbit units and a 160-unit shared buffer. Voice arrives every 10 ms, followed by video and bulk traffic. Delays over 8 ms count as a missed voice interval. The player starts with 250 ms of content. The search retries missing units every 20 ms. A pending result has not completed within the observation window. The model excludes framing overhead, random traffic and adaptive transport feedback.


**Presentation test.** In headless Edge, keyboard activation after playback used the in-window presentation fallback. The controls fit at 1280 × 720 and the print test passed. Clicking Presentation from a fresh tab successfully opened native fullscreen. If the browser denies fullscreen, the lesson remains usable in the current window.
