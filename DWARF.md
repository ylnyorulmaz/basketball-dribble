# Iron & Ember — animated Blood character

## Scope

Reference-inspired dwarf character, no terrain/pedestal/grass geometry. The original miniature's helmet, braided beard, mail, clothing, hands and decorative fantasy rifle remain. No basketball files are changed.

## Source of truth

- `dwarf/main.blood`: procedural mesh, with part/material ID encoded in the tenth float. There are ten occupied rig parts; slot 2 is reserved. Model is 191,352 vertices / 63,784 triangles.
- `dwarf/animation.blood`: breathing, head scan, aimed weapon pose, recoil, muzzle-effect envelopes and analytic two-bone arm IK. Export `dwarf_pose(t, aim, shot_age, output)` writes 36 floats. Negative shot age means no shot.
- `web/dwarf.js`: user controls, input smoothing, material-group transfer, application of the Blood pose as rigid/limb matrices, studio lighting, flash/smoke rendering and orbit camera. No character primitives are created in JS. Boots remain grounded while the upper body breathes.
- `scripts/verify-dwarf.mjs`: real WASM execution, geometry finite-value/part checks, no-base lower-bound check, 45 pose samples and arm-length/shot-envelope assertions.

Rendering uses locally vendored Three.js. Software GPUs reduce rendering resolution and disable shadow maps; animation uses a bounded simulation delta so the firing sequence is not skipped on slow devices. Hardware-GPU smoothness was not benchmarked on this VPS.

## Build and verification

From `dwarf/`:

```sh
blood check
blood test
blood lint
blood build dwarf --target wasm32-unknown-unknown --emit cdylib -o ../web/dwarf.wasm
cp main.blood ../web/dwarf-source.blood
cp animation.blood ../web/dwarf-animation.blood
```

From repository root:

```sh
node --check web/dwarf.js
node scripts/verify-dwarf.mjs
```

Results: four native tests pass, zero lint findings; 45 finite WASM poses pass. Maximum sampled arm-length error is below 0.000001 model units.

## Controls

- Idle / I: lower weapon, breathe and glance.
- Aim / A: smoothly raise/level rifle and turn head. Click again to lower.
- Fire / Space: raise if necessary, flash, recoil and recover; short shot cooldown.
- Animation demo: repeated idle, aim, firing sequence.
- Drag/pinch/wheel, rotation, front view, wireframe and +/-: inspection controls.

## Deployment

Only `dwarf.html`, `dwarf.css`, `dwarf.js`, `dwarf.wasm`, `dwarf-source.blood` and `dwarf-animation.blood` are copied to `/var/www/basketball-dribble/`. Existing matching files are backed up outside the web root under `/root/dwarf-deploy-backups/`. HTML references versioned URLs for JS/CSS/WASM so old browser caches do not mix the static and animated formats.

Live: https://basketball.13-140-153-128.sslip.io/dwarf.html
