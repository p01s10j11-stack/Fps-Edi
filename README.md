# Fps-Edi

## Créditos
"Bullet Casing" de bowinhyzo (https://sketchfab.com/3d-models/bullet-casing-dcb411ac41004bb98dd7432324ee992b), CC BY 4.0.

## 1.6.0
Modo único (Mata-mata), botão Jogar e uma sala só (até 8 reais, o resto NPCs). Se o host sai, outro assume; sem jogadores reais a partida acaba.
A luz vem pronta em `jogo/luz/mapa.bake` (refazer: `python fonte/assar.py`). Sem o arquivo, é calculada no aparelho e retoma de onde parou.

Compilar o motor (Zig 0.14.1), dentro de `fonte/`:
`zig build-exe engine.zig -target wasm32-freestanding -O ReleaseFast -fno-entry -rdynamic -fstrip -femit-bin=../jogo/motor/engine.wasm`
`zig build-exe bake.zig -target wasm32-freestanding -mcpu=generic+simd128 -O ReleaseFast -fno-entry -rdynamic -fstrip -femit-bin=../jogo/motor/bake.wasm`
