# Anadol P2 / Otosan 500 pickup — Blood model v3

Single-cab early 1970s Otosan 500 / P2 pickup interpretation, rebuilt from scratch. The preceding v2 viewer was rejected for body seams and wrong proportions; **do not reuse its geometry source as a starting point**. This rebuild lives in `anadol-p2-rebuild` on `task/anadol-p2-rebuild`, based on `task/anadol-p2` at 887522b.

Sources/context: supplied user photographs of early pickups (blue, green/brown, rear three-quarter), internet lookup `https://anadolturkey.com/web/en/models/p2.html` (single-cab fiberglass cab + steel box; 1971–75 round lamps and chrome bumper; later SL rectangular lamps), and `https://auta5p.eu/lang/en/katalog/auto.php?idf=Anadol-Pikap-P2-500-655` (1972 pickup dimensions: 4300 mm, 1645 mm, 1440 mm pickup height, 2565 mm wheelbase). This is stylised code sculpture, not a scan, blueprint-accurate replica, or mechanics model. Blue is the hero colour; no photographic texture decals are used.

## How it is built

All mesh/geometry generation is Blood (`anadol/lib.blood`, `body.blood`, `cab.blood`, `wheels.blood`, `front.blood`, `cargo.blood`, `main.blood`). 10 f32 per triangle vertex: position xyz, normal xyz, linear RGB, surface kind. No runtime texture/image needed. Blood exports `anadol_model`, `anadol_capacity`, and `anadol_version` (3). Three.js (vendored locally) only handles camera/zoom/front/side/rear/wireframe/auto-rotate, scene setup, lights, and final presentation.

Geometry scope: separate lofted side flanks with real wheel openings, crowned bonnet, chromed front grille + two round lamps + amber indicators, single chrome front bumper, one wide side door each side, rounded roof and A/B pillars, shallow wraparound front screen, closed rear wall with rear screen, roof drip rails, side mirror, door handles, vertical door seams, open cargo box with inner walls, raised bed sides, wood slat floor and wheel boxes, closed drop gate with chrome hinges/ribs, red/amber tail lamps, no rear bumper (authentic early P2), 4 detailed cylindrical tyres/rims. Fine chrome parts use small ellipsoids. No photographic planes.

**Chosen presentation:** v3 has `100,974` triangles / `302,922` vertices in actual WASM output, up from 195k in earlier v2. The new body avoids the disconnected stretched cars/overlaps that broke the prior attempt. There is an observed offset in model bounds (x -2.78 vs intended front +2.2, y -0.33; wheels/arches were later tuned). On the final views, the cab reads as an upright single-cab pickup and the cargo bed is a separate box; there are remaining cosmetic flaws (some cab-side surface overlap, cab too tall relative to a true P2, simplified mirror/wheel details). Do not claim this is finished museum quality. It is a better, usable stylized pickup model; no open door/tailgate animation, no interior, no exact mechanics.

Native tests (`blood check`, `blood test`, `blood lint` = 0 findings) pass. The browser loads only versioned JS/CSS/WASM URLs. Build commands:

```sh
cd anadol
blood check
blood test
blood lint
blood build anadol --target wasm32-unknown-unknown --emit cdylib -o ../web/anadol.wasm
cp main.blood ../web/anadol-source.blood
```

Expected metadata verified in Playwright at desktop: `anadolDebug.version=3`, `triangles=100974`, `vertices=302922`, `error=''`, `rotate` changes yaw and browser reports zero page errors. Linux VPS browser screenshots use CPU WebGL (SwiftShader), so no claim about hardware-GPU frame rate.

Published: https://basketball.13-140-153-128.sslip.io/anadol.html. Files: `anadol.html`, `anadol.css`, `anadol.js`, `anadol.wasm`, `anadol-source.blood`; shared `vendor/three.module.js` already present. No dwarf/basketball files modified. Backup of prior viewer resides in `/root/anadol-deploy-backups/`.
