using System.Collections;
using System.Collections.Generic;
using System.Linq;
using Rocket.Core.Plugins;
using Rocket.Unturned;
using Rocket.Unturned.Chat;
using Rocket.Unturned.Events;
using Rocket.Unturned.Player;
using SDG.Unturned;
using Steamworks;
using UnityEngine;

namespace SobrevivenciaCore
{
    public partial class Plugin : RocketPlugin<Config>
    {
        public static Plugin Instancia;
        public Banco Banco;
        readonly Dictionary<ulong, string> zonaAtual = new Dictionary<ulong, string>();

        protected override void Load()
        {
            Instancia = this;
            ItemLoja.RevendaPorcento = System.Math.Max(0, System.Math.Min(100, Configuration.Instance.RevendaPorcento > 0 ? Configuration.Instance.RevendaPorcento : 60));
            Banco = new Banco(Directory);
            IniciarSistemas();
            LigarSafeZone();
            MigrarLojas();
            CarregarStaff();
            CarregarClaims();
            LigarFaccoes();
            LigarMenu();
            LigarTracer();
            LigarLojas();
            UnturnedPlayerEvents.OnPlayerDeath += AoMorrer;
            UnturnedPlayerEvents.OnPlayerDeath += AoMorrerTela;
            foreach (var sp in Provider.clients) OuvirDano(sp?.player);
            UnturnedPlayerEvents.OnPlayerUpdateStat += AoMudarStat;
            DamageTool.damagePlayerRequested += AoDanoNoJogador;
            LigarCriaturas();
            LigarTelaMorte();
            LigarInterface();
            LigarLootExtra();
            U.Events.OnPlayerConnected += AoConectar;
            PlayerInput.onPluginKeyTick += RelogioTecla;
            PlayerLife.OnPreDeath += RelogioAntesDeMorrer;
            U.Events.OnPlayerDisconnected += AoDesconectar;
            LigarLogJogadores();
            LigarLogRoubos();
            LigarArena();
            LigarRecompensas();
            UnturnedPlayerEvents.OnPlayerRevive += AoRenascer;
            ChatManager.onChatted += AoFalar;
            InvokeRepeating(nameof(ChecarZonas), 1f, 1f);
            InvokeRepeating(nameof(TickAdminsSafe), 10f, 30f);
            LigarGuard();
            Rocket.Core.Logging.Logger.Log($"SobrevivenciaCore carregado: {Configuration.Instance.Lojas.Count} lojas, " +
                $"{Configuration.Instance.Atms.Count} ATMs, {Configuration.Instance.ZonasSeguras.Count} safe zones.");
        }

        protected override void Unload()
        {
            CancelInvoke(nameof(ChecarZonas));
            CancelInvoke(nameof(TickAdminsSafe));
            DesligarGuard();
            DesligarMenu();
            DesligarTracer();
            DesligarLojas();
            DesligarFaccoes();
            UnturnedPlayerEvents.OnPlayerDeath -= AoMorrer;
            UnturnedPlayerEvents.OnPlayerDeath -= AoMorrerTela;
            foreach (var sp in Provider.clients) { PararDeOuvirDano(sp?.player); try { if (sp?.player != null) FecharTelaMorte(UnturnedPlayer.FromSteamPlayer(sp)); } catch { } }
            UnturnedPlayerEvents.OnPlayerUpdateStat -= AoMudarStat;
            DesligarSafeZone();
            PararSistemas();
            DamageTool.damagePlayerRequested -= AoDanoNoJogador;
            try { DesligarLootExtra(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { DesligarInterface(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { DesligarTelaMorte(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { DesligarCriaturas(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            U.Events.OnPlayerConnected -= AoConectar;
            PlayerInput.onPluginKeyTick -= RelogioTecla;
            PlayerLife.OnPreDeath -= RelogioAntesDeMorrer;
            U.Events.OnPlayerDisconnected -= AoDesconectar;
            DesligarLogJogadores();
            DesligarLogRoubos();
            DesligarArena();
            try { AcabarComboio(); } catch { }
            try { AcabarHeliCrash(false); } catch { }
            try { DesligarHudFixo(); } catch { }
            DesligarRecompensas();
            UnturnedPlayerEvents.OnPlayerRevive -= AoRenascer;
            ChatManager.onChatted -= AoFalar;
            Instancia = null;
        }

        public Color Cor => UnturnedChat.GetColorFromName(Configuration.Instance.CorMensagem, Color.yellow);

        public void Msg(UnturnedPlayer p, string texto) => Chat.Info(p, Chat.Limpar(texto));
        public void Erro(UnturnedPlayer p, string texto) => Chat.Erro(p, Chat.Limpar(texto));

        // ---------- Zonas ----------

        static float DistanciaPlana(Vector3 a, float x, float z)
        {
            var dx = a.x - x; var dz = a.z - z;
            return Mathf.Sqrt(dx * dx + dz * dz);
        }

        public Ponto ZonaSeguraEm(Vector3 pos)
            => Configuration.Instance.ZonasSeguras.FirstOrDefault(z => DistanciaPlana(pos, z.X, z.Z) <= z.Raio);

        public Ponto AtmPerto(Vector3 pos)
            => (S.AtmSoNaSafe && ZonaSeguraEm(pos) == null) ? null
             : Configuration.Instance.Atms.FirstOrDefault(a => Vector3.Distance(pos, new Vector3(a.X, a.Y, a.Z)) <= a.Raio);

        public Loja LojaPerto(Vector3 pos)
            => Configuration.Instance.Lojas
                .Where(l => l.Definido && Vector3.Distance(pos, new Vector3(l.X, l.Y, l.Z)) <= l.Raio)
                .OrderBy(l => Vector3.Distance(pos, new Vector3(l.X, l.Y, l.Z)))
                .FirstOrDefault();

        void ChecarZonas()
        {
            try { TickSistemas(); }
            catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { TickFaccoes(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { TickLootExtra(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { TickRaid(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { TickGaragem(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { TickBombas(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { TickLimiteVeiculos(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { TickMenus(); }
            catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
            try { TickSafe(); } catch (System.Exception e) { Rocket.Core.Logging.Logger.LogException(e); }
        }

        void AoDanoNoJogador(ref DamagePlayerParameters par, ref bool permitir)
        {
            if (!permitir || par.player == null) return;
            if (EhImortal(par.player)) { permitir = false; return; }
            var vitimaNaSafe = ProtegidoSafe(par.player);

            if (par.cause == EDeathCause.ZOMBIE || par.cause == EDeathCause.ANIMAL)
            {
                if (vitimaNaSafe && Configuration.Instance.BloquearZumbisNaSafe) permitir = false;
                return;
            }

            if (par.killer == CSteamID.Nil || par.killer == par.player.channel.owner.playerID.steamID) return;
            var atacante = PlayerTool.getPlayer(par.killer);
            if (atacante == null) return;

            var atacanteNaSafe = ProtegidoSafe(atacante);
            if (vitimaNaSafe || atacanteNaSafe) { permitir = false; return; }
            MarcarCombate(par.player);
            MarcarCombate(atacante);
        }

        // ---------- Kit inicial ----------

        void AoConectar(UnturnedPlayer p)
        {
            entrouEm[p.CSteamID.m_SteamID] = Time.realtimeSinceStartup;
            try { LogEntrou(p); } catch { }
            RelogioEntrou(p);
            try { AvisarLeilaoAoEntrar(p); } catch { }
            BarrarNaPausa(p);
            var id = p.CSteamID.m_SteamID;
            GuardLiberar(id, 15f);
            OuvirTeleporte(p.Player);
            OuvirDano(p.Player);
            EsconderMorteDoJogo(p.Player);
            bool novo = !Stats.Existe(id);
            if (!Banco.Existe(id) && Configuration.Instance.SaldoInicialBanco > 0)
                Banco.Somar(id, Configuration.Instance.SaldoInicialBanco);
            BoasVindas(p);
            StartCoroutine(Depois(4f, p, () => AoEntrarFaccao(p)));
            StartCoroutine(Depois(8f, p, () => AvisarRaidAoEntrar(p)));
            StartCoroutine(Depois(12f, p, () => MotivoReinicio.AoEntrar(p)));
            BuscarAvatar(id);
            StartCoroutine(Depois(3f, p, () => MostrarHud(p)));
            StartCoroutine(Depois(6f, p, () => MarcarSafeNoMapa(p)));
            StartCoroutine(Depois(12f, p, () => VotacaoAoEntrar(p)));
            SpawnAoConectar(p, novo);
            if (Banco.PrimeiroKit(id))
                StartCoroutine(DarKitDepois(p, "Bem-vindo! Voce recebeu o kit inicial."));
        }

        void AoDesconectar(UnturnedPlayer p)
        {
            try { LogSaiu(p); } catch { }
            GuardarBolsoAoSair(p);
            RelogioSaiu(p);
            PararDeOuvirDano(p.Player);
            telasMorte.Remove(p.CSteamID.m_SteamID); vidas.Remove(p.CSteamID.m_SteamID); avisos.Remove(p.CSteamID.m_SteamID);
            missoesAbertas.Remove(p.CSteamID.m_SteamID);
            zonaAtual.Remove(p.CSteamID.m_SteamID);
            saiuSafeEm.Remove(p.CSteamID.m_SteamID);
            guard.Remove(p.CSteamID.m_SteamID);
            espioes.Remove(p.CSteamID.m_SteamID);
            AoSair(p);
            escolherSafeAte.Remove(p.CSteamID.m_SteamID); spawnAberto.Remove(p.CSteamID.m_SteamID); itensPendentes.Remove(p.CSteamID.m_SteamID);
        }

        readonly Dictionary<ulong, float> renasceuEm = new Dictionary<ulong, float>();
        readonly Dictionary<ulong, float> entrouEm = new Dictionary<ulong, float>();

        /// <summary>Segundos desde que o jogador entrou no servidor nesta sessão. -1 = não sabe.</summary>
        public float SegundosDesdeEntrar(UnturnedPlayer p)
            => entrouEm.TryGetValue(p.CSteamID.m_SteamID, out var t) ? Time.realtimeSinceStartup - t : -1f;

        /// <summary>Dentro de qualquer safe: a nossa (/addsafe) ou a safe zone do próprio mapa.</summary>
        public bool EmQualquerSafe(UnturnedPlayer p) => ZonaSeguraEm(p.Position) != null || (p.Player?.movement?.isSafe ?? false);

        /// <summary>Segundos desde que o jogador renasceu (depois de morrer). -1 = não morreu desde que entrou.</summary>
        public float SegundosDesdeRenascer(UnturnedPlayer p)
            => renasceuEm.TryGetValue(p.CSteamID.m_SteamID, out var t) ? Time.realtimeSinceStartup - t : -1f;

        void AoRenascer(UnturnedPlayer p, Vector3 pos, byte angulo)
        {
            renasceuEm[p.CSteamID.m_SteamID] = Time.realtimeSinceStartup;
            FecharTelaMorte(p);
            vidas[p.CSteamID.m_SteamID] = new VidaAtual();
            GuardLiberar(p.CSteamID.m_SteamID, 8f);
            StartCoroutine(Depois(1f, p, () => MostrarHud(p)));
            StartCoroutine(Depois(2f, p, () => MarcarSafeNoMapa(p)));
            SpawnAoRenascer(p, pos);
            if (Configuration.Instance.KitAoRenascer)
                StartCoroutine(DarKitDepois(p, "Voce renasceu com o kit inicial."));
        }

        IEnumerator DarKitDepois(UnturnedPlayer p, string msg)
        {
            yield return new WaitForSeconds(2f);
            if (p?.Player == null || p.Dead) yield break;
            DarKit(p);
            Msg(p, msg);
        }

        public void DarKit(UnturnedPlayer p)
        {
            foreach (var k in Configuration.Instance.KitInicial)
                Itens.Dar(p, k.Id, k.Quantidade);
            if (Configuration.Instance.DinheiroKitInicial > 0)
                Dinheiro.Dar(p, Configuration.Instance.DinheiroKitInicial);
        }
    }
}
