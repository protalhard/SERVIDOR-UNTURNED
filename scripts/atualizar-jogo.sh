#!/usr/bin/env bash
# Atualiza o Unturned pelo SteamCMD e religa o servidor. Roda como root, numa unidade própria do systemd
# (o aplicar.sh chama com systemd-run, pra não morrer junto com o sincronizador).
set -uo pipefail
REPO=/home/unturned/repo
INST=/home/unturned/server/Servers/dayz
exec >> /var/log/dz-atualizar-jogo.log 2>&1
# um de cada vez (pedido manual e atualização automática)
exec 9>/run/dz-atualizar-jogo.lock
flock -n 9 || { echo "== $(date '+%F %T') ja tem uma atualizacao rodando"; exit 0; }
bash "$REPO/scripts/aplicar-browser.sh" || true
# pedido manual (aplicar.sh passa "avisar"): com gente online, avisa no chat 60, 30 e 10 s antes e salva o mundo.
# A atualização automática (dz-update-jogo.py) já avisa sozinha e não passa "avisar".
PLUG="$INST/Rocket/Plugins/SobrevivenciaCore"
anuncio() { printf 'anuncio\t0\t0\t0\t%s\n' "$1" >> "$PLUG/admin_comandos.txt"; chown unturned:unturned "$PLUG/admin_comandos.txt" 2>/dev/null || true; }
# motivo do reinício e correções (server-files/MOTIVO-REINICIO.txt, que o aplicar.sh põe em motivo_reinicio.txt)
motivo() {
  [ -f "$PLUG/motivo_reinicio.txt" ] || return 0
  grep -v '^[[:space:]]*\(#.*\)\?$' "$PLUG/motivo_reinicio.txt" | head -6 | sed 's/^[[:space:]]*[-*][[:space:]]*//' | {
    read -r m && anuncio "MOTIVO DO REINICIO: $m"
    while read -r c; do anuncio "CORRECAO: $c"; done
  }
}
online=$(python3 -c "import json,os,time,sys;f=sys.argv[1];d=json.load(open(f));j=d.get('jogadores',[]);print((len(j) if isinstance(j,list) else int(j or 0)) if time.time()-os.path.getmtime(f)<120 else 0)" "$PLUG/status.json" 2>/dev/null || echo 0)
if [ "${1:-}" = "avisar" ] && [ "${online:-0}" -gt 0 ] && systemctl is-active -q unturned; then
  echo "== $(date '+%F %T') avisando $online jogador(es)"
  # minutos de aviso antes de reiniciar (server-files/REINICIO-AVISO-MINUTOS, 1 a 30; padrão 1): avisa de minuto em minuto
  min=$(tr -dc '0-9' < "$REPO/server-files/REINICIO-AVISO-MINUTOS" 2>/dev/null); min=${min:-1}
  [ "$min" -lt 1 ] && min=1; [ "$min" -gt 30 ] && min=30
  for m in $(seq "$min" -1 1); do
    if [ "$m" = 1 ]; then anuncio "O SERVIDOR VAI REINICIAR EM 1 MINUTO. Guarde suas coisas. Volta em poucos segundos."
    else anuncio "O SERVIDOR VAI REINICIAR EM $m MINUTOS. Guarde suas coisas."; fi
    # motivo e correções no primeiro aviso, nos 5 min e no último minuto
    if [ "$m" = "$min" ] || [ "$m" = 5 ] || [ "$m" = 1 ]; then motivo; fi
    [ "$m" -gt 1 ] && sleep 60
  done
  sleep 30
  anuncio "O SERVIDOR REINICIA EM 30 SEGUNDOS. Guarde suas coisas."; sleep 20
  anuncio "O SERVIDOR REINICIA EM 10 SEGUNDOS."
  rm -f "$PLUG/salvar_feito.txt"; printf 'salvar\t0\t0\t0\t\n' >> "$PLUG/admin_comandos.txt"
  for i in $(seq 1 10); do sleep 1; [ -f "$PLUG/salvar_feito.txt" ] && break; done
  rm -f "$PLUG/salvar_feito.txt"
fi
echo "== $(date '+%F %T') atualizando o jogo"
systemctl stop unturned || true
# o motivo já foi mostrado: guarda pra quem entrar depois ver "O que mudou" e não repetir no próximo reinício
[ -f "$PLUG/motivo_reinicio.txt" ] && mv -f "$PLUG/motivo_reinicio.txt" "$PLUG/motivo_reinicio_mostrado.txt" && touch "$PLUG/motivo_reinicio_mostrado.txt"
sudo -u unturned bash "$REPO/scripts/update.sh" || echo "SteamCMD falhou; religando com a versao que tem"
for d in "$REPO"/server-files/Rocket/Plugins/*.dll; do
  install -o unturned -g unturned -m 644 "$d" "$INST/Rocket/Plugins/"
done
systemctl start unturned
echo "== $(date '+%F %T') jogo religado"
