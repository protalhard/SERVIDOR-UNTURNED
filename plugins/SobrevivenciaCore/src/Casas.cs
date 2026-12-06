using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using SDG.Unturned;
using UnityEngine;

namespace SobrevivenciaCore
{
    /// <summary>Uma home com nome, presa a uma cama que o jogador colocou.</summary>
    public class Casa
    {
        public string Nome;
        public Vector3 Pos;
    }

    /// <summary>Homes com nome (/sethome, /home nome, /homes, /delhome, /renamehome). Arquivo homes.tsv.</summary>
    public class Casas
    {
        readonly string arquivo;
        readonly Dictionary<ulong, List<Casa>> casas = new Dictionary<ulong, List<Casa>>();
        static readonly CultureInfo Inv = CultureInfo.InvariantCulture;

        public Casas(string pasta)
        {
            arquivo = Path.Combine(pasta, "homes.tsv");
            if (!File.Exists(arquivo)) return;
            foreach (var linha in File.ReadAllLines(arquivo))
            {
                var c = linha.Split('\t');
                if (c.Length < 5 || !ulong.TryParse(c[0], out var id)) continue;
                if (!float.TryParse(c[2], NumberStyles.Float, Inv, out var x) ||
                    !float.TryParse(c[3], NumberStyles.Float, Inv, out var y) ||
                    !float.TryParse(c[4], NumberStyles.Float, Inv, out var z)) continue;
                De(id).Add(new Casa { Nome = c[1], Pos = new Vector3(x, y, z) });
            }
        }

        public List<Casa> De(ulong id)
        {
            if (!casas.TryGetValue(id, out var l)) casas[id] = l = new List<Casa>();
            return l;
        }

        /// <summary>Acha a home pelo nome. Primeiro igual (sem ligar pra maiúscula); se não achar, compara só letras e números
        /// sem acento, então "/home 1" acha a home "1]" e "/home casa" acha "Casa!" (nomes com símbolo digitado sem querer).</summary>
        public Casa Achar(ulong id, string nome)
        {
            var minhas = De(id);
            nome = (nome ?? "").Trim();
            var exata = minhas.FirstOrDefault(c => c.Nome.Trim().Equals(nome, StringComparison.OrdinalIgnoreCase));
            if (exata != null) return exata;
            var chave = Chave(nome);
            if (chave.Length == 0) return null;
            var parecidas = minhas.Where(c => Chave(c.Nome) == chave).ToList();
            return parecidas.Count == 1 ? parecidas[0] : null;
        }

        /// <summary>Nome só com letras, números e espaço simples (o que sobra de símbolos sai). Usado no /sethome e /renamehome.</summary>
        public static string NomeLimpo(string nome)
        {
            var sb = new System.Text.StringBuilder();
            foreach (var ch in nome ?? "")
                if (char.IsLetterOrDigit(ch) || ch == '-' || ch == '_') sb.Append(ch);
                else if (char.IsWhiteSpace(ch) && sb.Length > 0 && sb[sb.Length - 1] != ' ') sb.Append(' ');
            var r = sb.ToString().Trim();
            return r.Length > 20 ? r.Substring(0, 20).Trim() : r;
        }

        static string Chave(string nome)
        {
            var d = (nome ?? "").Normalize(System.Text.NormalizationForm.FormD);
            var sb = new System.Text.StringBuilder();
            foreach (var ch in d)
                if (char.IsLetterOrDigit(ch)) sb.Append(char.ToLowerInvariant(ch));
            return sb.ToString();
        }

        public void Salvar()
        {
            var linhas = casas.SelectMany(kv => kv.Value.Select(c => string.Join("\t", kv.Key, c.Nome,
                c.Pos.x.ToString("0.##", Inv), c.Pos.y.ToString("0.##", Inv), c.Pos.z.ToString("0.##", Inv))));
            var tmp = arquivo + ".tmp";
            File.WriteAllLines(tmp, linhas);
            if (File.Exists(arquivo)) File.Delete(arquivo);
            File.Move(tmp, arquivo);
        }

        /// <summary>Cama colocada pelo jogador (ou pelo grupo dele) a até `raio` metros.</summary>
        public static BarricadeDrop CamaPerto(Vector3 pos, ulong dono, ulong grupo, float raio = 4f)
        {
            if (!Regions.tryGetCoordinate(pos, out var rx, out var ry)) return null;
            BarricadeDrop melhor = null;
            float menor = raio;
            for (int x = Math.Max(0, rx - 1); x <= Math.Min(Regions.WORLD_SIZE - 1, rx + 1); x++)
                for (int y = Math.Max(0, ry - 1); y <= Math.Min(Regions.WORLD_SIZE - 1, ry + 1); y++)
                    foreach (var d in BarricadeManager.regions[x, y].drops)
                    {
                        if (!(d.interactable is InteractableBed) || d.model == null) continue;
                        var sd = d.GetServersideData();
                        if (sd.owner != dono && (grupo == 0 || sd.group != grupo)) continue;
                        float dist = Vector3.Distance(pos, d.model.position);
                        if (dist <= menor) { menor = dist; melhor = d; }
                    }
            return melhor;
        }
    }
}
