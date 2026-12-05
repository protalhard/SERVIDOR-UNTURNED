using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Newtonsoft.Json;
using SDG.Unturned;

namespace SobrevivenciaCore
{
    /// <summary>Loot das caixas de eventos editado pelo site (aba "Loot dos eventos" do painel admin).
    /// O site grava loot_eventos.json na pasta do plugin; o plugin relê quando o arquivo muda, então vale no próximo evento
    /// sem reiniciar. Cada caixa (auto_helicrash, auto_helicrash2, auto_comboio, auto_evento, auto_armas, auto_equip) tem um modo:
    /// "sorteio" (como sempre), "fixo" (só os itens do site) ou "junto" (itens do site + o sorteio).
    /// Cada item tem quantidade e chance (1-100%).
    /// O plugin também grava itens_catalogo.json (todos os itens do jogo e dos mods) pro site montar a busca.</summary>
    public partial class Plugin
    {
        public class ItemLootEvento
        {
            [JsonProperty("id")] public ushort Id;
            [JsonProperty("qt")] public int Qt = 1;
            [JsonProperty("ch")] public int Ch = 100;
        }

        public class CaixaLootEvento
        {
            [JsonProperty("modo")] public string Modo = "sorteio";
            [JsonProperty("itens")] public List<ItemLootEvento> Itens = new List<ItemLootEvento>();
        }

        class ArquivoLootEventos
        {
            [JsonProperty("caixas")] public Dictionary<string, CaixaLootEvento> Caixas = new Dictionary<string, CaixaLootEvento>();
        }

        string ArqLootEventos => Path.Combine(Directory, "loot_eventos.json");
        ArquivoLootEventos lootEventos;
        DateTime lootEventosData;

        ArquivoLootEventos LootEventos()
        {
            try
            {
                if (!File.Exists(ArqLootEventos)) { lootEventos = null; return null; }
                var data = File.GetLastWriteTimeUtc(ArqLootEventos);
                if (lootEventos != null && data == lootEventosData) return lootEventos;
                lootEventos = JsonConvert.DeserializeObject<ArquivoLootEventos>(File.ReadAllText(ArqLootEventos)) ?? new ArquivoLootEventos();
                lootEventosData = data;
                Rocket.Core.Logging.Logger.Log("[Loot eventos] lido do site: " + string.Join(", ",
                    lootEventos.Caixas.Select(c => $"{c.Key}={c.Value?.Modo}/{c.Value?.Itens?.Count ?? 0}")));
            }
            catch (Exception e) { Rocket.Core.Logging.Logger.Log("[Loot eventos] arquivo invalido: " + e.Message); }
            return lootEventos;
        }

        /// <summary>Caixa configurada no site com modo diferente de sorteio (null = usa só o sorteio).</summary>
        CaixaLootEvento CaixaDoSite(string tipo)
        {
            var arq = LootEventos();
            if (arq?.Caixas == null || tipo == null || !arq.Caixas.TryGetValue(tipo, out var c) || c == null) return null;
            if (c.Modo != "fixo" && c.Modo != "junto") return null;
            return c;
        }

        /// <summary>Os itens que o site mandou pôr nessa caixa, já com a chance sorteada.</summary>
        List<ItemKit> ItensDoSite(CaixaLootEvento c)
        {
            var r = new List<ItemKit>();
            foreach (var it in c.Itens ?? new List<ItemLootEvento>())
            {
                if (it == null || it.Id == 0 || !Itens.Existe(it.Id)) continue;
                int ch = Math.Max(1, Math.Min(100, it.Ch));
                if (ch < 100 && sorte.Next(100) >= ch) continue;
                r.Add(new ItemKit(it.Id, Math.Max(1, Math.Min(100, it.Qt))));
            }
            return r;
        }
    }
}
