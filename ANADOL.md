# Anadol P2 / Otosan 500 pickup — Blood study

Model reference: three user photos, including blue front-three-quarter, bronze-green side and dark-blue/silver rear views. Also searched the internet as requested. Results clarified that **Anadol P2 / Otosan 500 is a single-cab pickup**, not a sedan (`https://anadolturkey.com/web/en/models/p2.html`, `https://auta5p.eu/lang/en/katalog/auto.php?idf=Anadol-Pikap-P2-500-655`). Early 1971–75 P2: round headlamps, metallic grille, one chrome front bumper, single wide door per side, flat-roofed small cab, ribbed cargo bed and a drop tailgate. Later SL had rectangular lights and different grille; **this is an early-square, round-lamp interpretation**.

The car mesh is entirely generated in Blood (`anadol/geometry.blood`, `body.blood`, `grille.blood`, `cab.blood`, `bed.blood`, `bedwall.blood`, `main.blood`). `main.blood` is a composition entry only. The source pages, screen photos and user references are not used as decals/textures. Model assets are generated surfaces in a single triangle stream: non-indexed, 10 f32/vertex (xyz, normal xyz, linear RGB, material id). `WebAssembly` exports model, capacity and version. `Three.js` is presentation/camera/input/lighting only. Page floor is presentation, not mesh.

The geometry is a **stylised, programmatically coded approximation**, not a scan or exact CAD/manufacturer blueprint. It uses the pickup's real general dimensions as a guide: 4.30 m length, 1.645 m width, 1.44 m height, 2.565 m wheelbase. `bounds` includes wheels, small overhangs and threshold. It does not model internal mechanical parts, an openable door, a separate animated tailgate, or real operator instrumentation. Tailgate is closed; the cargo wood floor and wheel boxes show the load surface. Chrome, paints, rubber, glazing, wood, lamps are surface IDs and not full PBR texture maps.

`blood check`, native tests and `blood lint` pass. Real WASM geometry has 587,256 vertices / 195,752 triangles, version 2. No texture or source image is needed at runtime. The build and local preview use a single mesh; screenshot QA from this Linux VPS uses CPU WebGL. The page disables shadows/reduces pixel ratio there and has an FPS indicator. Desktop and phone layouts are responsive; auto-rotate, front/side/rear, wireframe and zoom expose the model.

Final public page: https://basketball.13-140-153-128.sslip.io/anadol.html (not just the preview directory). Do not alter dwarf or basketball files. Rebuild using the Blood command in `README.md`/this file after source edits:

```sh
cd anadol
blood test
blood lint
blood build anadol --target wasm32-unknown-unknown --emit cdylib -o ../web/anadol.wasm
cp main.blood ../web/anadol-source.blood
```

Published files: `anadol.html`, `anadol.css`, `anadol.js`, `anadol.wasm`, `anadol-source.blood` and shared local `vendor/three.module.js`. Earlier draft snapshot is stored under `/root/anadol-deploy-backups/`.
