using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Rocket.Unturned.Player;

namespace SobrevivenciaCore
{
    /// <summary>Motivo do reinício e o que foi corrigido (server-files/MOTIVO-REINICIO.txt, copiado pelo aplicar.sh
    /// pra pasta do plugin como motivo_reinicio.txt). Linha 1 = motivo; as outras = correções/novidades.
    /// Vai junto dos avisos de reinício; quando o servidor desliga, o arquivo vira motivo_reinicio_mostrado.txt
    /// (não repete no reinício seguinte) e quem entra nas 3 h depois vê "O que mudou".</summary>
    public static class MotivoReinicio
    {
        static Sistemas S => Plugin.Instancia.S;
        static string Pasta => Plugin.Instancia.Directory;
        static string Arq => Path.Combine(Pasta, "motivo_reinicio.txt");
        static string ArqMostrado => Path.Combine(Pasta, "motivo_reinicio_mostrado.txt");

        static List<string> Linhas(string arq)
        {
            try
            {
                if (!File.Exists(arq)) return new List<string>();
                return File.ReadAllLines(arq).Select(l => Chat.Limpar(l).Trim().TrimStart('-', '*', ' ').Trim())
                    .Where(l => l != "" && !l.StartsWith("#")).Take(6).ToList();
            }
            catch { return new List<string>(); }
        }

        public static bool Tem => Linhas(Arq).Count > 0;

        /// <summary>Manda o motivo e as correções pra todo mundo (junto do aviso de reinício).</summary>
        public static void Anunciar()
        {
            var l = Linhas(Arq);
            if (l.Count == 0) return;
            Chat.Todos(Chat.Cor(S.CorDestaque, Chat.Forte("MOTIVO DO REINICIO: ")) + Chat.Cor("#FFFFFF", l[0]));
            foreach (var c in l.Skip(1))
                Chat.Todos(Chat.Cor(S.CorDestaque, Chat.Forte("CORRECAO: ")) + Chat.Cor("#FFFFFF", c));
        }

        /// <summary>Na hora de desligar: guarda como "já mostrado" pra não repetir no próximo reinício.</summary>
        public static void MarcarMostrado()
        {
            try
            {
                if (!File.Exists(Arq)) return;
                File.Copy(Arq, ArqMostrado, true);
                File.SetLastWriteTimeUtc(ArqMostrado, DateTime.UtcNow);
                File.Delete(Arq);
            }
            catch (Exception ex) { Rocket.Core.Logging.Logger.LogException(ex); }
        }

        /// <summary>Quem entra até 3 h depois do reinício vê o que mudou.</summary>
        public static void AoEntrar(UnturnedPlayer p)
        {
            try
            {
                if (!File.Exists(ArqMostrado) || (DateTime.UtcNow - File.GetLastWriteTimeUtc(ArqMostrado)).TotalHours > 3) return;
                var l = Linhas(ArqMostrado);
                if (l.Count < 2) return;
                Chat.Para(p, Chat.Cor(S.CorDestaque, Chat.Forte("O QUE MUDOU NO ULTIMO REINICIO:")));
                foreach (var c in l.Skip(1)) Chat.Para(p, Chat.Cor("#FFFFFF", "- " + c));
            }
            catch { }
        }
    }
}
