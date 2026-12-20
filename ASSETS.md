# Asset manifest

The Signal City project supplies original procedural city geometry, architectural surface textures, street furniture, vehicles, people, logo, interface icons and local lesson text. The scene is generated from source in `src/city.js`. Facades, water and equipment labels use locally generated canvas textures. No external map, font, photograph, audio or model is fetched by the application.

Three.js and its OrbitControls addon are distributed under the MIT license. The dependency is pinned in package-lock.json and its [license notice](public/THREE-LICENSE.txt) ships with the static build. Original project artwork and source are supplied to the project owner. Third-party packages retain their own licenses.

Release C adds an original procedural red kiosk, handset, local keypad tones and captioned speech. The original dialogue in public/caller.wav and public/reply.wav was rendered with the installed Windows speech synthesizer. public/caller-gap.wav uses the same caller clip with one 20 ms silent interval for the late-packet illustration.

## Broadcast lab

The local North Hill announcement in public/studio.wav uses Windows speech synthesis with an original script. public/sunset.wav is an original procedural instrumental. The waveforms and propagation diagrams are generated in the application. No live radio streams are required.
