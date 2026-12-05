#!/usr/bin/env bash
# Roda na VPS (como root) toda vez que o sincronizador acha um commit novo no GitHub.
# Aplica só o que é seguro: plugins compilados e pedido de reinício.
# Não mexe em Config.txt, mundo nem token. No Commands.dat só ajusta MaxPlayers (server-files/max-jogadores.txt).
set -euo pipefail

REPO=/home/unturned/repo
INST=/home/unturned/server/Servers/dayz
ESTADO=/var/lib/unturned-sync
mkdir -p "$ESTADO"
reiniciar=0

# 1) Plugins (.dll) que estão em server-files/Rocket/Plugins
for dll in "$REPO"/server-files/Rocket/Plugins/*.dll; do
  [ -f "$dll" ] || continue
  destino="$INST/Rocket/Plugins/$(basename "$dll")"
  if ! cmp -s "$dll" "$destino"; then
    install -o unturned -g unturned -m 644 "$dll" "$destino"
    echo "plugin atualizado: $(basename "$dll")"
    reiniciar=1
  fi
done

# 2) Permissões dos jogadores: garante que o grupo default tem tudo de server-files/permissoes-jogador.txt
PERM="$INST/Rocket/Permissions.config.xml"
if [ -f "$PERM" ] && [ -f "$REPO/server-files/permissoes-jogador.txt" ]; then
  if python3 - "$PERM" "$REPO/server-files/permissoes-jogador.txt" <<'PY'
import re, sys
arq, lista = sys.argv[1], sys.argv[2]
s = open(arq, encoding="utf-8").read()
quer = [l.strip() for l in open(lista) if l.strip() and not l.startswith("#")]
m = re.search(r"<Id>default</Id>.*?<Permissions>(.*?)</Permissions>", s, re.S)
if not m:
    sys.exit(1)
tem = set(re.findall(r">([^<]+)</Permission>", m.group(1)))
falta = [q for q in quer if q not in tem]
if not falta:
    sys.exit(1)
novo = m.group(1).rstrip() + "\n" + "".join('        <Permission Cooldown="0">%s</Permission>\n' % f for f in falta) + "      "
s = s[:m.start(1)] + novo + s[m.end(1):]
open(arq, "w", encoding="utf-8").write(s)
print("permissoes adicionadas: " + ", ".join(falta))
PY
  then
    chown unturned:unturned "$PERM"
    reiniciar=1
  fi
fi

# 2b) Vagas do servidor: server-files/max-jogadores.txt -> MaxPlayers no Commands.dat (vale no próximo início)
CMDS="$INST/Server/Commands.dat"
if [ -f "$REPO/server-files/max-jogadores.txt" ] && [ -f "$CMDS" ]; then
  vagas=$(tr -dc '0-9' < "$REPO/server-files/max-jogadores.txt")
  if [ -n "$vagas" ] && ! grep -qix "maxplayers $vagas" <(tr -d '\r' < "$CMDS"); then
    if grep -qi '^maxplayers' "$CMDS"; then sed -i "s/^[Mm][Aa][Xx][Pp][Ll][Aa][Yy][Ee][Rr][Ss].*/MaxPlayers $vagas/" "$CMDS"
    else printf '\nMaxPlayers %s\n' "$vagas" >> "$CMDS"; fi
    chown unturned:unturned "$CMDS"
    echo "vagas do servidor: $vagas (vale no proximo reinicio)"
  fi
fi

# 2c) Admins de verdade (server-files/admins.txt -> pasta do plugin; o plugin dá admin do jogo na hora)
PLUG="$INST/Rocket/Plugins/SobrevivenciaCore"
if [ -f "$REPO/server-files/admins.txt" ] && [ -d "$PLUG" ] && ! cmp -s "$REPO/server-files/admins.txt" "$PLUG/admins.txt"; then
  install -o unturned -g unturned -m 644 "$REPO/server-files/admins.txt" "$PLUG/admins.txt"
  echo "admins atualizados"
fi

# 2c2) Motivo do próximo reinício (server-files/MOTIVO-REINICIO.txt: linha 1 = motivo, as outras = correções).
#      Vai pra pasta do plugin, que manda no chat junto dos avisos de reinício. Quando o servidor desliga, vira
#      motivo_reinicio_mostrado.txt; só volta a ser copiado se o texto mudar (não repete o mesmo motivo).
M="$REPO/server-files/MOTIVO-REINICIO.txt"
if [ -f "$M" ] && [ -d "$PLUG" ] && grep -qv '^[[:space:]]*\(#.*\)\?$' "$M" \
   && ! cmp -s "$M" "$PLUG/motivo_reinicio.txt" && ! cmp -s "$M" "$PLUG/motivo_reinicio_mostrado.txt"; then
  install -o unturned -g unturned -m 644 "$M" "$PLUG/motivo_reinicio.txt"
  echo "motivo do proximo reinicio atualizado"
fi

# 2d) Restaurar o chão das safes: mudar o número em server-files/RESTAURAR-SAFE tira o Structures.dat dos backups
#     (/home/unturned/backups, os 4 mais novos) pra pasta restaurar_safe do plugin; o plugin escolhe o backup com mais
#     peças dentro das safes e põe de volta só o que sumiu (resultado em restaurar_safe/resultado.txt).
if [ -f "$REPO/server-files/RESTAURAR-SAFE" ] && [ -d "$PLUG" ]; then
  pedido=$(cat "$REPO/server-files/RESTAURAR-SAFE")
  feito=$(cat "$ESTADO/restaurar-safe" 2>/dev/null || true)
  if [ "$pedido" != "$feito" ]; then
    echo "$pedido" > "$ESTADO/restaurar-safe"
    dest="$PLUG/restaurar_safe"
    rm -rf "$dest"; mkdir -p "$dest"
    n=0
    for bk in $(ls -1t /home/unturned/backups/*.tar.gz 2>/dev/null | head -n 4); do
      nome=$(basename "$bk" .tar.gz)
      tmp=$(mktemp -d)
      if tar xzf "$bk" -C "$tmp" --wildcards 'dayz/Level/*/Structures.dat' 2>/dev/null; then
        for f in "$tmp"/dayz/Level/*/Structures.dat; do
          [ -f "$f" ] || continue
          mkdir -p "$dest/$nome/$(basename "$(dirname "$f")")"
          cp "$f" "$dest/$nome/$(basename "$(dirname "$f")")/Structures.dat"; n=$((n+1))
        done
      fi
      rm -rf "$tmp"
    done
    touch "$dest/PEDIDO"
    chown -R unturned:unturned "$dest"
    echo "restaurar chao das safes: $n backups separados (o plugin restaura com o jogo ligado)"
  fi
fi

# 3) Pedido de reinício: mudar o número em server-files/REINICIAR força um restart
if [ -f "$REPO/server-files/REINICIAR" ]; then
  pedido=$(cat "$REPO/server-files/REINICIAR")
  feito=$(cat "$ESTADO/reiniciar" 2>/dev/null || true)
  if [ "$pedido" != "$feito" ]; then
    echo "$pedido" > "$ESTADO/reiniciar"
    reiniciar=1
  fi
fi

# 3b) Pedido do dono pra atualizar o JOGO (versão nova do Unturned na Steam): mudar o número em
#     server-files/ATUALIZAR-JOGO desliga o servidor, roda o SteamCMD (scripts/update.sh) e liga de novo.
#     Roda numa unidade própria do systemd (o SteamCMD demora) e só uma vez por número.
if [ -f "$REPO/server-files/ATUALIZAR-JOGO" ]; then
  pedido=$(cat "$REPO/server-files/ATUALIZAR-JOGO")
  feito=$(cat "$ESTADO/atualizar-jogo" 2>/dev/null || true)
  if [ "$pedido" != "$feito" ]; then
    echo "$pedido" > "$ESTADO/atualizar-jogo"
    echo "atualizando o jogo pelo SteamCMD e reiniciando (pedido $pedido)"
    systemd-run --unit "dz-atualizar-jogo-$(date +%s)" --collect /bin/bash "$REPO/scripts/atualizar-jogo.sh" avisar || echo "falhou ao chamar o systemd-run"
  fi
fi

# 3c) Atualização automática do jogo: o dz-update-jogo.timer confere a cada 10 min se saiu versão nova
#     do Unturned na Steam; se saiu, avisa quem está online, reinicia e atualiza sozinho (scripts/dz-update-jogo.py).
un=0
for u in dz-update-jogo.service dz-update-jogo.timer; do
  if ! cmp -s "$REPO/scripts/$u" "/etc/systemd/system/$u"; then
    cp "$REPO/scripts/$u" "/etc/systemd/system/$u"; un=1
  fi
done
if [ "$un" = 1 ]; then systemctl daemon-reload; systemctl enable --now dz-update-jogo.timer; echo "atualizacao automatica do jogo ligada"; fi

# 3d) Textos da lista de servidores (server-files/browser.txt -> bloco Browser do Config.txt; vale no próximo reinício)
bash "$REPO/scripts/aplicar-browser.sh" || true

# 4) Bot do Discord (não reinicia o jogo)
if [ -f "$REPO/painel/bin/dz-bot" ]; then
  bot=0
  if ! cmp -s "$REPO/painel/bin/dz-bot" /usr/local/bin/dz-bot; then
    install -m 755 "$REPO/painel/bin/dz-bot" /usr/local/bin/dz-bot; bot=1
  fi
  if ! cmp -s "$REPO/scripts/dz-bot.service" /etc/systemd/system/dz-bot.service; then
    cp "$REPO/scripts/dz-bot.service" /etc/systemd/system/dz-bot.service
    systemctl daemon-reload; systemctl enable dz-bot; bot=1
  fi
  if [ "$bot" = 1 ]; then echo "bot do discord atualizado"; systemctl restart dz-bot; fi
fi

# 5) Site (porta 80, não reinicia o jogo)
if [ -f "$REPO/painel/bin/dz-site" ]; then
  site=0
  if ! cmp -s "$REPO/painel/bin/dz-site" /usr/local/bin/dz-site; then
    install -m 755 "$REPO/painel/bin/dz-site" /usr/local/bin/dz-site; site=1
  fi
  if ! cmp -s "$REPO/scripts/dz-site.service" /etc/systemd/system/dz-site.service; then
    cp "$REPO/scripts/dz-site.service" /etc/systemd/system/dz-site.service
    systemctl daemon-reload; systemctl enable dz-site; site=1
    command -v ufw >/dev/null && { ufw allow 80/tcp; ufw allow 443/tcp; } >/dev/null 2>&1 || true
  fi
  if [ "$site" = 1 ]; then echo "site atualizado"; systemctl restart dz-site; fi
  # músicas da DZ RÁDIO (só baixa as que faltam; roda em segundo plano)
  [ -x "$REPO/scripts/baixar-musicas.sh" ] && (REPO="$REPO" nohup flock -n /tmp/dz-musicas.lock "$REPO/scripts/baixar-musicas.sh" >/var/log/dz-musicas.log 2>&1 &)
fi

# 6) O próprio sincronizador também se atualiza
if ! cmp -s "$REPO/scripts/unturned-sync.sh" /usr/local/bin/unturned-sync.sh; then
  install -m 755 "$REPO/scripts/unturned-sync.sh" /usr/local/bin/unturned-sync.sh
  echo "sincronizador atualizado"
fi

# 6b) Backup diário do mundo às 5h de Brasília (não reinicia o jogo)
if ! cmp -s "$REPO/scripts/backup.sh" /usr/local/bin/dz-backup.sh; then
  install -m 755 "$REPO/scripts/backup.sh" /usr/local/bin/dz-backup.sh
  echo "backup atualizado"
fi
bk=0
for u in dz-backup.service dz-backup.timer; do
  if ! cmp -s "$REPO/scripts/$u" "/etc/systemd/system/$u"; then
    cp "$REPO/scripts/$u" "/etc/systemd/system/$u"; bk=1
  fi
done
if [ "$bk" = 1 ]; then systemctl daemon-reload; systemctl enable --now dz-backup.timer; echo "backup diario ligado"; fi

# 6c) Painel admin: pasta compartilhada (site, bot e executor) e o executor de wipe/reinício
install -d -o unturned -g unturned -m 750 /home/unturned/dz-painel
if ! cmp -s "$REPO/scripts/dz-painel-exec.py" /usr/local/bin/dz-painel-exec.py; then
  install -m 755 "$REPO/scripts/dz-painel-exec.py" /usr/local/bin/dz-painel-exec.py
  echo "executor do painel atualizado"
fi
# 6c2) Reinício marcado pelo repositório: server-files/REINICIO-AGENDADO tem "AAAA-MM-DD HH:MM" (Brasília).
#      Vira o acao.json do executor (avisa no chat a cada 30 min e 10/5/1 min antes, salva e reinicia).
#      Só uma vez por texto; não passa por cima de um wipe/reinício marcado pelo painel.
RA="$REPO/server-files/REINICIO-AGENDADO"
if [ -f "$RA" ]; then
  quando_txt=$(grep -v '^[[:space:]]*\(#.*\)\?$' "$RA" | head -n 1 | tr -d '\r')
  if [ -n "$quando_txt" ] && [ "$quando_txt" != "$(cat "$ESTADO/reinicio_agendado" 2>/dev/null)" ]; then
    quando=$(TZ=America/Sao_Paulo date -d "$quando_txt" +%s 2>/dev/null || echo 0)
    if [ "$quando" -gt "$(date +%s)" ] && [ ! -f /home/unturned/dz-painel/acao.json ]; then
      motivo=$(grep -v '^[[:space:]]*\(#.*\)\?$' "$REPO/server-files/MOTIVO-REINICIO.txt" 2>/dev/null | head -n 1 | tr -d '\r"\\')
      printf '{"tipo":"reiniciar","quando":%s,"motivo":"%s","por":"0","porNome":"repositorio","criado":%s}\n' \
        "$quando" "$motivo" "$(date +%s)" > /home/unturned/dz-painel/acao.json
      chown unturned:unturned /home/unturned/dz-painel/acao.json
      echo "reinicio marcado pra $quando_txt (Brasilia)"
      echo "$quando_txt" > "$ESTADO/reinicio_agendado"
    elif [ "$quando" -le "$(date +%s)" ]; then
      echo "$quando_txt" > "$ESTADO/reinicio_agendado"
    fi
  fi
fi
pn=0
for u in dz-painel.service dz-painel.timer; do
  if ! cmp -s "$REPO/scripts/$u" "/etc/systemd/system/$u"; then
    cp "$REPO/scripts/$u" "/etc/systemd/system/$u"; pn=1
  fi
done
if [ "$pn" = 1 ]; then systemctl daemon-reload; systemctl enable --now dz-painel.timer; echo "executor do painel ligado"; fi

# 7) Reinício do jogo: NUNCA automático (pedido do dono). Os arquivos novos já ficam no lugar e entram
#    no reinício diário da madrugada (ReinicioDiario do plugin) ou quando o dono mandar reiniciar.
#    O arquivo "reiniciar-pendente" só avisa que tem novidade esperando; some quando o jogo reinicia.
PENDENTE="$ESTADO/reiniciar-pendente"
[ "$reiniciar" = 1 ] && [ ! -f "$PENDENTE" ] && touch "$PENDENTE"
if [ -f "$PENDENTE" ]; then
  inicio=$(systemctl show unturned -p ActiveEnterTimestamp --value 2>/dev/null)
  ini_s=$(date -d "$inicio" +%s 2>/dev/null || echo 0)
  if [ "$ini_s" -gt "$(stat -c %Y "$PENDENTE")" ]; then
    rm -f "$PENDENTE"
  elif [ "$reiniciar" = 1 ]; then
    echo "jogo atualizado: entra no proximo reinicio da madrugada"
  fi
fi
