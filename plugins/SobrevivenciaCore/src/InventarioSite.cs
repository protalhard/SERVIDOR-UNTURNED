using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text;
using Rocket.Unturned.Player;
using SDG.NetTransport;
using SDG.Unturned;
using Steamworks;
using UnityEngine;

namespace SobrevivenciaCore
{
    /// <summary>Inventário dos jogadores no painel admin do site.
    /// Ver: o site grava inv_ver.txt (Steam IDs, um por linha) toda vez que alguém olha; enquanto o arquivo for
    /// recente (20 s), o plugin grava inventarios.json a cada 2 s com esses jogadores (só os online).
    /// Mudar: o site manda pelo admin_comandos.txt (texto = "pedido|dados") e o plugin responde em inv_resultados.json.
    ///   inv_retirar  dados = "pagina,x,y,id;..." (pagina 0/1 = armas; roupa: "r,chapeu,id")
    ///   inv_dar      dados = "id,quantidade"
    ///   inv_veiculo  dados = "id"
    ///   inv_dinheiro dados = "bolso|banco,valor" (valor negativo tira, positivo dá)
    /// Precisa da permissão "Itens" (ou ser dono).</summary>
    public partial class Plugin
    {
        float proxInventarios, proxCatalogo;
        bool catalogoFeito;

        /// <summary>catalogo.json: todos os itens e veículos (id, nome, tipo) pra busca do "dar item" no site.</summary>
        /// Devolve false enquanto os itens do mapa (California 2, id >= 4000) não carregaram: aí grava de novo depois.
        bool GravarCatalogo()
        {
            var itens = new List<ItemAsset>();
            Assets.find(itens);
            bool temMapa = itens.Any(a => a.id >= 4000);
            var veics = new List<VehicleAsset>();
            Assets.find(veics);
            var sb = new StringBuilder("{\"itens\":[");
            bool pri = true;
            foreach (var a in itens.Where(a => a.id != 0 && !string.IsNullOrEmpty(a.itemName)).OrderBy(a => a.id))
            {
                if (!pri) sb.Append(',');
                pri = false;
                sb.Append("{\"id\":").Append(a.id).Append(",\"nome\":").Append(Json(a.itemName)).Append(",\"tipo\":").Append(Json(a.type.ToString()))
                  .Append(",\"w\":").Append(a.size_x).Append(",\"h\":").Append(a.size_y).Append('}');
            }
            sb.Append("],\"veiculos\":[");
            pri = true;
            foreach (var v in veics.Where(v => v.id != 0 && !string.IsNullOrEmpty(v.vehicleName)).OrderBy(v => v.vehicleName))
            {
                if (!pri) sb.Append(',');
                pri = false;
                sb.Append("{\"id\":").Append(v.id).Append(",\"nome\":").Append(Json(v.vehicleName)).Append(",\"tipo\":").Append(Json(v.engine.ToString())).Append('}');
            }
            sb.Append("]}");
            var arq = Path.Combine(Directory, "catalogo.json");
            File.WriteAllText(arq + ".tmp", sb.ToString());
            if (File.Exists(arq)) File.Delete(arq);
            File.Move(arq + ".tmp", arq);
            return temMapa;
        }
        readonly List<string> invResultados = new List<string>();

        static readonly string[] NomesPaginas = { "Primária", "Secundária", "Mãos", "Mochila", "Colete", "Camisa", "Calça" };
        static readonly string[] Roupas = { "chapeu", "oculos", "mascara", "camisa", "colete", "mochila", "calca" };

        string ArqInvVer => Path.Combine(Directory, "inv_ver.txt");

        void TickInventarios()
        {
            if (Time.realtimeSinceStartup < proxInventarios) return;
            proxInventarios = Time.realtimeSinceStartup + 2f;
            try
            {
                // o catálogo saía antes dos itens do mapa carregarem (só os do jogo base): tenta de 30 em 30 s até ter o California 2
                if (!catalogoFeito && Time.realtimeSinceStartup >= proxCatalogo) { proxCatalogo = Time.realtimeSinceStartup + 30f; catalogoFeito = GravarCatalogo(); }
                if (!File.Exists(ArqInvVer)) return;
                if ((DateTime.UtcNow - File.GetLastWriteTimeUtc(ArqInvVer)).TotalSeconds > 20) return;
                var ids = new HashSet<ulong>();
                foreach (var l in File.ReadAllLines(ArqInvVer))
                    if (ulong.TryParse(l.Trim(), out var id)) ids.Add(id);
                GravarInventarios(ids);
            }
            catch (Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
        }

        void GravarInventarios(HashSet<ulong> ids)
        {
            var sb = new StringBuilder();
            sb.Append("{\"atualizado\":").Append(Estatisticas.Agora).Append(",\"jogadores\":[");
            bool pri = true;
            foreach (var sp in Provider.clients)
            {
                if (sp?.player == null || !ids.Contains(sp.playerID.steamID.m_SteamID)) continue;
                if (!pri) sb.Append(',');
                pri = false;
                InventarioJson(sb, UnturnedPlayer.FromSteamPlayer(sp));
            }
            sb.Append("]}");
            var arq = Path.Combine(Directory, "inventarios.json");
            File.WriteAllText(arq + ".tmp", sb.ToString());
            if (File.Exists(arq)) File.Delete(arq);
            File.Move(arq + ".tmp", arq);
        }

        static ItemAsset AssetItem(ushort id) => id == 0 ? null : Assets.find(EAssetType.ITEM, id) as ItemAsset;

        static void ItemJson(StringBuilder sb, ushort id, byte qtd, byte qualidade)
        {
            var a = AssetItem(id);
            sb.Append("\"id\":").Append(id).Append(",\"nome\":").Append(Json(a?.itemName ?? ("Item " + id)))
              .Append(",\"qtd\":").Append(a != null && a.amount > 1 ? qtd : 0).Append(",\"max\":").Append(a?.amount ?? 1)
              .Append(",\"qualidade\":").Append(qualidade);
        }

        void InventarioJson(StringBuilder sb, UnturnedPlayer p)
        {
            var pl = p.Player;
            var id = Id(p);
            var pos = pl.transform.position;
            sb.Append("{\"id\":\"").Append(id).Append("\",\"nome\":").Append(Json(p.CharacterName))
              .Append(",\"vida\":").Append(pl.life.health).Append(",\"comida\":").Append(pl.life.food)
              .Append(",\"agua\":").Append(pl.life.water).Append(",\"virus\":").Append(pl.life.virus)
              .Append(",\"bolso\":").Append(Dinheiro.NoBolso(p)).Append(",\"banco\":").Append(Banco.Saldo(id))
              .Append(",\"pos\":\"").Append(Mathf.RoundToInt(pos.x)).Append(", ").Append(Mathf.RoundToInt(pos.z)).Append('"');

            var c = pl.clothing;
            var roupas = new (string slot, ushort id, byte q)[]
            {
                ("chapeu", c.hat, c.hatQuality), ("oculos", c.glasses, c.glassesQuality), ("mascara", c.mask, c.maskQuality),
                ("camisa", c.shirt, c.shirtQuality), ("colete", c.vest, c.vestQuality), ("mochila", c.backpack, c.backpackQuality),
                ("calca", c.pants, c.pantsQuality)
            };
            sb.Append(",\"roupas\":[");
            for (int i = 0; i < roupas.Length; i++)
            {
                if (i > 0) sb.Append(',');
                sb.Append("{\"slot\":\"").Append(roupas[i].slot).Append("\",");
                ItemJson(sb, roupas[i].id, 1, roupas[i].q);
                sb.Append('}');
            }
            sb.Append("],\"paginas\":[");
            var inv = pl.inventory;
            for (byte pg = 0; pg < PlayerInventory.STORAGE; pg++)
            {
                var its = inv.items[pg];
                if (pg > 0) sb.Append(',');
                sb.Append("{\"pagina\":").Append(pg).Append(",\"nome\":").Append(Json(pg < NomesPaginas.Length ? NomesPaginas[pg] : "Página " + pg))
                  .Append(",\"largura\":").Append(its?.width ?? 0).Append(",\"altura\":").Append(its?.height ?? 0).Append(",\"itens\":[");
                if (its != null)
                    for (byte i = 0; i < its.getItemCount(); i++)
                    {
                        var j = its.getItem(i);
                        if (i > 0) sb.Append(',');
                        sb.Append("{\"x\":").Append(j.x).Append(",\"y\":").Append(j.y).Append(",\"rot\":").Append(j.rot)
                          .Append(",\"w\":").Append(j.size_x).Append(",\"h\":").Append(j.size_y).Append(',');
                        ItemJson(sb, j.item.id, j.item.amount, j.item.quality);
                        sb.Append('}');
                    }
                sb.Append("]}");
            }
            sb.Append("]}");
        }

        // ---------- ações do site ----------

        bool PodeItens(ulong quem) => EhDono(quem) || (staff.TryGetValue(quem, out var m) && m.Perms.Contains("Itens"));

        /// <summary>Chamado pelo LerComandosAdmin. Devolve false se a ação não é de inventário.</summary>
        bool ComandoInventario(string acao, ulong alvo, ulong quem, string texto)
        {
            if (!acao.StartsWith("inv_")) return false;
            var partes = (texto ?? "").Split(new[] { '|' }, 2);
            var pedido = partes[0].Trim();
            var dados = partes.Length > 1 ? partes[1] : "";
            if (!PodeItens(quem))
            {
                LogGuard($"COMANDO NEGADO do site: {acao} por {quem} (sem permissao Itens)");
                ResultadoInv(pedido, false, "sem a permissão Itens");
                return true;
            }
            var p = UnturnedPlayer.FromCSteamID(new CSteamID(alvo));
            if (p?.Player == null || PlayerTool.getSteamPlayer(alvo) == null)
            {
                ResultadoInv(pedido, false, "o jogador saiu do servidor");
                return true;
            }
            string r;
            bool ok = true;
            try
            {
                switch (acao)
                {
                    case "inv_retirar": r = Retirar(p, dados, out ok); break;
                    case "inv_dar": r = DarItem(p, dados, out ok); break;
                    case "inv_veiculo": r = DarVeiculo(p, dados, out ok); break;
                    case "inv_dinheiro": r = MexerDinheiro(p, dados, out ok); break;
                    default: r = "ação desconhecida"; ok = false; break;
                }
            }
            catch (Exception e) { Rocket.Core.Logging.Logger.LogException(e); r = "erro: " + e.Message; ok = false; }
            LogAdminNome(NomeDe(quem) + " (site)", quem, $"INVENTARIO {Chat.Limpar(p.CharacterName)} ({alvo}): {r}");
            ResultadoInv(pedido, ok, r);
            proxInventarios = 0; // regrava o inventário logo
            return true;
        }

        void ResultadoInv(string pedido, bool ok, string texto)
        {
            if (pedido == "") return;
            invResultados.Add("\"" + pedido.Replace("\"", "") + "\":{\"ok\":" + (ok ? "true" : "false") + ",\"texto\":" + Json(texto) + ",\"quando\":" + Estatisticas.Agora + "}");
            while (invResultados.Count > 40) invResultados.RemoveAt(0);
            try
            {
                var arq = Path.Combine(Directory, "inv_resultados.json");
                File.WriteAllText(arq + ".tmp", "{" + string.Join(",", invResultados) + "}");
                if (File.Exists(arq)) File.Delete(arq);
                File.Move(arq + ".tmp", arq);
            }
            catch { }
        }

        string Retirar(UnturnedPlayer p, string dados, out bool ok)
        {
            var inv = p.Player.inventory;
            var tirados = new List<string>();
            int falhou = 0;
            var roupas = new List<(string slot, ushort id)>();
            // primeiro os itens das grades (antes de tirar a roupa que guarda eles)
            foreach (var parte in dados.Split(new[] { ';' }, StringSplitOptions.RemoveEmptyEntries))
            {
                var c = parte.Split(',');
                if (c.Length == 3 && c[0] == "r" && Roupas.Contains(c[1]) && ushort.TryParse(c[2], out var rid)) { roupas.Add((c[1], rid)); continue; }
                if (c.Length != 4 || !byte.TryParse(c[0], out var pg) || !byte.TryParse(c[1], out var x) || !byte.TryParse(c[2], out var y)
                    || !ushort.TryParse(c[3], out var id) || pg >= PlayerInventory.STORAGE) { falhou++; continue; }
                var idx = inv.getIndex(pg, x, y);
                var jar = idx == byte.MaxValue ? null : inv.getItem(pg, idx);
                if (jar == null || jar.item.id != id) { falhou++; continue; }
                inv.removeItem(pg, idx);
                tirados.Add(AssetItem(id)?.itemName ?? id.ToString());
            }
            foreach (var (slot, rid) in roupas)
            {
                if (TirarRoupa(p.Player.clothing, slot, rid)) tirados.Add(AssetItem(rid)?.itemName ?? rid.ToString());
                else falhou++;
            }
            ok = tirados.Count > 0;
            if (ok) Chat.Para(p, Chat.Cor(S.CorDestaque, Chat.Forte("STAFF: ")) + $"a staff retirou {tirados.Count} item(ns) do seu inventário.");
            var r = tirados.Count == 0 ? "nenhum item retirado" : $"retirou {tirados.Count}: " + string.Join(", ", tirados);
            if (falhou > 0) r += $" ({falhou} não estava(m) mais no lugar)";
            return r;
        }

        static readonly Dictionary<string, string> CampoRoupa = new Dictionary<string, string>
        {
            { "chapeu", "SendWearHat" }, { "oculos", "SendWearGlasses" }, { "mascara", "SendWearMask" }, { "camisa", "SendWearShirt" },
            { "colete", "SendWearVest" }, { "mochila", "SendWearBackpack" }, { "calca", "SendWearPants" }
        };

        /// <summary>Tira a roupa sem devolver pro inventário (o askWear do jogo devolve). O que estava dentro dela cai no chão,
        /// igual quando o jogador tira a mochila cheia.</summary>
        static bool TirarRoupa(PlayerClothing c, string slot, ushort id)
        {
            ushort atual = slot switch
            {
                "chapeu" => c.hat, "oculos" => c.glasses, "mascara" => c.mask, "camisa" => c.shirt,
                "colete" => c.vest, "mochila" => c.backpack, _ => c.pants
            };
            if (atual == 0 || atual != id) return false;
            var f = typeof(PlayerClothing).GetField(CampoRoupa[slot], BindingFlags.NonPublic | BindingFlags.Static);
            var metodo = f?.GetValue(null);
            if (metodo == null) return false;
            var conexoes = Provider.GatherRemoteClientConnections();
            var netId = c.GetNetId();
            var invoca = metodo.GetType().GetMethods().FirstOrDefault(m => m.Name == "InvokeAndLoopback" && m.GetParameters().Length == 7
                && m.GetParameters()[2].ParameterType.IsInstanceOfType(conexoes));
            if (invoca == null) return false;
            invoca.Invoke(metodo, new object[] { netId, ENetReliability.Reliable, conexoes, Guid.Empty, (byte)0, new byte[0], false });
            return true;
        }

        string DarItem(UnturnedPlayer p, string dados, out bool ok)
        {
            var c = dados.Split(',');
            ok = false;
            if (c.Length < 1 || !ushort.TryParse(c[0], out var id) || AssetItem(id) == null) return "item não existe";
            int qtd = c.Length > 1 && int.TryParse(c[1], out var q) ? Mathf.Clamp(q, 1, 100) : 1;
            var a = AssetItem(id);
            for (int i = 0; i < qtd; i++) p.Player.inventory.forceAddItem(new Item(id, EItemOrigin.ADMIN), true);
            ok = true;
            Chat.Para(p, Chat.Cor(S.CorDestaque, Chat.Forte("STAFF: ")) + $"você recebeu {qtd}x {a.itemName}.");
            return $"deu {qtd}x {a.itemName} ({id})";
        }

        string DarVeiculo(UnturnedPlayer p, string dados, out bool ok)
        {
            ok = false;
            if (!ushort.TryParse(dados.Trim(), out var id) || !(Assets.find(EAssetType.VEHICLE, id) is VehicleAsset va)) return "veículo não existe";
            ok = VehicleTool.giveVehicle(p.Player, id);
            if (ok) Chat.Para(p, Chat.Cor(S.CorDestaque, Chat.Forte("STAFF: ")) + $"você recebeu um {va.vehicleName}, trancado no seu nome.");
            return ok ? $"deu o veículo {va.vehicleName} ({id})" : "não deu pra criar o veículo ali";
        }

        string MexerDinheiro(UnturnedPlayer p, string dados, out bool ok)
        {
            ok = false;
            var c = dados.Split(',');
            if (c.Length != 2 || !long.TryParse(c[1].Trim(), out var valor) || valor == 0 || Math.Abs(valor) > 100_000_000) return "valor inválido";
            var id = Id(p);
            if (c[0] == "banco")
            {
                var antes = Banco.Saldo(id);
                Banco.Somar(id, valor);
                var feito = Banco.Saldo(id) - antes;
                ok = true;
                Chat.Para(p, Chat.Cor(S.CorDestaque, Chat.Forte("STAFF: ")) + (feito < 0 ? $"a staff retirou R$ {-feito} do seu banco." : $"a staff depositou R$ {feito} no seu banco."));
                return (feito < 0 ? $"tirou R$ {-feito} do banco" : $"deu R$ {feito} no banco") + $" (saldo R$ {Banco.Saldo(id)})";
            }
            if (c[0] == "bolso")
            {
                if (valor > 0) { Dinheiro.Dar(p, valor); ok = true; return $"deu R$ {valor} em notas no bolso"; }
                var tem = Dinheiro.NoBolso(p);
                var tirar = Math.Min(tem, -valor);
                if (tirar <= 0) return "ele não tem dinheiro no bolso";
                var total = Dinheiro.RecolherTudo(p);
                Dinheiro.Dar(p, total - tirar);
                ok = true;
                Chat.Para(p, Chat.Cor(S.CorDestaque, Chat.Forte("STAFF: ")) + $"a staff retirou R$ {tirar} do seu bolso.");
                return $"tirou R$ {tirar} do bolso (ficou R$ {Dinheiro.NoBolso(p)})";
            }
            return "escolha bolso ou banco";
        }
    }
}
