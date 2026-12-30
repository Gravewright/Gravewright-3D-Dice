# Gravewright 3D Dice

3D dice for Gravewright, based on [Dice So Nice](https://gitlab.com/riccisi/foundryvtt-dice-so-nice) by Simone and JDW. **AGPLv3**, with original references and licenses in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

The module displays the results already computed by Gravewright. It never rerolls,
changes totals, or sends dice results through a separate channel. Only authorized
live chat messages animate; history and reconnect do not replay old rolls.

- Physics on a worker: collisions, gravity, rotation, sleeping and buffered playback.
- d2, d3, d4, d6, d8, d10, d12, d14, d16, d20, d24, d30 and percentile d100 (two d10s).
- Fate dice; generated reroll/explosion facts and discarded results; repeated rolls.
- Private rolls inherit the server's audience. Each viewer's appearance is personal.
- Reduced-motion preference skips movement. Unsupported die shapes keep native chat results.
- At most 10 physical dice per chat roll, or up to 15 with actual explosions.
  One animation only: omitted dice never continue in subsequent batches.
  Every result and the full total remain in the native chat card. Percentile
  dice count as two physical d10s and their pairs are kept together.
- Procedural impact sound unlocks after a user gesture; no external audio assets.

## Instalar e personalizar

Requer o Gravewright 0.6.0, com a API de módulos 1.0.

Instale o ZIP assinado pelo catálogo do marketplace. Na mesa, abra
**Configurações → Extensões** e ative **Gravewright 3D Dice**. Em
**Configurações → Preferências**, **Personalizar dados** abre a prévia e permite
alterar **cor do dado**, **cor do texto** e **fonte**. As preferências são salvas
por usuário e por mesa, e jogadores também podem personalizar a sua aparência.
Desativar remove a camada 3D e mantém as rolagens nativas.

Cada rolagem anima no máximo 10 dados. Rolar os seis atributos de um personagem
novo não ativa os dados 3D. Os pacotes assinados são distribuídos pelas
[Releases do Marketplace](https://github.com/Gravewright/marketplace/releases/tag/gravewright-3d-dice-v0.2.0).
**Remover** desinstala o módulo de todas as mesas; as preferências salvas são
preservadas para uma futura reinstalação.

As cinco fontes abertas são Atkinson Hyperlegible, Noto Sans, Noto Serif,
IBM Plex Mono e Montserrat. Os arquivos e as licenças acompanham o ZIP;
não há carregamento de fontes por CDN durante o jogo.

## Translations / Traduções

The texts are in `src/messages.js`, in English, Brazilian Portuguese and Spanish.
They follow the language of the table, also in an open window, and fall back to
English. Roll labels, font names and the legal attribution keep their wording.

Os textos estão em `src/messages.js`, em inglês, português brasileiro e espanhol.
Eles acompanham o idioma da mesa, também com a janela aberta, e usam o inglês como
alternativa. Nomes de rolagens, nomes de fontes e o aviso legal não mudam.

## Build and source

Node.js and Python 3 are required for packaging. Runtime requires WebGL2.

```sh
npm ci
npm test
npm run build
```

With the host virtualenv's Python, a built module ZIP, a Translator ZIP and a
Chromium executable, run the browser checks against a Gravewright checkout.
`tests/e2e.py` and `tests/display_limit_browser.py` read its path from
`GRAVEWRIGHT_ROOT`:

```sh
/path/to/gravewright/.venv/bin/python tests/localization.py \
  --host-root /path/to/gravewright \
  --package dist/gravewright-3d-dice-0.2.0.zip \
  --translator /path/to/translator.zip \
  --output /path/to/gravewright/data/runner/dice-localization-review \
  --browser-executable /path/to/chromium
```

On Windows, use the host's `.venv/Scripts/python.exe` and installed Edge or
Chromium executable. The output must be a fresh empty directory under the host's
`data/runner/`; fixture data, media, installed test packages, caches and screenshots
stay there. The test does not reuse operator data or installed packages.
See [VALIDATION.md](VALIDATION.md) for results and platform limits.

The release ZIP has manifest.json and main.js at its root and includes source,
build scripts, dependency lockfile and license notices. Generated distributions
stay out of Git. Signing keys must remain outside this repository.

This is an independent Gravewright adaptation, not an official Dice So Nice or
Foundry product. Upstream themes, branded/custom model sets, textures and
customization UI are excluded. The retained mechanics are adapted to Gravewright's
lifecycle and server-owned results; Foundry-specific APIs and integrations do not run.

## Visual limit / Limite visual

A roll of 99 dice animates only 10 dice once. Pools and repeated results in one
chat message share this limit. Actual explosion facts can fill the remaining
slots up to 15 physical dice total; rerolls do not increase the limit.
Six results of `4d6kh3`, the ability scores of a new character, throw no dice.

Uma rolagem de 99 dados anima apenas 10 dados uma única vez. Grupos e repetições
na mesma mensagem compartilham esse limite. Resultados gerados por explosões
podem preencher as vagas restantes até o total de 15 dados físicos; rerrolagens
não aumentam o limite. O chat mantém todos os resultados e o total completo.
Seis resultados de `4d6kh3`, os atributos de um personagem novo, não lançam dados.
