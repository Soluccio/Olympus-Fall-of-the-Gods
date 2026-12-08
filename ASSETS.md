# OLYMPUS: FALL OF THE GODS — Asset credits

## Direção artística 0.2

Pixel art de fantasia em perspectiva top-down/3⁄4, com silhuetas compactas, contorno escuro e paletas regionais. Asterion e os arquétipos humanoides usam frames desenhados por artista; o Tártaro e os templos recebem fragmentos de um tileset de dungeon CC0, subordinados às cores e à geometria já próprias de cada bioma. A origem e o uso local dos arquivos abaixo evitam requisições externas durante o jogo.

## Assets integrados

### RPG Character Sprites 32×32

- **Artista:** Eldiran (OpenGameArt.org)
- **Fonte original:** https://opengameart.org/content/32x32-rpg-character-sprites
- **Licença:** CC0 1.0 — domínio público / uso e modificação permitidos, sem atribuição obrigatória.
- **Cópia de distribuição consultada:** https://github.com/sigco3111/assets-2d-pixel/tree/main/32x32-rpg-character-sprites
- **Arquivo local:** `public/assets/characters/eldiran-rpg-characters.png`
- **Uso:** sprites animados para Asterion (linha do guerreiro de elmo dourado) e 11 arquétipos humanoides (esqueleto, arqueiro, demônio, soldado, sátiro, guardião, górgona, sentinela, hoplita, sacerdote e anjo). A linha da serpente e os quatro sprites de chefes continuam com a arte específica existente no projeto.
- **Tratamento:** a folha original é mantida localmente; o carregador remove a cor magenta de transparência em memória e recorta os quadros 32×32. Nenhuma alteração é feita em física, ancoragem dos pés ou hitboxes.

### Roguelike Caves & Dungeons

- **Artista:** Kenney (Kenney.nl)
- **Fonte original:** https://kenney.nl/assets/roguelike-caves-dungeons
- **Licença:** CC0 1.0 (licença original incluída na distribuição do tileset).
- **Cópia de distribuição consultada:** https://github.com/Tiddybub/2d-assets/tree/main/fantasy/roguelike-caves-dungeons
- **Arquivo local:** `public/assets/tiles/kenney-roguelike-dungeon.png`
- **Uso:** fragmentos de pedra e elementos de cenário desenhados na camada estática do mundo; as amostras são ampliadas por nearest-neighbor e usadas com transparência baixa para preservar a paleta de cada bioma. Alguns elementos de piso e decoração (rochas, caveira, cogumelo, planta e coluna) usam células individuais do atlas.
- **Tratamento:** assets carregados de arquivo local, sem dependência de CDN. A grade tem células de 16×16 px com intervalo de 1 px.

## Pesquisa e seleção

As folhas e prévias foram inspecionadas antes da integração. O spritesheet top-down de Eldiran foi selecionado por oferecer várias classes e poses coerentes com a câmera existente. O atlas da Kenney foi escolhido por sua leitura clara em resolução pequena e licença CC0. Assets de monstros em side-view e pacotes com licença/estética incompatível com a perspectiva atual não foram importados.
