# Dwarf study — Blood procedural mesh

`dwarf/main.blood` generates a non-indexed triangle mesh for a stylized dwarven fantasy miniature inspired by the user's reference image. Geometry runs into the WASM module: ellipsoids with analytic normals, tapered cylinders, rocks, grass blades, individual mail links, braided beard geometry, helmet rivets, gloved fingers and a sculpted nonfunctional prop. JavaScript only uploads the generated typed/interleaved arrays to WebGL and handles orbit/zoom/wireframe, with no character geometry.

## Build and check

```sh
cd dwarf
blood check
blood test
blood lint
blood build dwarf --target wasm32-unknown-unknown --emit cdylib -o ../web/dwarf.wasm
cp main.blood ../web/dwarf-source.blood
python3 -m http.server 8789 --bind 127.0.0.1 --directory ../web
```

Use `--target wasm32-unknown-unknown` (the typo in the draft command above is not a valid target). Open `/dwarf.html`, not the server directory root.

## Contract

- `dwarf_capacity() -> u32`: float capacity, currently 6,000,000 floats.
- `blood_alloc(dwarf_capacity()*4,16) -> u32`: allocate a float buffer from the Blood runtime.
- `dwarf_model(ptr, float_count) -> u32`: writes 10 floats per vertex (position XYZ, normal XYZ, linear color RGB, material flag 0/1), returns vertex count or 0 on overflow. Non-indexed means count divisible by 3.
- Host releases the allocation after transfer with `blood_free`.
- `dwarf_version()`: mesh ABI number (not a public service contract).

The export ABI matches the installed Blood FFI guide: slice arguments become `(ptr, size_t)`, u32 is JS-visible. Require CORS/CSP allowances for WASM; existing security headers permit self-hosted WASM. Three.js r170 under MIT is vendored. No image is embedded into the scene and there is no external asset loading.

## Deployment

Already-existing static directory `/var/www/basketball-dribble` receives these files alongside (and without replacing) the basketball project. Public URL https://basketball.13-140-153-128.sslip.io/dwarf.html. Caddy configuration already routes this site; no backend or new port is required. Source worktree `task/dwarf-model`; the current basketball 3D worktree/branch is left unchanged.

Browser validation covers nonzero mesh, finite bounds, orbit/zoom/wireframe/auto-rotation, controls and mobile overflow. The reference is a manual artistic interpretation, not a measurement-accurate replica or automatic reconstruction. Back surfaces, stance, exact heraldry, and the prop are inferred. The gun is modeled as a decorative nonfunctional prop.
