# Servidor Unturned "DAY Z BRASIL OFICIAL" — guia pro Claude

Leia antes de mexer. Responda ao dono (Pedro) em português, simples e direto.

## Onde fica o quê
- `plugins/SobrevivenciaCore/` — plugin RocketModFix (C#, net48). Build: `$HOME/.dotnet/dotnet build -c Release` dentro da pasta
  (instale o .NET 8 SDK se faltar). Copie `bin/Release/net48/SobrevivenciaCore.dll` pra `server-files/Rocket/Plugins/`.
- `painel/` — site (`cmd/dz-site`) e bot do Discord (`cmd/dz-bot`) em Go. Os binários em `painel/bin/` vão commitados:
  `CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o bin/dz-site ./cmd/dz-site` (idem dz-bot). `web/` e `novidades.md` são embed.
- `server-files/browser.txt` — nome e textos da lista de servidores (o `scripts/aplicar-browser.sh` copia pro Config.txt).
- `scripts/` — tudo que roda na VPS (aplicar.sh, atualizar-jogo.sh, dz-update-jogo.py, unidades systemd).

## Como chega no servidor (VPS AWS, IP 54.94.93.87, porta 27015)
- `unturned-sync.timer` a cada 5 min: `git reset --hard origin/main` e roda `scripts/aplicar.sh` (dll, site, bot, permissões).
- O jogo NÃO reinicia sozinho com dll nova: entra no reinício diário (07:00 Brasília) ou quando pedirem.
- Reiniciar já (com SteamCMD): some 1 no número de `server-files/ATUALIZAR-JOGO`. Cai ~20-60 s.
  Avisa de minuto em minuto por `server-files/REINICIO-AVISO-MINUTOS` (1-30) antes de desligar.
- Reinício marcado pra uma hora: `server-files/REINICIO-AGENDADO` ("AAAA-MM-DD HH:MM" Brasília). O aplicar.sh grava o
  acao.json do executor do painel, que avisa de 30 em 30 min (e 10/5/1 min), salva e reinicia. Mudar o texto = marca de novo.
- Motivo do reinício: `server-files/MOTIVO-REINICIO.txt` (linha 1 = motivo, demais = correções). Sai no chat nos avisos
  (manual, diário e /adm) e quem entra nas 3 h depois vê "O que mudou". Depois de mostrado não repete; texto novo = mostra de novo.
- Loja: veículo paga com o bolso e o que faltar sai do banco (heli de $90.000 não cabia em notas).
- `dz-update-jogo.timer` (10 min) compara o build da Steam com o instalado; saiu versão nova, avisa e atualiza sozinho.
- Status ao vivo: `https://dayz.snaplag.com.br/api/status` (o plugin grava status.json a cada 15 s; >90 s parado = offline).
- Caminhos na VPS: repo `/home/unturned/repo`, jogo `/home/unturned/server`, servidor `Servers/dayz`, unidade `unturned.service`.
- Git: force push é bloqueado. Faça merge de `origin/main` na branch, abra PR e faça squash merge (SHA de 40 caracteres).

## Ler o código do jogo (Unturned é de código aberto pra ler)
O Assembly-CSharp vem no pacote NuGet do redist (`~/.nuget/packages/rocketmodfix.unturned.redist.server/<versão>/lib/net48/`).
Descompile uma classe quando precisar saber como o jogo faz algo, em vez de chutar:
```
dotnet tool install -g ilspycmd --version 8.2.0.7535
DOTNET_ROLL_FORWARD=Major ~/.dotnet/tools/ilspycmd -t SDG.Unturned.ZombieManager <Assembly-CSharp.dll> > ZombieManager.cs
```

Resumo completo da API do jogo pra plugin: `docs/UNTURNED-API.md`.

## O que já aprendemos do jogo (economiza tempo)
- **Zumbis**: cada área de navegação (`LevelNavigation.tryGetBounds`) tem um pool em `ZombieManager.regions[bound].zombies`.
  O cliente recebe a lista da área UMA vez quando entra nela (`ReceiveZombies` ignora se a área já está carregada), então
  zumbi criado com `addZombie` depois que o jogador já está na área fica invisível pra ele, e zumbi de outra área também.
  Solução usada (`Eventos.cs`): ao carregar o mapa, antes de ter gente, cada área ganha uma reserva de 16 zumbis mortos
  (`addZombie`), que o plugin impede de renascer sozinha (segura `_lastDead`); os eventos só usam zumbis da área do ponto
  (`sendRevive` muda tipo, roupa e posição). Ponto fora de área de zumbi (ex.: Costa Mesa Mall) não tem como ter zumbi.
- **Chão no California 2**: raio de cima com `RayMasks.BLOCK_COLLISION` a partir de y=1000 bate num colisor invisível no céu.
  Use `Terreno(x, z)` (Montar.cs: raio com `GROUND|GROUND2`) e só depois um raio curto de ~40 m pra telhado/pedra.
- **Veículos**: vida 0 = explode depois de 4 s; sem dono e sem motorista o servidor simula e replica a posição.
  O Chopper 4031 é motor "PLANE" no .dat. `Limites.cs` apaga aeronaves soltas não trancadas longe de jogadores.
- **Barricadas soltas** (`BarricadeManager.dropNonPlantedBarricade`) ficam salvas no mundo depois do reinício.
- **Config.txt** do servidor é regravado pelo jogo ao ligar; mudanças nele valem no próximo início.
- **UI dos mods** (Workshop 3831267100 "DZ Menu"): posição/tamanho dos elementos só muda no projeto Unity + reenvio no Workshop.
  Efeitos: 51299 DZ_RelogioFixo, 51305 DZ_Avisos (key 5134, topo da tela), 51306 DZ_Morte (key 5135), 51307 DZ_Fumaca.

## Eventos do plugin
Heli Crash (`HeliCrash.cs`, /helicrash [aqui|parar]), clima com baú (`Eventos.cs`, /evento), comboio (`Comboio.cs`),
airdrop automático (`AirdropSorteio.cs`, `Admin.cs`). Todos usam `NascerZumbis` pros zumbis.
Heli Crash: a cada 30 min contados do sumiço do anterior; some em 15 min, ou 10 min depois que alguém chega.
As caixas do Heli Crash abrem direto (pedido do dono 04/12; `HeliCrashAbates` não trava mais). O ponto da queda é sorteado
perto (20-90 m) de um ponto de loot do mapa (`PontoDoHeli`), pra não cair na borda fora da área jogável. Comboio: 80 zumbis normais
(sem chefe, radioativo nem urso), sem reforço (`ComboioReforcos` 0), loot `auto_comboio` (um pouco abaixo do heli) e o arrombar não perde progresso.
Vida das criaturas (`AjustarVida`, por reflexão no campo `health` do Animal, e sem regen): urso radioativo = vida do urso
normal, infectados = vida do zumbi comum. Tiro/golpe em infectado usa o dano da arma contra ZUMBI (`AoBaterCriatura`),
porque o dano contra animal é bem menor. O dano que eles dão não muda.
Loot das caixas pelo site (`LootEventos.cs`, aba "Loot dos eventos" do painel, só o dono): o site grava `loot_eventos.json`
na pasta do plugin, por caixa (`auto_helicrash`, `auto_helicrash2`, `auto_comboio`, `auto_evento`, `auto_armas`, `auto_equip`) com modo
`sorteio` (como sempre), `fixo` (só os itens do site) ou `junto` (sorteio + itens do site), cada item com qtd e chance. O plugin relê
quando o arquivo muda (vale no próximo evento, sem reiniciar). A busca usa o catálogo do inventário (`/api/admin/inventario/catalogo`).
Criaturas (`Criaturas.cs`, /infectados [n] [ursos] | limpar): animais do mod DZ Menu 51310 infectado militar, 51312 infectado
radioativo, 51311 urso radioativo. São animais (`AnimalManager.spawnAnimal`), então nascem em qualquer ponto, até sem área de zumbi.
O pack sai de `AnimalManager.packs` pra não renascerem sozinhos; o plugin dá o loot na morte e radiação no golpe dos radioativos.

## Admins e chão das safes (04/12)
- `server-files/admins.txt`: Steam IDs que viram admin do jogo (Adminlist: /give, @comandos, Rocket) e têm todas as perms da staff
  (`AdminsSafe.cs`). O aplicar.sh copia pra pasta do plugin; vale na hora, sem reiniciar.
- Peça abandonada some no save depois de `Decay_Time` (7 dias sem o dono entrar). O plugin marca como ativas as peças dentro das
  safes/áreas montadas a cada 10 min. `server-files/RESTAURAR-SAFE` (+1): aplicar.sh tira o Structures.dat dos 4 backups mais novos
  pra `restaurar_safe/` e o plugin repõe o piso/pilar/rampa das safes que sumiram (resultado em `restaurar_safe/resultado.txt`).
- Airdrop/baú de evento: a caixa é procurada até 180 m e 10 min; nunca fica vazia (log `[Airdrop] caixa achada...`).

## Kits, raid e loot (10/11)
- `KitsNovos.cs`: kit base grátis (2 h, casa 4x4 de madeira + porta de metal, gerador, 4 cofres, Claim Flag...), arqueiro (30 min)
  e o kit de nascer (Colt). IDs achados pelo nome uma vez (log `[Kits]`). O que não cabe fica em `kit_pendentes.tsv`: /kit nome de novo.
- Raid: horário desligado; com o dono/grupo online raida a qualquer hora, com Claim Flag protege offline. Aviso "Sua base esta sendo
  atacada!" (RaidAvisoSegundos) e libera /home e /safe sem intervalo (RaidLiberaTpSegundos). /safe funciona de qualquer lugar; /vault também.
- `LootExtra.cs`: pontos de loot de tabela "milit" ganham 10 itens; zona de gás (DeadzoneVolumeManager) ganha itens top; o jogo não
  nasce nada nesses pontos, o plugin repõe (log `[Loot]` diz quantos pontos). Zumbi militar dropa a mais.

## Interface estilo Zumbas (nosso jeito)
- `Interface.cs`: DZ_Status 51313 (status, EM COMBATE, SACOLA, arma; esconde as barras/munição do jogo), DZ_Acerto 51314
  (dano, headshot com som), DZ_Atingido 51315 (quem te acertou), teclas Plugin Hotkey 1-5, opções por jogador (opcoes_interface.txt).
- `MenuEventos.cs`: abas Eventos e Comandos do menu e as opções "Sua interface" do Perfil. `RegistrarEvento` alimenta a aba Eventos.
- Ícones do chat: `branding/chat/*.png` (gerados por `branding/gerar_icones_chat.py`), via `Chat.TodosIcone`/`ParaIcone`.
- Nomes de elementos pro Unity: `branding/NOMES_hud_tiro_menu_zumbas.md`.

## Inventário no painel admin (05/12)
- Aba Inventário do site (permissão Itens): lista de quem está online, boneco com o que veste, bolsos/mochila com os slots,
  arrastar pra "Retirar", e abas Item (busca com foto), Veículo, Kit e Dinheiro (bolso/banco, tirar e dar).
- Site: `painel/cmd/dz-site/inventario.go` (rotas `/api/admin/inventario`, `/online`, `/resultado`, `/catalogo`) e a parte
  "INVENTÁRIO" do `web/admin.js`. Plugin: `InventarioSite.cs`. O site grava `inv_ver.txt` (quem está sendo olhado); o plugin
  grava `inventarios.json` a cada 2 s enquanto alguém olha, `catalogo.json` (todos os itens, veículos e kits) ao ligar e responde
  as ações (`inv_retirar`, `inv_dar`, `inv_veiculo`, `inv_kit`, `inv_dinheiro` no admin_comandos.txt) em `inv_resultados.json`.
- Roupa tirada pelo painel não volta pro inventário (reflexão no SendWearX do PlayerClothing); o que estava dentro cai no chão.
- Foto de veículo: `server-files/icones/v<ID>.png` (ainda não tem nenhuma; sem foto o painel desenha pelo tipo).

## Kits pagos e Marechal (06/12)
- Pacote `marechal` (R$ 45, 30 dias) no site/Pix: perm `vip.marechal`, tag [MARECHAL] vermelha #830A0A (`Vips.cs`). 5 homes = perm
  `home.vip`, `vip.marechal` ou `vip.supremo` (ComandosSistemas/MenuUI). O DZ Supremo libera o Marechal.
- Kits pagos revisados (`KitsVipPadrao`, migração v22 troca o conteúdo no config): cada nível um pouco acima dos kits grátis de abates
  do mesmo patamar, toda arma com o pente certo (conferido no restoremonarchy.com/browser/california-2: página da arma lista pentes e miras).
  California 2 não tem Medkit; remédio = Bandage 4407, Dressing 4408, Morphine 4419, stims 6268/6269/7018 (7018 = anti-radiação).
- CIWS 6527 só atira com a CIWS Sentry Gun 6528 + HMG Box 4426 dentro e com energia (gerador): o kit Marechal leva tudo.
- O kit base grátis (`KitsNovos.cs`) usa o nome "base"; o da loja (Kit Especial / Mercenário) é `basevip`.
- Loja do site: clicar no pacote abre a janela com cada kit e item (nome e tipo vêm do catalogo.json pelo `/api/kits` → `itens`;
  item que falta lá usa `web/nomes-itens.json`, nomes do California 2). O plugin regrava o catalogo.json até os itens do mapa carregarem.
