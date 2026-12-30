# Basketball Dribble

Blood 0.0.28 physics + import-free WebAssembly + HTML5 Canvas. No JS physics and no external assets, libraries or music.

## Build and verify

```sh
# Ubuntu: required only if wasm-ld is absent
sudo apt-get install lld
blood check
blood test
blood lint
blood build basketball_dribble --target wasm32-unknown-unknown --emit cdylib -o web/game.wasm
python3 -m http.server 8788 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8788 when running locally. On a remote VPS use an SSH tunnel or the Caddy HTTPS site.

## Controls

- A/D or arrows: move; Space/Down: fast dribble; Shift/Up: high dribble.
- Canvas drag: move toward pointer and dribble fast. Right-button drag: high dribble.
- Touch buttons support simultaneous movement + dribble. R resets, P pauses.
- Input is cleared on blur, pointer cancellation, and hidden tabs.

## Architecture

`main.blood` owns a 128-byte flat `@repr(C)` state, gravity, velocity, elastic floor response, hand impulse, bounds and bounce count. Host allocates state using `blood_alloc`, initializes once, then calls `game_step` at fixed 120 Hz. Canvas renders via requestAnimationFrame (60 FPS on a 60 Hz display). The HTML/JS only translates inputs and draws a stylized player, ball and court. The WASM module imports nothing. Host recreates typed views after calls to tolerate memory growth; escaping traps stop the engine, requiring reload.

`ui.web` documentation was inspected; that package is for retained `ui.App` scenes. This project intentionally uses the documented raw WASM export ABI instead because the requested renderer is a minimal HTML5 Canvas host.

## Reference sources

- Installed `~/.blood/default/share/skill/SKILL.md`
- Installed `~/.blood/default/share/guide/ffi.md` and `ui.md`
- Version-pinned https://github.com/anomalyco/blood/blob/v0.0.28/docs/targets.md
- Version-pinned https://github.com/anomalyco/blood/blob/v0.0.28/pkg/ui/web/README.md

Production static files: `/var/www/basketball-dribble` (web directory only). Existing Caddy sites are unchanged; new site is https://basketball.13-140-153-128.sslip.io.
