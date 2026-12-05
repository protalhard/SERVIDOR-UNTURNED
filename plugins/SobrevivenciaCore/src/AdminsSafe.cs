using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using SDG.Unturned;
using Steamworks;
using UnityEngine;

namespace SobrevivenciaCore
{
    /// <summary>Admins de verdade e o chão das safes.
    /// - admins.txt (vem do repo: server-files/admins.txt, o aplicar.sh copia): cada Steam ID ali vira admin do jogo
    ///   (Adminlist do Unturned: /give, /i, @ comandos, tudo do Rocket) e tem todas as permissões da staff do plugin.
    /// - Chão das safes não some mais: o jogo apaga peça "abandonada" depois de Decay_Time (7 dias sem o dono entrar).
    ///   A cada 30 s as peças dentro das safes e áreas montadas (mercado negro, caçador) ficam como "ativas".
    /// - restaurar_safe/PEDIDO (o aplicar.sh cria, com Structures.dat tirados dos backups): põe de volta o piso,
    ///   pilar e rampa das safes que estavam no backup e sumiram. Não duplica o que já está lá.</summary>
    public partial class Plugin
    {
        HashSet<ulong> adminsArquivo = new HashSet<ulong>();
        DateTime adminsLidoEm = DateTime.MinValue;
        float proximoAtivoSafe;

        string ArqAdmins => Path.Combine(Directory, "admins.txt");
        string PastaRestaurar => Path.Combine(Directory, "restaurar_safe");

        HashSet<ulong> Admins()
        {
            try
            {
                var m = File.Exists(ArqAdmins) ? File.GetLastWriteTimeUtc(ArqAdmins) : DateTime.MinValue;
                if (m != adminsLidoEm)
                {
                    adminsLidoEm = m;
                    var novo = new HashSet<ulong>();
                    if (m != DateTime.MinValue)
                        foreach (var l in File.ReadAllLines(ArqAdmins))
                        {
                            var t = l.Split('#')[0].Trim().Split(new[] { ' ', '\t', ';', ',' }, StringSplitOptions.RemoveEmptyEntries);
                            if (t.Length > 0 && ulong.TryParse(t[0], out var id) && id > 76561190000000000UL) novo.Add(id);
                        }
                    adminsArquivo = novo;
                }
            }
            catch (Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            return adminsArquivo;
        }

        public bool EhAdminFixo(ulong id) => Admins().Contains(id);

        void TickAdminsSafe()
        {
            try { DarAdminsOnline(); } catch (Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            if (!Level.isLoaded) return;
            try { ManterSafesAtivas(); } catch (Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { if (Time.realtimeSinceStartup > 60f) RestaurarSafeSePedido(); } catch (Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
        }

        void DarAdminsOnline()
        {
            var lista = Admins();
            if (lista.Count == 0) return;
            foreach (var sp in Provider.clients.ToList())
            {
                if (sp == null || sp.isAdmin || !lista.Contains(sp.playerID.steamID.m_SteamID)) continue;
                var dono = SteamAdminlist.ownerID.m_SteamID != 0 ? SteamAdminlist.ownerID : sp.playerID.steamID;
                SteamAdminlist.admin(sp.playerID.steamID, dono);
                Rocket.Core.Logging.Logger.Log($"[ADMIN] {Chat.Limpar(sp.playerID.characterName)} ({sp.playerID.steamID}) virou admin do jogo (admins.txt)");
                try { Chat.Ok(Rocket.Unturned.Player.UnturnedPlayer.FromSteamPlayer(sp), "Voce agora e ADMIN do servidor (comandos do jogo e do Rocket liberados)."); } catch { }
            }
        }

        List<Vector3> areasProtegidas; float areasLidasEm = -999f;

        /// <summary>Dentro de safe zone, ou a até 70 m do centro de uma área montada (safe, mercado negro, caçador).
        /// Mesma regra do wipe de bases.</summary>
        bool PontoDeSafe(Vector3 p)
        {
            if (ZonaSeguraEm(p) != null) return true;
            if (areasProtegidas == null || Time.realtimeSinceStartup - areasLidasEm > 300f)
            {
                areasProtegidas = AreasDoMapa().Where(a => a.Tipo != "atm").Select(a => a.Pos).ToList();
                areasLidasEm = Time.realtimeSinceStartup;
            }
            foreach (var a in areasProtegidas) { float dx = a.x - p.x, dz = a.z - p.z; if (dx * dx + dz * dz < 70f * 70f) return true; }
            return false;
        }

        /// <summary>Peça de safe não envelhece: o jogo não salva peça com objActiveDate mais velho que Decay_Time.</summary>
        void ManterSafesAtivas()
        {
            if (Time.realtimeSinceStartup < proximoAtivoSafe) return;
            proximoAtivoSafe = Time.realtimeSinceStartup + 600f;
            uint agora = Provider.time;
            int n = 0;
            for (byte x = 0; x < Regions.WORLD_SIZE; x++)
                for (byte y = 0; y < Regions.WORLD_SIZE; y++)
                {
                    foreach (var d in BarricadeManager.regions[x, y].drops)
                    {
                        var sd = d?.GetServersideData();
                        if (sd == null || d.model == null || sd.objActiveDate == agora) continue;
                        if (!PontoDeSafe(d.model.position) && !EhDono(sd.owner)) continue;
                        sd.objActiveDate = agora; n++;
                    }
                    if (!StructureManager.tryGetRegion(x, y, out var sreg)) continue;
                    foreach (var d in sreg.drops)
                    {
                        var sd = d?.GetServersideData();
                        if (sd == null || d.model == null || sd.objActiveDate == agora) continue;
                        if (!PontoDeSafe(d.model.position) && !EhDono(sd.owner)) continue;
                        sd.objActiveDate = agora; n++;
                    }
                }
            if (n > 0 && !safesAtivasLogado) { safesAtivasLogado = true; Rocket.Core.Logging.Logger.Log($"[Safe] {n} pecas das safes marcadas como ativas (nao somem por abandono)"); }
        }
        bool safesAtivasLogado;

        class PecaSalva { public ItemStructureAsset Asset; public ushort Vida; public Vector3 Pos; public Quaternion Rot; public ulong Dono, Grupo; }

        /// <summary>Lê um Structures.dat (mesmo formato do StructureManager.load do jogo, versões 8 e 9).</summary>
        static List<PecaSalva> LerEstruturas(string arq, out string erro)
        {
            erro = null;
            var r = new List<PecaSalva>();
            River river = null;
            try
            {
                river = new River(arq, false);
                byte versao = river.readByte();
                if (versao < 8) { erro = "versao " + versao + " antiga"; return r; }
                river.readUInt32(); // serverActiveDate
                river.readUInt32(); // instanceCount
                for (int rx = 0; rx < Regions.WORLD_SIZE; rx++)
                    for (int ry = 0; ry < Regions.WORLD_SIZE; ry++)
                    {
                        ushort qtd = river.readUInt16();
                        for (int i = 0; i < qtd; i++)
                        {
                            var guid = river.readGUID();
                            river.readUInt32(); // instanceID
                            var vida = river.readUInt16();
                            var pos = river.readSingleVector3();
                            Quaternion rot;
                            if (versao < 9)
                            {
                                byte a = river.readByte(), b = river.readByte(), c = river.readByte();
                                rot = Quaternion.Euler(a * 2f, b * 2f, c * 2f);
                            }
                            else rot = river.readSingleQuaternion();
                            ulong dono = river.readUInt64(), grupo = river.readUInt64();
                            river.readUInt32(); // objActiveDate
                            if (Assets.find(guid) is ItemStructureAsset asset)
                                r.Add(new PecaSalva { Asset = asset, Vida = vida, Pos = pos, Rot = rot, Dono = dono, Grupo = grupo });
                        }
                    }
            }
            catch (Exception e) { erro = e.Message; }
            finally { try { river?.closeRiver(); } catch { } }
            return r;
        }

        /// <summary>Pedido do servidor (aplicar.sh): restaura o piso das safes do backup com mais peças de safe.</summary>
        void RestaurarSafeSePedido()
        {
            var pedido = Path.Combine(PastaRestaurar, "PEDIDO");
            if (!File.Exists(pedido)) return;
            try { File.Delete(pedido); } catch { return; }
            string r;
            try { r = RestaurarChaoSafes(); }
            catch (Exception e) { Rocket.Core.Logging.Logger.LogException(e); r = "erro: " + e.Message; }
            Rocket.Core.Logging.Logger.Log("[Safe] restaurar: " + r);
            LogAdminNome("servidor", 0, "RESTAUROU CHAO DAS SAFES: " + r);
            try { File.WriteAllText(Path.Combine(PastaRestaurar, "resultado.txt"), DateTime.Now.ToString("dd/MM HH:mm") + " " + r + Environment.NewLine); } catch { }
        }

        public string RestaurarChaoSafes()
        {
            if (!System.IO.Directory.Exists(PastaRestaurar)) return "sem backups na pasta restaurar_safe";
            var arquivos = System.IO.Directory.GetFiles(PastaRestaurar, "Structures.dat", SearchOption.AllDirectories);
            // só os do mapa atual (pasta Level/<mapa>)
            var doMapa = arquivos.Where(a => string.Equals(Path.GetFileName(Path.GetDirectoryName(a)), Level.info?.name, StringComparison.OrdinalIgnoreCase)).ToArray();
            if (doMapa.Length > 0) arquivos = doMapa;
            if (arquivos.Length == 0) return "nenhum Structures.dat nos backups";
            // escolhe o backup com mais peças dentro das safes (o de antes do wipe)
            List<PecaSalva> melhor = null; string nomeMelhor = null; var relat = new List<string>();
            foreach (var a in arquivos)
            {
                var pecas = LerEstruturas(a, out var erro).Where(p => PontoDeSafe(p.Pos)).ToList();
                var nome = Path.GetFileName(Path.GetDirectoryName(Path.GetDirectoryName(a)) ?? a);
                relat.Add($"{nome}: {(erro != null ? "erro " + erro : pecas.Count + " pecas de safe")}");
                if (erro == null && (melhor == null || pecas.Count > melhor.Count)) { melhor = pecas; nomeMelhor = nome; }
            }
            if (melhor == null || melhor.Count == 0) return "nenhum backup tinha piso de safe (" + string.Join("; ", relat) + ")";
            // o que já existe agora (não duplica)
            var existentes = new List<(Guid g, Vector3 p)>();
            for (byte x = 0; x < Regions.WORLD_SIZE; x++)
                for (byte y = 0; y < Regions.WORLD_SIZE; y++)
                    if (StructureManager.tryGetRegion(x, y, out var sreg))
                        foreach (var d in sreg.drops) if (d?.model != null && d.asset != null) existentes.Add((d.asset.GUID, d.model.position));
            int postas = 0, ja = 0, falhou = 0;
            foreach (var p in melhor)
            {
                if (existentes.Any(e => e.g == p.Asset.GUID && (e.p - p.Pos).sqrMagnitude < 0.25f)) { ja++; continue; }
                var ok = StructureManager.dropReplicatedStructure(new Structure(p.Asset, p.Vida == 0 ? p.Asset.health : p.Vida), p.Pos, p.Rot, p.Dono, p.Grupo);
                if (ok) { postas++; existentes.Add((p.Asset.GUID, p.Pos)); } else falhou++;
            }
            proximoAtivoSafe = 0f;
            if (postas > 0) SaveManager.save();
            return $"backup {nomeMelhor}: {postas} pecas postas de volta, {ja} ja estavam la, {falhou} falharam ({string.Join("; ", relat)})";
        }
    }
}
