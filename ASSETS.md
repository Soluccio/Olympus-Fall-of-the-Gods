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
- **Uso:** sprites animados para Asterion (cavaleiro com armadura recolorida em bronze) e 11 arquétipos humanoides (esqueleto, arqueiro, demônio, soldado, sátiro, guardião, górgona, sentinela, hoplita, sacerdote e anjo). A linha da serpente e os quatro sprites de chefes continuam com a arte específica existente no projeto.
- **Tratamento:** a folha original é mantida localmente; o carregador remove a cor magenta de transparência em memória e recorta os quadros 32×32. Nenhuma alteração é feita em física, ancoragem dos pés ou hitboxes.

### Roguelike Caves & Dungeons

- **Artista:** Kenney (Kenney.nl)
- **Fonte original:** https://kenney.nl/assets/roguelike-caves-dungeons
- **Licença:** CC0 1.0 (licença original incluída na distribuição do tileset).
- **Cópia de distribuição consultada:** https://github.com/Tiddybub/2d-assets/tree/main/fantasy/roguelike-caves-dungeons
- **Arquivo local:** `public/assets/tiles/kenney-roguelike-dungeon.png`
- **Uso:** fragmentos de pedra e elementos de cenário desenhados na camada estática do mundo; as amostras são ampliadas por nearest-neighbor e usadas com transparência baixa para preservar a paleta de cada bioma. Alguns elementos de piso e decoração (rochas, caveira, cogumelo, planta e coluna) usam células individuais do atlas.
- **Tratamento:** assets carregados de arquivo local, sem dependência de CDN. A grade tem células de 16×16 px com intervalo de 1 px.

### Free Monster Pack — serpente animada

- **Autor/pacote:** Pixemith Free Monster Pack (Pixemith).
- **Fonte original:** https://arslaneren-dev.itch.io/free-pixel-monster-pack
- **Cópia consultada:** https://github.com/sigco3111/assets-2d-pixel/tree/main/free-pixel-monster-pack (arquivo de origem e licença do pacote conferidos).
- **Licença:** CC0 1.0; o `LICENSE.txt` original acompanha os arquivos locais em `public/assets/monsters/PIXEMITH_LICENSE.txt`.
- **Arquivos locais:** `public/assets/monsters/snake/{idle,move,attack,hurt,death}.png`.
- **Uso:** cinco strips de animação da variante `snake_original_normal`; o jogo recorta quadros de 16×16 no carregamento. Estados idle/move/attack/hurt/death acompanham a animação do inimigo. A arte visual não altera velocidade, alcance, colisões ou hitboxes.

### Game Icons (silhuetas SVG)

- **Autores:** Delapouite e Lorc, conforme as subpastas de autoria do repositório.
- **Fonte:** https://github.com/game-icons/icons
- **Licença:** CC BY 3.0 (licença do projeto; os ícones escolhidos não estão marcados como exceções CC0). Atribuição aos autores incluída aqui conforme a licença.
- **Arquivos locais:** `public/assets/icons/{health-potion,coins,locked-chest,heart,ancient-sword,battle-axe,greek-temple,laurel-crown,poison-bottle,lightning-storm,flaming-trident}.svg`
- **Atribuição exigida:** “Icons made by Delapouite and Lorc.” Delapouite — Health Potion, Coins, Ancient Sword, Greek Temple; Lorc — Locked Chest, Heart Inside, Battle Axe, Laurel Crown, Poison Bottle, Lightning Storm, Flaming Trident.
- **Uso:** silhuetas de itens, baús, armas e motivos divinos; carregadas localmente e rasterizadas/colorizadas no tamanho de jogo. O fundo quadrado preto dos SVGs originais foi removido para permitir composição transparente. Esses símbolos complementam os sprites pixel-art e não alteram gameplay.

## Pesquisa e seleção

As folhas e prévias foram inspecionadas antes da integração. O spritesheet top-down de Eldiran foi selecionado por oferecer várias classes e poses coerentes com a câmera existente. O atlas da Kenney foi escolhido por sua licença CC0. A serpente de Pixemith é o único inimigo importado deste pacote: os quatro chefes não receberam sprites genéricos de ogro/golem/lich, para preservar as identidades específicas já desenhadas. Os ícones SVG licenciados complementam itens e armas, mas não substituem sprites de personagens.

## Itens planejados para etapas futuras

Os quatro sprites completos de chefe (Cérbero, Minotauro, Medusa e Zeus) e tilesets temáticos completos para cada bioma ainda precisam de fontes gratuitas cuja licença, qualidade e compatibilidade top-down estejam verificadas. Nesta etapa, os chefes mantêm a arte específica já existente, e o atlas CC0 recebe variações de textura discretas. A serpente agora usa strips CC0 com idle/move/attack/hurt/death. Não se atribui aos ícones de interface a condição de sprites animados de personagem.

## Reforged 0.4.0
Arte original de Prometeu gerada para o menu e santuário em src/prometheus.webp. Elmo e manto desenhados em pixels sobre a caminhada de Eldiran.
