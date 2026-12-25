# King's Landing (Kraljev grudobran)

Svijet za zmajeve iz ovog repozitorija, u verziji iz *House of the Dragon*. Mjerilo je `1 unit = 1 m`, isto kao kod zmajeva.

## Zajednički temelj

| Datoteka | Čemu služi |
|---|---|
| [WORLD_MODULE_CONTRACT.md](./WORLD_MODULE_CONTRACT.md) | tehnička pravila koja vrijede za svaki modul |
| [layout.json](./layout.json) | karta: brda, rijeka, zidine, vrata, znamenitosti, ulice, točke za zmajeve |
| [shared/terrain-math.js](./shared/terrain-math.js) | jedina formula za visinu tla |

Reference: [../reference-images/kings-landing/](../reference-images/kings-landing/pregled.html)

## Moduli (graditi ovim redom)

| Modul | Sadržaj | Stanje |
|---|---|---|
| [00-viewer](./00-viewer/build-prompt.md) | preglednik i spajanje sa zmajevima (prva faza ide prije terena) | faza 1 gotova ([viewer.html](./viewer.html)), slijedi faza 2 (zmajevi) |
| [01-terrain](./01-terrain/build-prompt.md) | tri brda, rijeka, zaljev, okolica | napravljeno |
| [02-city-walls](./02-city-walls/build-prompt.md) | zidine i sedam vrata | napravljeno |
| [03-dragonpit](./03-dragonpit/build-prompt.md) | zmajska jama | napravljeno |
| [04-red-keep](./04-red-keep/build-prompt.md) | Crvena utvrda | napravljeno |
| [05-grand-sept](./05-grand-sept/build-prompt.md) | sept na Visenyinom brdu | napravljeno |
| [06-streets-and-houses](./06-streets-and-houses/build-prompt.md) | ulice i kuće | napravljeno, s detaljima blizu kamere (detail.js) |
| [07-harbour](./07-harbour/build-prompt.md) | luka i brodovi | napravljeno |
| [08-squares-and-props](./08-squares-and-props/build-prompt.md) | trgovi, ljudi, turnirsko polje | napravljeno |
| [09-atmosphere](./09-atmosphere/build-prompt.md) | nebo, svjetlo, dim | napravljeno |

## Kako raditi s drugim modelom

1. Zalijepi ugovor, `layout.json`, `data.json` modula i blok "Kontekst".
2. Zalijepi **samo jednu fazu**.
3. Spremi kod u `model.js` tog modula i pregledaj ga u vieweru.
4. Prođi listu "Kontrola", pa tek onda sljedeću fazu.

Kod moduleâ koji čitaju datoteke sam (agent s pristupom repozitoriju) dovoljno je dati putanju do `build-prompt.md` i broj faze.

## Poznata ograničenja

- Mjere su projektne procjene. Iz knjiga su: vrata Dragonpita za 30 vitezova, 80.000 sjedala i 40 svodova.
- Svodovi Dragonpita (10 × 9 m) premali su za odrasle zmajeve, oni stanu samo na pijesak arene.
- Balerion (34 m visine) ne prolazi kroz vrata Dragonpita (28 m).
