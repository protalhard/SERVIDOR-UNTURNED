// Painel admin do DAY Z BRASIL: dashboard, mensagens (jogo e Discord), enquetes, wipe,
// jogadores, banidos, suspeitos, reports, logs e staff.
// Tudo que vem do jogo ou do Discord (nomes, motivos) entra como texto (textContent), nunca como HTML.
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  let eu = null, aba = "dashboard", log = "admin";
  let painel = null, jogadores = [];
  const dados = { banidos: [], suspeitos: [], reports: [] };
  let staff = { staff: [], permissoes: [] };
  const nomesPerm = { Kick: "Kick", Ban: "Banir/desbanir", Tp: "Ir até", Trazer: "Trazer", Curar: "Curar", Matar: "Matar",
    Congelar: "Congelar", Spy: "Foto da tela", Itens: "Spawnar itens", Visao: "Visão/espião", Deus: "Imortal", Mundo: "Anúncios e mensagens",
    Airdrop: "Airdrop", Reiniciar: "Reiniciar servidor", Precos: "Preços das lojas", Kits: "Qualquer kit sem espera", Skills: "Skills" };
  const titulos = { dashboard: ["Dashboard", "Tudo do servidor, do Discord e do site num lugar só."],
    mensagens: ["Mensagens", "Mande avisos e enquetes pro chat do jogo e pro canal do Discord que quiser."],
    wipe: ["Wipe", "Pergunte pra galera, escolha o que apagar e marque a hora."],
    jogadores: ["Jogadores", "Todo mundo que já entrou no servidor."], banidos: ["Banidos", "Bans com motivo, prova e foto."],
    suspeitos: ["Suspeitos", "O que o DZ GUARD (anti-cheat) achou estranho."], reports: ["Reports", "Denúncias feitas com /report no jogo."],
    banir: ["Banir por Steam ID", "Funciona com o jogador online ou offline."], logs: ["Logs", "Ações da staff, anti-cheat e raids."],
    staff: ["Staff", "Quem é da staff e o que cada um pode fazer."],
    faccoes: ["Facções", "Todas as facções: membros, cofre e quando alguém entrou pela última vez."],
    inventario: ["Inventário", "Veja o inventário de quem está online, retire itens, dê itens, veículos e dinheiro."],
    economia: ["Economia", "Todo o dinheiro do jogo e os ajustes de preço. Atualiza a cada 2 minutos."],
    estatisticas: ["Estatísticas", "Quantos jogam, em que horário, quanto tempo e quantos novatos voltam."],
    vendas: ["Vendas VIP (Pix)", "Token do Mercado Pago e os VIPs vendidos pelo site."],
    lootEventos: ["Loot dos eventos", "Escolha o que vem em cada caixa dos eventos. Vale no próximo evento, sem reiniciar."],
    servidor: ["Configurações do jogo", "Loot, zumbis, animais, carros e regras. Vale quando o servidor reinicia."] };

  const ICONES = {
    mochila: '<path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M5 9a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11H5zM9 13h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    dinheiro: '<path d="M2 6h20v12H2zm2 2v8h16V8zm8 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM5 9h2v2H5zm12 4h2v2h-2z"/>',
    painel: '<path d="M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z"/>',
    msg: '<path d="M4 4h16v12H7l-3 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    wipe: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    gente: '<circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 4.5a3 3 0 0 1 0 6M18 14.5c2 .6 3 2.6 3 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    ban: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 6l12 12" stroke="currentColor" stroke-width="2"/>',
    olho: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
    flag: '<path d="M5 21V4m0 0h12l-2 4 2 4H5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    martelo: '<path d="M14 4l6 6-3 3-6-6zM11.5 9.5L4 17l3 3 7.5-7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    log: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    engrenagem: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    caixa: '<path d="M3 8l9-4 9 4v9l-9 4-9-4zM3 8l9 4 9-4M12 12v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    escudo: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  };
  function icone(nome) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("fill", "currentColor"); s.setAttribute("aria-hidden", "true");
    s.innerHTML = ICONES[nome] || ""; // ícones fixos daqui do código
    return s;
  }

  function el(tag, props, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === "class") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? "" : v);
    }
    for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) e.append(f instanceof Node ? f : String(f));
    return e;
  }
  const data = (u) => u > 0 ? new Date(u * 1000).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "-";
  const dataLonga = (u) => new Date(u * 1000).toLocaleString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  function tempo(s) {
    if (s < 0) return "permanente";
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}min` : `${m}min`;
  }
  const tamanho = (b) => b > 1e9 ? (b / 1e9).toFixed(1) + " GB" : b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1e3)) + " KB";
  const steamLink = (id) => el("a", { href: "https://steamcommunity.com/profiles/" + id, target: "_blank", rel: "noopener" }, id);
  const fotoUrl = (f) => f && f.startsWith("spy/") ? "/api/admin/foto/" + f.slice(4) : "";
  function foto(f) {
    const u = fotoUrl(f);
    if (!u) return null;
    const i = el("img", { class: "adm-foto", src: u, alt: "foto da tela", loading: "lazy" });
    i.addEventListener("error", () => i.replaceWith(el("span", { class: "adm-tag" }, "foto não chegou")));
    i.addEventListener("click", () => { $("#zoom img").src = u; $("#zoom").hidden = false; });
    return i;
  }
  function lista(titulo, itens) {
    if (!itens || !itens.length) return null;
    return el("details", {}, el("summary", {}, titulo + ` (${itens.length})`), el("ol", {}, itens.map((x) => el("li", {}, x))));
  }
  let avisoTimer = 0;
  function aviso(t, erro) {
    const a = $("#aviso");
    a.textContent = t; a.className = "adm-aviso" + (erro ? " erro" : ""); a.hidden = false;
    clearTimeout(avisoTimer); avisoTimer = setTimeout(() => { a.hidden = true; }, erro ? 12000 : 7000);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const vazio = (t) => el("p", { class: "adm-vazio" }, t);

  async function api(caminho) {
    const r = await fetch(caminho, { credentials: "same-origin" });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }
  async function post(caminho, corpo) {
    const r = await fetch(caminho, { method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-DZ": "1" }, body: JSON.stringify(corpo) });
    const t = await r.text();
    if (!r.ok) throw new Error(t.trim() || "erro " + r.status);
    try { return JSON.parse(t); } catch { return {}; }
  }
  async function acao(acao, steam, horas, motivo) {
    if ((acao === "perm" || acao === "staff_remover" || acao === "faccao_dissolver") ? !eu.dono : !eu.ban) { aviso("Você não tem a permissão Ban.", true); return false; }
    try { await post("/api/admin/acao", { acao, steam, horas: Number(horas) || 0, motivo: motivo || "" }); }
    catch (e) { aviso("Erro: " + e.message, true); return false; }
    aviso(acao === "perm" ? "Enviado. Muda em alguns segundos (o servidor precisa estar ligado)." : "Enviado pro servidor. Atualiza em alguns segundos (o servidor precisa estar ligado).");
    setTimeout(carregarListas, 3000); setTimeout(carregarListas, 8000);
    return true;
  }
  function banirPrompt(steam, nome) {
    const motivo = prompt(`Motivo do ban de ${nome}:`, "Hack (DZ GUARD)");
    if (!motivo) return;
    const horas = prompt("Quantas horas? (0 = permanente)", "0");
    if (horas === null) return;
    acao("banir", steam, horas, motivo);
  }


  // ---------------- DESEMPENHO AO VIVO ----------------
  const NS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs, ...filhos) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
    filhos.forEach((f) => e.append(f));
    return e;
  }
  const R = 50, CIRC = 2 * Math.PI * R, ARCO = CIRC * 0.75;
  let idGrad = 0;
  function medidorArco(rotuloBaixo) {
    const id = "g" + (++idGrad);
    const grad = svg("linearGradient", { id, x1: "0", y1: "1", x2: "1", y2: "0" },
      svg("stop", { offset: "0", "stop-color": "#FF5A00" }), svg("stop", { offset: "1", "stop-color": "#FFB020" }));
    const comum = { cx: "60", cy: "60", r: String(R), fill: "none", "stroke-width": "10", "stroke-linecap": "round", transform: "rotate(135 60 60)" };
    const trilho = svg("circle", { ...comum, class: "trilho", "stroke-dasharray": `${ARCO} ${CIRC}` });
    const valor = svg("circle", { ...comum, class: "valor", stroke: `url(#${id})`, "stroke-dasharray": `0 ${CIRC}` });
    const num = el("strong", {}, "–");
    const caixa = el("div", { class: "adm-gauge" }, svg("svg", { viewBox: "0 0 120 120" }, svg("defs", {}, grad), trilho, valor),
      el("div", { class: "adm-gauge-num" }, num, el("span", {}, rotuloBaixo)));
    return { caixa, definir(pct, texto) { valor.setAttribute("stroke-dasharray", `${ARCO * Math.max(0, Math.min(100, pct)) / 100} ${CIRC}`); num.textContent = texto; } };
  }
  function termometro() {
    const seta = el("i"); const t = el("div", { class: "adm-termo" }, seta);
    return { caixa: t, definir(p) { seta.style.bottom = Math.max(0, Math.min(100, p)) + "%"; } };
  }
  function faisca(cores) {
    const s = svg("svg", { class: "adm-faisca", viewBox: "0 0 300 42", preserveAspectRatio: "none" });
    const linhas = cores.map((c) => {
      const area = svg("path", { class: "area", fill: c }), linha = svg("path", { fill: "none", stroke: c, "stroke-width": "2", "vector-effect": "non-scaling-stroke" });
      s.append(area, linha); return { area, linha };
    });
    return { caixa: s, definir(series, max) {
      series.forEach((v, k) => {
        if (!v || v.length < 2) { linhas[k].linha.setAttribute("d", ""); linhas[k].area.setAttribute("d", ""); return; }
        const m = max || Math.max(1, ...series.flat());
        const pts = v.map((y, i) => `${(i / (v.length - 1) * 300).toFixed(1)},${(40 - y / m * 36).toFixed(1)}`);
        linhas[k].linha.setAttribute("d", "M" + pts.join(" L"));
        linhas[k].area.setAttribute("d", "M0,42 L" + pts.join(" L") + " L300,42 Z");
      });
    } };
  }
  function nivel(p) { return p >= 85 ? ["carga alta", "alta"] : p >= 60 ? ["carga média", "media"] : ["normal", ""]; }
  const gb = (b) => (b / 1073741824).toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  function velocidade(bps) {
    const bits = bps * 8;
    return bits >= 1e6 ? (bits / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " Mb/s" : (bits / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " kb/s";
  }
  function duracao(s) {
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return d ? `${d}d ${h}h` : h ? `${h}h ${m}min` : `${m}min`;
  }
  let med = null;
  function prepararDesempenho() {
    const card = (titulo, sub) => {
      const pct = el("strong", {}, "–"), etq = el("em", {}, ""), subt = el("small", {}, sub || "");
      const meio = el("div", { class: "adm-med-meio" });
      const c = el("article", { class: "adm-med" }, el("div", { class: "adm-med-topo" }, el("div", {}, el("b", {}, titulo), subt), el("div", { class: "adm-med-pct" }, pct, etq)), meio);
      return { c, pct, etq, subt, meio };
    };
    const cpu = card("CPU", ""), ram = card("Memória RAM", ""), disco = card("Disco", ""), rede = card("Rede", "tráfego da máquina");
    const gCpu = medidorArco("% uso"), tCpu = termometro(), fCpu = faisca(["#FF5A00"]);
    cpu.meio.append(gCpu.caixa, tCpu.caixa); cpu.c.append(fCpu.caixa);
    const quad = Array.from({ length: 24 }, () => el("span"));
    const ramNum = el("strong", {}, "–"), ramTot = el("span", {}, ""), ramPct = el("span", {}, "");
    ram.meio.append(el("div", { class: "adm-ram-caixa" }, el("div", { class: "adm-ram" }, quad), el("div", { class: "adm-ram-num" }, ramNum, ramTot), ramPct));
    const fRam = faisca(["#FFB020"]); ram.c.append(fRam.caixa);
    const gDisco = medidorArco("% usado"), tDisco = termometro();
    disco.meio.append(gDisco.caixa, tDisco.caixa);
    const desce = el("strong", { class: "desce" }, "–"), sobe = el("strong", { class: "sobe" }, "–");
    rede.meio.append(el("div", { class: "adm-rede" }, el("div", {}, el("small", {}, "↓ BAIXANDO"), desce), el("div", {}, el("small", {}, "↑ ENVIANDO"), sobe)));
    const fRede = faisca(["#FFB020", "#FF5A00"]); rede.c.append(fRede.caixa);
    $("#desemp").replaceChildren(cpu.c, ram.c, disco.c, rede.c);
    med = { cpu, ram, disco, rede, gCpu, tCpu, fCpu, quad, ramNum, ramTot, ramPct, fRam, gDisco, tDisco, desce, sobe, fRede };
  }
  function cabecalho(c, p) {
    const [t, cls] = nivel(p);
    c.pct.textContent = Math.round(p) + "%"; c.etq.textContent = t; c.etq.className = cls; c.c.classList.toggle("quente", p >= 85);
  }
  function atualizarDesempenho(l) {
    if (!med || !l || !l.quando) return;
    const m = med;
    m.cpu.subt.textContent = `${l.modeloCpu || "processador"} · ${l.nucleos} núcleo(s)`;
    cabecalho(m.cpu, l.cpu); m.gCpu.definir(l.cpu, String(Math.round(l.cpu))); m.tCpu.definir(l.cpu); m.fCpu.definir([l.histCpu], 100);
    const pr = l.ramTotal ? 100 * l.ramUsada / l.ramTotal : 0;
    cabecalho(m.ram, pr); m.ram.subt.textContent = gb(l.ramTotal) + " GB instalados";
    const acesos = Math.round(pr / 100 * m.quad.length);
    m.quad.forEach((q, i) => { q.style.background = i < acesos ? `hsl(${Math.max(0, 28 - i * 1.1)}, 100%, ${55 - i * 0.4}%)` : ""; });
    m.ramNum.textContent = gb(l.ramUsada); m.ramTot.textContent = "/ " + gb(l.ramTotal) + " GB"; m.ramPct.textContent = Math.round(pr) + "% em uso";
    m.fRam.definir([l.histRam], 100);
    const pd = l.discoTotal ? 100 * l.discoUsado / l.discoTotal : 0;
    cabecalho(m.disco, pd); m.disco.subt.textContent = `${gb(l.discoUsado)} de ${gb(l.discoTotal)} GB`;
    m.gDisco.definir(pd, String(Math.round(pd))); m.tDisco.definir(pd);
    m.desce.textContent = velocidade(l.redeDesce); m.sobe.textContent = velocidade(l.redeSobe);
    m.rede.pct.textContent = ""; m.rede.etq.textContent = "";
    m.fRede.definir([l.histDesce, l.histSobe]);
    const jogo = l.jogoRodando
      ? [["Unturned", "rodando"], ["CPU do jogo", Math.round(l.jogoCpu) + "% de 1 núcleo"], ["RAM do jogo", gb(l.jogoRam) + " GB"], ["Jogo ligado há", duracao(l.jogoLigado)]]
      : [["Unturned", "parado"]];
    jogo.push(["Máquina ligada há", duracao(l.ligada)], ["Carga", (l.carga || []).join(" · ")]);
    $("#desemp-jogo").replaceChildren(...jogo.map(([k, v]) => el("span", {}, k + ": ", el("b", {}, v))));
  }
  let falhasMaquina = 0;
  async function carregarMaquina() {
    try { atualizarDesempenho(await api("/api/admin/maquina")); falhasMaquina = 0; $("#aovivo").className = "adm-aovivo"; }
    catch { if (++falhasMaquina > 2) $("#aovivo").className = "adm-aovivo parado"; }
  }

  // ---------------- DASHBOARD ----------------
  function tile(rotulo, valor, sub, cor, irPara) {
    return el("div", { class: "adm-tile" + (cor ? " " + cor : "") + (irPara ? " clica" : ""), onclick: irPara ? () => abrir(irPara) : null },
      el("small", {}, rotulo), el("strong", {}, valor), sub ? el("em", {}, sub) : null);
  }
  function desenharDashboard() {
    const p = painel; if (!p) return;
    const st = p.status || {}, d = p.discord || {}, c = p.contagem || {};
    const on = (st.jogadores || []).length;
    $("#tiles").replaceChildren(
      tile("Servidor", st.online ? "Online" : "Offline", st.online ? `${on}/${st.max} jogando · ${st.mapa || ""}` : "reiniciando ou desligado", st.online ? "verde" : "vermelho"),
      tile("Raid agora", p.raid.aberto ? "Liberado" : "Bloqueado", p.raid.texto, p.raid.aberto ? "laranja" : ""),
      tile("Discord", p.botOnline ? String(d.membros || 0) : "—", p.botOnline ? `membros · ${d.online || 0} online` : "bot desligado", p.botOnline ? "" : "vermelho"),
      tile("Tickets abertos", String((d.tickets || []).length), "no Discord", (d.tickets || []).length ? "laranja" : ""),
      tile("Jogadores", String(c.jogadores || 0), "já entraram", "", "jogadores"),
      tile("Banidos", String(c.banidos || 0), "", "", "banidos"),
      tile("Suspeitos", String(c.suspeitos || 0), "DZ GUARD", c.suspeitos ? "vermelho" : "", "suspeitos"),
      tile("Reports", String(c.reports || 0), "/report", "", "reports"));

    desenharAgendado($("#b-agendado"), true);

    const O = $("#b-online");
    O.replaceChildren(on ? el("div", { class: "adm-itens-lista" }, st.jogadores.map((j) =>
      el("div", { class: "adm-li" }, el("span", { class: "adm-ponto on" }), el("span", { class: "cresce" }, j.nome),
        el("span", { class: "adm-tag" }, j.patente || ""), el("span", { class: "mono" }, "Lv." + j.nivel)))) : vazio(st.online ? "Ninguém online agora." : "Servidor offline."));

    const D = $("#b-discord");
    const ds = [];
    if (!p.botOnline) ds.push(el("p", { class: "adm-erro" }, "O bot do Discord não respondeu nos últimos minutos."));
    else {
      ds.push(el("div", { class: "adm-acoes-linha" }, el("span", { class: "adm-tag verde" }, "bot online"),
        d.convite ? el("a", { href: d.convite, target: "_blank", rel: "noopener", class: "mono pequeno" }, d.convite) : null));
      ds.push(el("h3", { class: "pequeno fraco mono" }, "TICKETS ABERTOS"));
      ds.push((d.tickets || []).length ? el("div", { class: "adm-itens-lista" }, d.tickets.map((t) =>
        el("a", { class: "adm-li", href: t.link, target: "_blank", rel: "noopener" }, "🎫", el("span", { class: "cresce" }, t.nome), el("span", { class: "mono" }, "abrir ↗")))) : vazio("Nenhum ticket aberto."));
      ds.push(el("h3", { class: "pequeno fraco mono" }, "SALAS DE VOZ PARTICULARES"));
      ds.push((d.salas || []).length ? el("div", { class: "adm-itens-lista" }, d.salas.map((s) =>
        el("div", { class: "adm-li" }, "🎯", el("span", { class: "cresce" }, s.nome), el("span", { class: "mono" }, s.pessoas + " pessoa(s)")))) : vazio("Nenhuma sala aberta."));
    }
    D.replaceChildren(...ds);

    const E = $("#b-enquetes");
    const enqs = [cardVotacaoJogo(p.votacaoJogo), ...(d.enquetes || []).slice(0, 3).map(cardEnquete)].filter(Boolean);
    E.replaceChildren(...(enqs.length ? enqs : [vazio("Nenhuma enquete ainda. Crie em Mensagens ou Wipe.")]));

    const B = $("#b-backups");
    B.replaceChildren((p.backups || []).length ? el("div", { class: "adm-itens-lista" }, p.backups.map((b) =>
      el("div", { class: "adm-li" }, "💾", el("span", { class: "cresce mono" }, b.nome), el("span", { class: "mono" }, tamanho(b.tamanho)), el("span", { class: "mono" }, data(b.quando))))) : vazio("Nenhum backup ainda. O automático roda todo dia às 5h."));

    const H = $("#b-historico");
    H.replaceChildren(historico(p.historico));
  }
  function historico(h) {
    if (!h || !h.length) return vazio("Nenhum wipe ou reinício pelo painel ainda.");
    return el("div", { class: "adm-itens-lista" }, h.map((x) => el("div", { class: "adm-li" },
      x.tipo === "wipe" ? "🔄" : "♻️",
      el("span", { class: "cresce" }, (x.tipo === "wipe" ? "Wipe" : "Reinício") + (x.itens ? ": " + x.itens.map((k) => NOMES_WIPE[k] || k).join(", ") : "")),
      el("span", { class: "adm-tag " + (x.ok ? "verde" : "vermelho") }, x.ok ? "ok" : "erro"),
      el("span", { class: "mono" }, data(x.inicio)))));
  }
  function cardVotacaoJogo(v) {
    if (!v) return null;
    return cardEnquete({ pergunta: v.pergunta, respostas: v.respostas, total: v.total, encerrada: v.encerrada, termina: v.termina, jogo: true });
  }
  function cardEnquete(e) {
    const max = Math.max(1, ...e.respostas.map((r) => r.votos));
    return el("div", { class: "adm-enquete" },
      el("h3", {}, e.pergunta, el("span", { class: "adm-tag " + (e.encerrada ? "cinza" : "verde") }, e.encerrada ? "encerrada" : "aberta")),
      e.respostas.map((r) => el("div", { class: "adm-barra-voto" },
        el("i", { style: `width:${Math.round(r.votos / max * 100)}%` }), el("span", {}, r.texto), el("b", {}, String(r.votos)))),
      e.jogo
        ? el("div", { class: "adm-acoes-linha pequeno fraco" }, el("span", { class: "adm-tag" }, "🎮 no jogo"), `${e.total} voto(s) com /votar · `,
          e.encerrada ? "terminou " + data(e.termina) : "termina " + data(e.termina))
        : el("div", { class: "adm-acoes-linha pequeno fraco" }, el("span", { class: "adm-tag" }, "💬 Discord"), `${e.total} voto(s) · #${e.canalNome} · `,
          e.encerrada ? "terminou " + data(e.termina) : "termina " + data(e.termina), " · ",
          el("a", { href: e.link, target: "_blank", rel: "noopener" }, "ver no Discord ↗")));
  }

  let contador = 0;
  function linhaPausa(resumo) {
    if (!eu.pausa || !resumo) return null;
    const pz = (painel && painel.pausa) || {};
    return pz.ativa
      ? el("div", { class: "adm-acoes-linha" },
          el("span", { class: "adm-tag" }, "⏸️ EM MANUTENÇÃO" + (pz.desde ? " desde " + data(pz.desde) : "")),
          el("button", { class: "botao pequeno", onclick: () => pausar(false) }, "▶️ Voltar servidor"))
      : el("div", { class: "adm-acoes-linha" },
          el("button", { class: "botao fantasma pequeno", onclick: () => pausar(true) }, "⏸️ Pausar servidor (só a staff fica)"));
  }
  async function pausar(ligar) {
    if (!confirm(ligar ? "Pausar o servidor? Quem não é da staff é desconectado em 10 segundos e não consegue entrar até você clicar em Voltar." : "Liberar o servidor para todo mundo de novo?")) return;
    try { await post("/api/admin/pausa", { ligar }); aviso(ligar ? "Pausa enviada. O jogo avisa e desconecta em 10 s." : "Servidor liberado."); setTimeout(carregarPainel, 2500); }
    catch (e) { aviso("Erro: " + e.message, true); }
  }
  function desenharAgendado(alvo, resumo) {
    const ac = painel && painel.acao;
    alvo.className = "adm-bloco" + (ac ? " destaque" : "");
    if (!ac) {
      const filhos = [el("h2", {}, "Próximo wipe ou reinício"), vazio("Nada agendado.")];
      if (eu.dono && resumo) filhos.push(el("div", { class: "adm-acoes-linha" },
        el("button", { class: "botao fantasma pequeno", onclick: () => reiniciar(1) }, "♻️ Reiniciar em 1 min"),
        el("button", { class: "botao fantasma pequeno", onclick: () => reiniciar(5) }, "Em 5 min"),
        el("button", { class: "botao fantasma pequeno", onclick: () => abrir("wipe") }, "🔄 Marcar wipe")));
      if (eu.mundo && resumo) filhos.push(el("div", { class: "adm-acoes-linha" },
        el("button", { class: "botao fantasma pequeno", onclick: () => limparItens(30) }, "🧹 Limpar itens do chão (30 s)"),
        el("button", { class: "botao fantasma pequeno", onclick: () => limparItens(0) }, "Agora"),
        el("button", { class: "botao fantasma pequeno", onclick: comecarEvento }, "⛈️ Começar evento de clima")));
      const lp = linhaPausa(resumo); if (lp) filhos.push(lp);
      alvo.replaceChildren(...filhos);
      return;
    }
    const cont = el("div", { class: "adm-contagem" });
    const nome = ac.tipo === "wipe" ? "WIPE MARCADO" : "REINÍCIO MARCADO";
    alvo.replaceChildren(el("h2", {}, nome), el("p", {}, dataLonga(ac.quando)), cont,
      ac.itens ? el("p", { class: "pequeno" }, "Vai apagar: " + Object.keys(ac.itens).map((k) => NOMES_WIPE[k] || k).join(", ")) : null,
      el("p", { class: "pequeno fraco" }, "Marcado por " + (ac.porNome || ac.por) + " em " + data(ac.criado)),
      eu.dono ? el("div", { class: "adm-acoes-linha" }, el("button", { class: "botao fantasma pequeno", onclick: cancelar }, "Cancelar")) : null,
      linhaPausa(resumo));
    const tic = () => {
      const s = ac.quando - Math.floor(Date.now() / 1000);
      cont.textContent = s > 0 ? `${Math.floor(s / 86400) ? Math.floor(s / 86400) + "d " : ""}${String(Math.floor(s % 86400 / 3600)).padStart(2, "0")}:${String(Math.floor(s % 3600 / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : "executando…";
    };
    tic(); clearInterval(contador); contador = setInterval(() => { if (!cont.isConnected) return; tic(); }, 1000);
  }
  async function reiniciar(min) {
    if (!confirm(`Reiniciar o servidor em ${min} minuto(s)? Os jogadores recebem aviso no chat.`)) return;
    try { await post("/api/admin/servidor", { acao: "reiniciar", quando: Math.floor(Date.now() / 1000) + min * 60 }); aviso("Reinício marcado."); carregarPainel(); }
    catch (e) { aviso("Erro: " + e.message, true); }
  }
  async function limparItens(seg) {
    if (!confirm(seg ? `Limpar todos os itens do chão daqui ${seg} segundos? Os jogadores recebem aviso no chat.` : "Limpar todos os itens do chão agora?")) return;
    try { await post("/api/admin/limparitens", { segundos: seg }); aviso(seg ? "Limpeza marcada. O jogo avisa no chat." : "Itens do chão limpos."); }
    catch (e) { aviso("Erro: " + e.message, true); }
  }
  async function cancelar() {
    if (!confirm("Cancelar o que está agendado?")) return;
    try { await post("/api/admin/servidor", { acao: "cancelar" }); aviso("Cancelado. O jogo recebeu o aviso."); carregarPainel(); }
    catch (e) { aviso("Erro: " + e.message, true); }
  }

  // ---------------- canais do Discord ----------------
  function preencherCanais(sel, padrao) {
    const d = (painel && painel.discord) || {};
    const atual = sel.value || padrao || "";
    const grupos = new Map();
    for (const c of d.canais || []) {
      if (c.tipo === "voz") continue;
      if (!grupos.has(c.categoria)) grupos.set(c.categoria, []);
      grupos.get(c.categoria).push(c);
    }
    const opts = [el("option", { value: "" }, (d.canais || []).length ? "Escolha o canal…" : "Bot sem canais (desligado?)")];
    for (const [cat, cs] of grupos) opts.push(el("optgroup", { label: cat || "Sem categoria" }, cs.map((c) => el("option", { value: c.id }, "# " + c.nome))));
    sel.replaceChildren(...opts);
    if (atual) sel.value = atual;
  }
  const nomeCanal = (id) => (((painel && painel.discord) || {}).canais || []).find((c) => c.id === id)?.nome || "";

  // ---------------- MENSAGENS ----------------
  const CORES = ["#FF5A00", "#FFB020", "#5BE37D", "#3BA4FF", "#9B6BFF", "#FF4D4D", "#C9CDD3"];
  let tipoMsg = "mensagem", corMsg = CORES[0];
  function linhaOpcao(caixa, valor, aoMudar) {
    const i = el("input", { maxlength: "55", value: valor || "", placeholder: "Opção", oninput: aoMudar });
    const l = el("div", { class: "adm-opcao" }, i, el("button", { type: "button", title: "Tirar", onclick: () => { if (caixa.children.length > 2) { l.remove(); aoMudar && aoMudar(); } } }, "×"));
    caixa.append(l);
  }
  const opcoesDe = (caixa) => $$("input", caixa).map((i) => i.value.trim()).filter(Boolean);
  function prepararMensagens() {
    const f = $("#form-msg");
    const op = $("#msg-opcoes");
    ["Sim", "Não"].forEach((v) => linhaOpcao(op, v, previa));
    $("#mais-opcao").addEventListener("click", () => { if (op.children.length < 10) linhaOpcao(op, "", previa); });
    $("#msg-cores").replaceChildren(...CORES.map((c) => el("button", { type: "button", style: "background:" + c, class: c === corMsg ? "ativa" : "", "aria-label": "cor " + c,
      onclick: (ev) => { corMsg = c; $$("#msg-cores button").forEach((b) => b.classList.toggle("ativa", b === ev.currentTarget)); previa(); } })));
    $$("#msg-tipo button").forEach((b) => b.addEventListener("click", () => {
      tipoMsg = b.dataset.tipo; $$("#msg-tipo button").forEach((x) => x.classList.toggle("ativa", x === b)); formatoMsg();
    }));
    f.addEventListener("input", previa);
    f.addEventListener("change", () => { formatoMsg(); });
    f.addEventListener("submit", enviarMensagem);
    formatoMsg();
  }
  function formatoMsg() {
    const f = $("#form-msg");
    $$("[data-tipos]", f).forEach((x) => { x.hidden = !x.dataset.tipos.split(" ").includes(tipoMsg); });
    $$("[data-so=discord]", f).forEach((x) => { x.hidden = !f.discord.checked; });
    $("#lbl-titulo").textContent = tipoMsg === "enquete" ? "Pergunta" : "Título";
    $("#lbl-texto").textContent = tipoMsg === "enquete" ? "Texto junto (opcional)" : tipoMsg === "aviso" ? "Texto do aviso" : "Mensagem";
    previa();
  }
  function previa() {
    const f = $("#form-msg"); if (!f) return;
    const titulo = f.titulo.value.trim(), texto = f.texto.value.trim(), men = f.mencao.value;
    const onde = [];
    if (f.jogo.checked) onde.push("chat do jogo");
    if (f.discord.checked) onde.push(f.canal.value ? "#" + nomeCanal(f.canal.value) : "Discord (escolha o canal)");
    $("#prev-onde").textContent = onde.length ? "Vai para: " + onde.join(" e ") : "Escolha pelo menos um destino.";
    const corpo = el("div", { class: "corpo" }, el("div", { class: "quem" }, "DZ Brasil", el("small", {}, "APP")));
    if (men) corpo.append(el("div", {}, el("span", { class: "men" }, "@" + men)));
    if (tipoMsg === "mensagem") corpo.append(el("div", { class: "txt" }, texto || "Sua mensagem aparece aqui."));
    if (tipoMsg === "aviso") {
      const img = f.imagem.value.trim();
      corpo.append(el("div", { class: "embed", style: "border-left-color:" + corMsg }, el("b", {}, titulo || "Título do aviso"),
        el("div", { class: "txt" }, texto || "Texto do aviso."), img.startsWith("https://") ? el("img", { src: img, alt: "" }) : null));
    }
    if (tipoMsg === "enquete") {
      if (texto) corpo.append(el("div", { class: "txt" }, texto));
      corpo.append(el("div", { class: "poll" }, el("b", {}, titulo || "Pergunta da enquete"), opcoesDe($("#msg-opcoes")).map((o) => el("div", {}, o)),
        el("small", { class: "fraco" }, `${f.horas.selectedOptions[0]?.textContent || ""}${f.multi.checked ? " · várias respostas" : ""}`)));
    }
    $("#previa").replaceChildren(el("img", { class: "av", src: "/img/icon64.png", alt: "" }), corpo);
    $("#previa").hidden = !f.discord.checked;
    let jogo = "";
    if (f.jogo.checked && tipoMsg === "enquete") {
      $("#previa-jogo").replaceChildren(el("div", {}, el("b", {}, "[DZ] "), el("em", {}, "VOTACAO: "), titulo || "…"),
        ...opcoesDe($("#msg-opcoes")).map((o, i) => el("div", {}, el("b", {}, "[DZ] "), el("em", {}, `/votar ${i + 1}`), "  " + o)));
      return;
    }
    if (f.jogo.checked) jogo = titulo && texto ? `${titulo} - ${texto}` : (titulo || texto || "…");
    $("#previa-jogo").replaceChildren(...(jogo ? [el("b", {}, "[DZ] "), el("em", {}, "ANUNCIO: "), jogo.replace(/\n/g, " ").slice(0, 240)] : []));
  }
  async function enviarMensagem(ev) {
    ev.preventDefault();
    const f = ev.target, R = $("#msg-resultado");
    const corpo = { jogo: f.jogo.checked, discord: f.discord.checked, canal: f.canal.value, tipo: tipoMsg,
      titulo: f.titulo.value, texto: f.texto.value, cor: corMsg, imagem: f.imagem.value, mencao: f.mencao.value,
      opcoes: opcoesDe($("#msg-opcoes")), horas: Number(f.horas.value), multi: f.multi.checked };
    if (corpo.discord && !corpo.canal) { aviso("Escolha o canal do Discord.", true); return; }
    if (corpo.mencao === "everyone" && !confirm("Marcar @everyone avisa TODO mundo do Discord. Enviar?")) return;
    const bt = $("button[type=submit]", f); bt.disabled = true; bt.textContent = "Enviando…";
    try {
      const r = await post("/api/admin/mensagem", corpo);
      R.replaceChildren(...resultadoEnvio(r));
      const okD = !r.discord || r.discord.ok, okJ = !r.jogo || r.jogo.ok;
      if (okD && okJ) { aviso("Mensagem enviada."); f.titulo.value = ""; f.texto.value = ""; f.imagem.value = ""; previa(); setTimeout(carregarPainel, 4000); }
      else aviso("Parte do envio falhou. Veja embaixo do botão.", true);
    } catch (e) { aviso("Erro: " + e.message, true); }
    finally { bt.disabled = false; bt.textContent = "Enviar"; }
  }
  function resultadoEnvio(r) {
    const out = [];
    if (r.jogo) out.push(el("div", { class: "adm-li" }, "🎮", el("span", { class: "cresce" }, r.jogo.ok ? (r.jogo.votacao ? "Votação aberta no jogo (/votar). Aparece no chat em até 10 s." : r.jogo.online ? "Enviado pro chat do jogo." : "Na fila do jogo: aparece quando o servidor ligar.") : r.jogo.erro),
      el("span", { class: "adm-tag " + (r.jogo.ok ? "verde" : "vermelho") }, r.jogo.ok ? "ok" : "erro")));
    if (r.discord) out.push(el("div", { class: "adm-li" }, "💬", el("span", { class: "cresce" }, r.discord.ok ? (r.discord.pendente ? "Na fila do bot." : "Postado no Discord.") : r.discord.erro),
      r.discord.link ? el("a", { href: r.discord.link, target: "_blank", rel: "noopener", class: "mono" }, "ver ↗") : null,
      el("span", { class: "adm-tag " + (r.discord.ok ? "verde" : "vermelho") }, r.discord.ok ? "ok" : "erro")));
    return out;
  }

  // ---------------- WIPE ----------------
  const NOMES_WIPE = { safes: "Safes também", bases: "Bases dos jogadores", veiculos: "Veículos", inventario: "Inventário e roupas", skills: "Skills",
    personagem: "Personagem inteiro", banco: "Banco", ranking: "Ranking", cofres: "Cofres", kits: "Espera dos kits" };
  const ITENS_WIPE = [
    ["bases", "Bases dos jogadores", "Tudo que os jogadores construíram. As safes ficam: o que você e a staff construíram e o que foi feito com /montar."],
    ["veiculos", "Veículos", "Carros, helis e barcos que estão no mapa."],
    ["inventario", "Inventário e roupas", "O que cada jogador carrega e veste."],
    ["skills", "Skills", "Os níveis de habilidade de todo mundo."],
    ["personagem", "Personagem inteiro", "Vida, posição, inventário e skills. Todo mundo nasce do zero."],
    ["banco", "Dinheiro do banco", "O saldo guardado no banco."],
    ["ranking", "Ranking e estatísticas", "Abates, mortes, XP e tempo jogado (site e Discord)."],
    ["cofres", "Cofres (vaults)", "Os cofres virtuais dos jogadores e VIPs."],
    ["kits", "Espera dos kits", "Libera os kits de novo pra todo mundo."],
    ["safes", "⚠️ Apagar também as safes", "Apaga TUDO que foi construído no mapa, inclusive as suas safes. Só pra zerar o mapa inteiro."],
  ];
  const PRESETS = { bases: ["bases", "veiculos"], completo: ["bases", "veiculos", "personagem", "banco", "cofres", "kits"], limpar: [] };
  function prepararWipe() {
    const op = $("#w-opcoes");
    ["Sim, bora wipe!", "Esperar mais 1 semana", "Não, tá bom assim"].forEach((v) => linhaOpcao(op, v));
    $("#w-itens").replaceChildren(...ITENS_WIPE.map(([k, n, d]) => el("label", { class: "adm-item" },
      el("input", { type: "checkbox", name: "item", value: k, onchange: marcarPersonagem }), el("span", {}, el("b", {}, n), el("small", {}, d)))));
    $$("#w-preset button").forEach((b) => b.addEventListener("click", () => {
      const ks = PRESETS[b.dataset.preset]; $$("#w-itens input").forEach((i) => { i.checked = ks.includes(i.value); }); marcarPersonagem();
    }));
    $$("#w-rapido button").forEach((b) => b.addEventListener("click", () => {
      let t = new Date(Date.now() + (Number(b.dataset.min) || 0) * 60000 + 60000);
      if (b.dataset.amanha) { t = new Date(); t.setDate(t.getDate() + 1); t.setHours(18, 0, 0, 0); }
      $("#form-wipe").quando.value = paraInput(t);
    }));
    const amanha = new Date(); amanha.setDate(amanha.getDate() + 1); amanha.setHours(18, 0, 0, 0);
    $("#form-wipe").quando.value = paraInput(amanha);
    $("#form-enquete-wipe").addEventListener("submit", enviarEnqueteWipe);
    $("#form-wipe").addEventListener("submit", marcarWipe);
    $("#form-wipe").anunciar.addEventListener("change", (e) => { $("#w-canal-anuncio").closest("label").hidden = !e.target.checked; });
  }
  function marcarPersonagem() {
    const sf = $("#w-itens input[value=safes]"), bs = $("#w-itens input[value=bases]");
    if (sf.checked) bs.checked = true;
    bs.disabled = sf.checked;
    const p = $("#w-itens input[value=personagem]");
    ["inventario", "skills"].forEach((k) => { const i = $(`#w-itens input[value=${k}]`); if (p.checked) i.checked = true; i.disabled = p.checked; });
  }
  const paraInput = (t) => new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  function desenharWipe() {
    if (!painel) return;
    desenharAgendado($("#w-agendado"), false);
    const cb = painel.canaisBot || {};
    preencherCanais($("#w-canal-enquete"), cb.wipe || cb.anuncios);
    preencherCanais($("#w-canal-anuncio"), cb.wipe || cb.anuncios);
    const enq = ((painel.discord || {}).enquetes || []).filter((e) => e.rotulo === "wipe");
    const cards = [cardVotacaoJogo(painel.votacaoJogo), ...enq.slice(0, 2).map(cardEnquete)].filter(Boolean);
    $("#w-votos").replaceChildren(...(cards.length ? [el("h3", { class: "pequeno fraco mono" }, "VOTOS"), ...cards] : []));
    $("#w-historico").replaceChildren(historico((painel.historico || []).filter((x) => x.tipo === "wipe")));
    $("#w-botao").disabled = !eu.dono || !!painel.acao;
    $("#w-so-dono").hidden = eu.dono;
  }
  async function enviarEnqueteWipe(ev) {
    ev.preventDefault();
    const f = ev.target;
    if (!eu.mundo) { aviso("Você não tem permissão de anúncio.", true); return; }
    if (!f.canal.value) { aviso("Escolha o canal da enquete.", true); return; }
    try {
      const r = await post("/api/admin/mensagem", { jogo: f.jogo.checked, discord: true, canal: f.canal.value, tipo: "enquete",
        titulo: f.titulo.value, texto: "Votem aí pra gente decidir o wipe! 👇", opcoes: opcoesDe($("#w-opcoes")), horas: Number(f.horas.value), mencao: "everyone", rotulo: "wipe" });
      $("#w-res-enquete").replaceChildren(...resultadoEnvio(r));
      if (r.discord && r.discord.ok) { aviso("Enquete enviada. Os votos aparecem aqui em até 1 minuto."); setTimeout(carregarPainel, 5000); }
    } catch (e) { aviso("Erro: " + e.message, true); }
  }
  async function marcarWipe(ev) {
    ev.preventDefault();
    const f = ev.target;
    const itens = {}; $$("#w-itens input:checked").forEach((i) => { itens[i.value] = true; });
    if (!Object.keys(itens).length) { aviso("Marque o que vai ser apagado.", true); return; }
    const quando = Math.floor(new Date(f.quando.value).getTime() / 1000);
    if (!quando) { aviso("Escolha a data e a hora.", true); return; }
    if (f.confirmar.value.trim().toUpperCase() !== "WIPE") { aviso("Digite WIPE no campo de confirmação.", true); return; }
    const lista = Object.keys(itens).map((k) => "• " + NOMES_WIPE[k]).join("\n");
    if (!confirm(`Marcar WIPE para ${dataLonga(quando)}?\n\nVai apagar:\n${lista}\n\nFaz backup antes.`)) return;
    try {
      const r = await post("/api/admin/servidor", { acao: "wipe", quando, itens, motivo: f.motivo.value, confirmar: f.confirmar.value,
        anunciar: f.anunciar.checked, canal: f.canal.value });
      aviso("Wipe marcado para " + dataLonga(r.quando) + "." + (r.discord && !r.discord.ok ? " (Discord: " + r.discord.erro + ")" : ""));
      f.confirmar.value = "";
      carregarPainel();
    } catch (e) { aviso("Erro: " + e.message, true); }
  }

  // ---------------- JOGADORES ----------------
  function desenharJogadores() {
    const L = $("#lista");
    const q = $("#busca").value.trim().toLowerCase();
    const l = jogadores.filter((j) => !q || j.nome.toLowerCase().includes(q) || j.id === q);
    if (!l.length) { L.replaceChildren(vazio("Ninguém encontrado.")); return; }
    const th = (t, num) => el("th", { class: num ? "num" : "" }, t);
    L.replaceChildren(el("div", { class: "adm-tabela-envolve" }, el("table", { class: "adm-tabela" },
      el("thead", {}, el("tr", {}, th("Jogador"), th("Patente"), th("Nível", 1), th("Abates", 1), th("Mortes", 1), th("K/D", 1), th("Zumbis", 1), th("Tempo", 1), th("Steam"), th(""))),
      el("tbody", {}, l.slice(0, 300).map((j) => el("tr", {},
        el("td", {}, el("span", { class: "adm-ponto" + (j.online ? " on" : ""), title: j.online ? "online" : "offline" }), j.nome),
        el("td", {}, el("span", { class: "adm-tag" }, j.patente)), el("td", { class: "num" }, j.nivel), el("td", { class: "num" }, j.abates),
        el("td", { class: "num" }, j.mortes), el("td", { class: "num" }, j.kd.toFixed(2)), el("td", { class: "num" }, j.zumbis),
        el("td", { class: "num" }, tempo(j.segundos)), el("td", {}, steamLink(j.id)),
        el("td", {}, eu.ban ? el("button", { class: "botao perigo pequeno", onclick: () => banirPrompt(j.id, j.nome) }, "Banir") : null)))))));
  }

  // ---------------- banidos, suspeitos, reports, staff ----------------
  function filtro(x) {
    const q = $("#busca").value.trim().toLowerCase();
    return !q || (x.Nome || "").toLowerCase().includes(q) || (x.Steam || "") === q;
  }
  function cardBanido(b) {
    const ev = (b.Evidencia || "").split(/ \|\| | \| /).filter(Boolean);
    return el("article", { class: "adm-card" },
      el("h3", {}, b.Nome || b.Steam, steamLink(b.Steam), el("span", { class: "adm-tag vermelho" }, b.Duracao < 0 ? "PERMANENTE" : "falta " + tempo(b.Resta))),
      el("div", { class: "adm-info" },
        el("div", {}, el("b", {}, "Motivo: "), b.Motivo || "-"),
        el("div", {}, el("b", {}, "Quem baniu: "), b.JuizNome || "-", "  ·  ", data(b.Banido)),
        el("div", {}, el("b", {}, "Duração: "), b.Duracao < 0 ? "permanente" : tempo(b.Duracao)),
        foto(b.Foto)),
      el("div", { class: "adm-acoes" },
        el("button", { class: "botao ok pequeno", disabled: !eu.ban || null, onclick: () => { if (confirm(`Desbanir ${b.Nome}?`)) acao("desbanir", b.Steam); } }, "DESBANIR")),
      lista("Log / prova", ev) || el("details", {}, el("summary", {}, "Sem log registrado (ban antigo ou pelo console)")));
  }
  function cardSuspeito(s) {
    return el("article", { class: "adm-card" + (s.Pontos >= 60 ? " alerta" : "") },
      el("h3", {}, s.Nome || s.Steam, steamLink(s.Steam), el("span", { class: "adm-tag" + (s.Pontos >= 60 ? " vermelho" : "") }, s.Pontos + " pontos")),
      el("div", { class: "adm-info" },
        el("div", {}, el("b", {}, "Último alerta: "), data(s.Ultimo)),
        el("div", {}, el("b", {}, "Mais recente: "), (s.Motivos || []).slice(-1)[0] || "-")),
      el("div", { class: "adm-acoes" },
        el("button", { class: "botao perigo pequeno", disabled: !eu.ban || null, onclick: () => banirPrompt(s.Steam, s.Nome) }, "BANIR"),
        el("button", { class: "botao fantasma pequeno", disabled: !eu.ban || null, onclick: () => { if (confirm(`Apagar a suspeita de ${s.Nome}?`)) acao("ignorar", s.Steam); } }, "IGNORAR")),
      lista("O que o DZ GUARD viu", (s.Motivos || []).slice().reverse()));
  }
  async function fecharReport(r) {
    if (!eu.ban) { aviso("Você não tem a permissão Ban.", true); return; }
    if (!confirm(`Fechar o report de ${r.QuemNome || r.QuemSteam} contra ${r.Nome || r.Steam}? Ele some da lista.`)) return;
    try { await post("/api/admin/report_fechar", { quando: r.Quando, steam: r.Steam, quemSteam: r.QuemSteam }); }
    catch (e) { aviso("Erro: " + e.message, true); return; }
    aviso("Report fechado.");
    carregarListas();
  }
  function cardReport(r) {
    return el("article", { class: "adm-card" },
      el("h3", {}, r.Nome || r.Steam, steamLink(r.Steam), el("span", { class: "adm-tag" }, data(r.Quando))),
      el("div", { class: "adm-info" },
        el("div", {}, el("b", {}, "Reportado por: "), r.QuemNome || r.QuemSteam),
        el("div", {}, el("b", {}, "Motivo: "), r.Motivo || "-"),
        foto(r.Foto)),
      el("div", { class: "adm-acoes" },
        el("button", { class: "botao perigo pequeno", disabled: !eu.ban || null, onclick: () => banirPrompt(r.Steam, r.Nome) }, "BANIR"),
        el("button", { class: "botao fantasma pequeno", disabled: !eu.ban || null, onclick: () => fecharReport(r) }, "FECHAR")),
      lista("O que ele estava fazendo", r.Historico));
  }
  function cardStaff(m) {
    const tem = new Set(m.Perms || []);
    return el("article", { class: "adm-card" },
      el("h3", {}, m.Nome || m.Steam, steamLink(m.Steam), el("span", { class: "adm-tag" }, tem.size + " permissões")),
      el("div", { class: "adm-perms" }, staff.permissoes.map((p) => el("label", { class: "adm-perm" + (tem.has(p) ? " on" : "") },
        el("input", { type: "checkbox", checked: tem.has(p) || null, onchange: (ev) => acao("perm", m.Steam, ev.target.checked ? 1 : 0, p) }),
        nomesPerm[p] || p))),
      el("div", { class: "adm-acoes" },
        el("button", { class: "botao perigo pequeno", onclick: () => { if (confirm(`Tirar ${m.Nome} da staff?`)) acao("staff_remover", m.Steam); } }, "TIRAR DA STAFF")));
  }
  function desenharStaff() {
    const S = $("#staff");
    const novo = el("form", { class: "adm-bloco adm-form adm-estreito" },
      el("h2", {}, "Colocar alguém na staff"),
      el("label", { class: "adm-campo" }, "Steam ID ", el("input", { name: "steam", placeholder: "7656119...", required: true, pattern: "7656[0-9]{13}" })),
      el("p", { class: "adm-nota" }, "Entra com a permissão de pegar kits. Depois marque o resto abaixo."),
      el("button", { class: "botao ok", type: "submit" }, "ADICIONAR"));
    novo.addEventListener("submit", (ev) => { ev.preventDefault(); acao("perm", new FormData(novo).get("steam"), 1, "Kits"); novo.reset(); });
    const itens = staff.staff.filter(filtro);
    S.replaceChildren(novo, ...(itens.length ? itens.map(cardStaff) : [vazio("Ninguém na staff ainda.")]));
  }

  // ---------------- facções ----------------
  let faccoes = [];
  const modosFac = ["aberta", "por pedido", "fechada"];
  function cardFaccao(f) {
    const lider = (f.membros || []).find((m) => m.cargo === 0) || {};
    return el("article", { class: "adm-card" },
      el("h3", {}, el("b", { style: "color:" + f.cor }, "[" + f.tag + "] "), f.nome,
        el("span", { class: "adm-tag" }, "nível " + f.nivel), el("span", { class: "adm-tag" }, (f.membros || []).length + " membros"),
        el("span", { class: "adm-tag" }, modosFac[f.modo] || "")),
      f.descricao ? el("p", { class: "fraco" }, f.descricao) : null,
      el("p", {}, "Cofre: $ " + Number(f.cofre || 0).toLocaleString("pt-BR") + " · " + Number(f.abates || 0).toLocaleString("pt-BR") + " abates · "
        + Number(f.zumbis || 0).toLocaleString("pt-BR") + " zumbis · criada " + data(f.criada) + " · alguém online " + data(f.ultimoOnline)
        + (f.pedidos ? " · " + f.pedidos + " pedido(s) pra entrar" : "")),
      el("div", { class: "adm-perms" }, (f.membros || []).map((m) => el("span", { class: "adm-perm" + (m.cargo === 0 ? " on" : "") },
        m.nome + " (" + m.nomeCargo + ") · visto " + data(m.visto)))),
      eu.dono && lider.id ? el("div", { class: "adm-acoes" },
        el("button", { class: "botao perigo pequeno", onclick: () => {
          if (confirm(`Dissolver a facção [${f.tag}]? O líder (${lider.nome}) fica com a base e o cofre, os outros perdem o acesso.`)) acao("faccao_dissolver", lider.id, 0, "painel");
        } }, "DISSOLVER")) : null);
  }
  function desenharFaccoes() {
    const itens = faccoes.filter((f) => filtro({ Nome: f.nome + " " + f.tag, Steam: (f.membros || []).map((m) => m.id + " " + m.nome).join(" ") }));
    $("#faccoes").replaceChildren(...(itens.length ? itens.map(cardFaccao) : [vazio("Nenhuma facção ainda.")]));
  }
  async function carregarFaccoes() {
    try { faccoes = await api("/api/admin/faccoes"); $("#n-faccoes").textContent = faccoes.length || ""; if (aba === "faccoes") desenharFaccoes(); }
    catch (e) { aviso("Erro: " + e.message, true); }
  }

  // ---------------- economia ----------------
  let economia = null;
  const dz = (n) => "$" + Number(n || 0).toLocaleString("pt-BR");
  async function carregarEconomia() {
    try { economia = await api("/api/admin/economia"); if (aba === "economia") desenharEconomia(); }
    catch (e) { aviso("Erro: " + e.message, true); }
  }
  async function ajustarEconomia(tipo, valor, loja, frase) {
    if (!eu.precos) { aviso("Você não tem a permissão Precos.", true); return; }
    if (!isFinite(valor) || (tipo !== "revenda" && valor === 0)) { aviso("Coloque um número.", true); return; }
    if (!confirm(frase)) return;
    try { await post("/api/admin/economia", { tipo, valor, loja: loja || "" }); aviso("Enviado pro jogo. Os números aqui atualizam em até 2 minutos."); setTimeout(carregarEconomia, 5000); }
    catch (e) { aviso("Erro: " + e.message, true); }
  }
  // ---------- Estatísticas ----------
  async function carregarEstatisticas() {
    const E = $("#estatisticas");
    E.replaceChildren(vazio("Carregando..."));
    let s;
    try { s = await api("/api/admin/estatisticas"); } catch (e) { E.replaceChildren(vazio("Erro: " + e.message)); return; }
    const barras = (itens, rotulo, valor, dica, marca) => {
      const max = Math.max(1, ...itens.map(valor));
      return el("div", { class: "est-barras" }, itens.map((x) => el("div", { class: "est-col" + (marca && marca(x) ? " marca" : ""), title: dica(x) },
        el("span", { class: "est-v" }, valor(x) ? String(valor(x)) : ""),
        el("i", { style: `height:${Math.max(2, valor(x) * 100 / max)}%` }),
        el("small", {}, rotulo(x)))));
    };
    const chave = el("input", { type: "text", placeholder: "APP_USR-...", autocomplete: "off", style: "width:100%;max-width:520px" });
    const salvarChave = el("button", { class: "adm-botao" }, "Salvar Public Key");
    salvarChave.onclick = async () => {
      try { await post("/api/admin/pix", { Chave: chave.value }); aviso("Public Key salva."); carregarVendas(); }
      catch (e) { aviso(e.message, true); }
    };
    const partes = [el("div", { class: "adm-tiles" },
      tile("Online agora", String(s.online || 0), s.ultimaFoto ? "foto de " + s.ultimaFoto : "sem foto ainda", "laranja"),
      tile("Pico (30 dias)", String(s.pico30 || 0), "mais gente ao mesmo tempo"),
      tile("Jogadores (30 dias)", String(s.unicos30 || 0), "contas diferentes que entraram"),
      tile("Novatos que voltaram", (s.retencao || 0) + "%", `${s.voltaram30 || 0} de ${s.novatos30 || 0} novatos voltaram outro dia`))];
    if (!s.temHistorico) partes.push(el("p", { class: "fraco" }, "O gráfico de online por hora começa a encher depois do próximo reinício do jogo (uma foto a cada 5 minutos)."));
    const h = (s.porHora || []);
    const agoraH = new Date(Date.now() - 3 * 3600e3).getUTCHours();
    partes.push(el("article", { class: "adm-bloco" }, el("h2", {}, "Média de jogadores por horário (últimos 7 dias)"),
      el("p", { class: "fraco" }, "Horário de Brasília. Passe o mouse para ver o pico de cada hora."),
      barras(h, (x) => String(x.hora).padStart(2, "0"), (x) => x.media, (x) => `${x.hora}h: média ${x.media}, pico ${x.pico}`, (x) => x.hora === agoraH)));
    const d = (s.porDia || []);
    partes.push(el("article", { class: "adm-bloco" }, el("h2", {}, "Por dia (últimos 30 dias)"),
      el("p", { class: "fraco" }, "Barra = jogadores diferentes no dia. Passe o mouse para ver pico e novatos."),
      d.length ? barras(d, (x) => x.dia.slice(8) + "/" + x.dia.slice(5, 7), (x) => x.jogadores, (x) => `${x.dia.split("-").reverse().join("/")}: ${x.jogadores} jogadores, pico ${x.pico} juntos, ${x.novatos} novatos`) : vazio("Sem dados ainda.")));
    const t = (s.tempo7 || []);
    partes.push(el("article", { class: "adm-bloco" }, el("h2", {}, "Quem mais jogou (últimos 7 dias)"),
      t.length ? el("table", { class: "adm-tabela" }, el("thead", {}, el("tr", {}, el("th", {}, "#"), el("th", {}, "Jogador"), el("th", {}, "Horas"), el("th", {}, "Entradas"))),
        el("tbody", {}, t.map((x, i) => el("tr", {}, el("td", {}, String(i + 1)), el("td", {}, `${x.nome || "?"} `, el("small", { class: "fraco" }, x.steam)), el("td", {}, x.horas.toFixed(1) + " h"), el("td", {}, String(x.sessoes))))))
        : vazio("Ninguém jogou nos últimos 7 dias.")));
    E.replaceChildren(...partes);
  }

  // ---------------- CONFIGURAÇÕES DO JOGO (Config.txt) ----------------
  async function carregarConfigJogo() {
    const E = $("#servidor");
    E.replaceChildren(vazio("Carregando..."));
    let s;
    try { s = await api("/api/admin/configjogo"); } catch (e) { E.replaceChildren(vazio("Erro: " + e.message)); return; }
    const inputs = {};
    const original = { ...s.valores };
    const num = (v) => Number(String(v).replace(",", "."));
    const campoDe = (c) => {
      let inp;
      if (c.tipo === "bool") {
        inp = el("select", {}, el("option", { value: "" }, "Padrão (" + c.padrao + ")"), el("option", { value: "True" }, "Sim"), el("option", { value: "False" }, "Não"));
      } else {
        inp = el("input", { type: "text", inputmode: "decimal", placeholder: "padrão: " + c.padrao, autocomplete: "off" });
      }
      inp.value = s.valores[c.chave] || "";
      inp.addEventListener("input", marcar);
      inputs[c.chave] = inp;
      return el("label", { class: "adm-campo", title: c.chave }, el("span", {}, c.nome), inp, c.ajuda ? el("small", { class: "fraco" }, c.ajuda) : null);
    };
    const multInp = el("input", { type: "number", min: "1", max: "50", step: "0.5", value: String(s.mult || 1), style: "width:110px" });
    const multInfo = el("p", { class: "fraco" });
    function aplicarMult(m) {
      m = Math.max(1, Math.min(50, num(m) || 1));
      multInp.value = String(m);
      const b = s.base || {};
      const lim = (k, v) => { const c = s.campos.find((x) => x.chave === k); return Math.max(c.min, Math.min(c.max, v)); };
      for (const k of s.chavesMult) {
        const bv = num(b[k]);
        if (!bv && bv !== 0) continue;
        let v;
        if (k === "Items.Respawn_Time") v = Math.round(lim(k, bv / m));
        else if (k.endsWith("_Chance")) v = Math.round(lim(k, bv * m) * 1000) / 1000;
        else v = Math.round(lim(k, bv * m));
        inputs[k].value = String(v);
      }
      const cheio = num(b["Items.Spawn_Chance"]) * m >= 1;
      multInfo.textContent = `x${m}: loot em ${Math.round(Math.min(1, num(b["Items.Spawn_Chance"]) * m) * 100)}% dos pontos do mapa, renasce a cada ${inputs["Items.Respawn_Time"].value} s, zumbi dropa de ${inputs["Zombies.Min_Drops"].value} a ${inputs["Zombies.Max_Drops"].value} itens.` +
        (cheio && m > 1 ? " Os pontos de loot do mapa já ficam todos cheios: daqui pra cima o multiplicador acelera o renascimento e aumenta o drop dos zumbis." : "");
      marcar();
    }
    multInp.addEventListener("change", () => aplicarMult(multInp.value));
    const atalhos = [1, 2, 3, 5, 10].map((m) => el("button", { type: "button", class: "botao fantasma pequeno", onclick: () => aplicarMult(m) }, "x" + m));
    const salvar = el("button", { class: "botao" }, "Salvar");
    const salvarRe = el("button", { class: "botao fantasma" }, "Salvar e reiniciar em 2 min");
    const estado = el("p", { class: "fraco" });
    function marcar() {
      const n = Object.keys(inputs).filter((k) => (inputs[k].value || "").trim() !== (original[k] || "")).length;
      estado.textContent = n ? `${n} mudança(s) ainda não salva(s).` : (s.salvo ? `Última mudança em ${data(s.salvo)} por ${s.por || "?"}. Vale depois que o servidor reinicia.` : "Nada mudado pelo painel ainda.");
    }
    async function enviar(reiniciarDepois) {
      const valores = {};
      for (const [k, i] of Object.entries(inputs)) valores[k] = i.value;
      try {
        const r = await post("/api/admin/configjogo", { Valores: valores, Mult: num(multInp.value) });
        if (reiniciarDepois) {
          try { await post("/api/admin/servidor", { acao: "reiniciar", quando: Math.floor(Date.now() / 1000) + 120 }); aviso(`Salvo (${r.mudou} mudança(s)). O servidor reinicia em 2 min com aviso no chat.`); }
          catch (e) { aviso(`Salvo, mas não consegui marcar o reinício: ${e.message}`, true); }
        } else aviso(r.mudou ? `Salvo (${r.mudou} mudança(s)). Vale no próximo reinício do servidor.` : "Nada mudou.");
        carregarConfigJogo();
      } catch (e) { aviso(e.message, true); }
    }
    salvar.onclick = () => enviar(false);
    salvarRe.onclick = () => { if (confirm("Salvar e reiniciar o servidor em 2 minutos? Os jogadores recebem aviso no chat.")) enviar(true); };
    const grupos = {};
    for (const c of s.campos) (grupos[c.grupo] = grupos[c.grupo] || []).push(c);
    const partes = [
      el("article", { class: "adm-bloco destaque" }, el("h2", {}, "Multiplicador de loot"),
        el("p", { class: "fraco" }, "Ajusta de uma vez a quantidade de loot, o tempo pra renascer e o drop dos zumbis. x1 = como o servidor era antes (20% dos pontos, 180 s). Depois dá pra mexer em cada campo abaixo."),
        el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;align-items:center" }, multInp, ...atalhos), multInfo),
      ...Object.entries(grupos).map(([g, cs]) => el("article", { class: "adm-bloco" }, el("h2", {}, g),
        el("div", { class: "adm-config-grade" }, cs.map(campoDe)))),
      el("article", { class: "adm-bloco" }, el("p", { class: "fraco" }, "Campo vazio = usa o valor do mapa California2 ou o padrão do jogo. Antes de cada mudança o painel guarda uma cópia do arquivo de configuração."),
        el("div", { style: "display:flex;flex-wrap:wrap;gap:10px" }, salvar, salvarRe), estado),
    ];
    E.replaceChildren(...partes);
    const b = s.base || {};
    const m = num(multInp.value) || 1;
    multInfo.textContent = `Agora: x${m}. Loot em ${Math.round(Math.min(1, num(s.valores["Items.Spawn_Chance"] || 0)) * 100)}% dos pontos, renasce a cada ${s.valores["Items.Respawn_Time"] || "?"} s.` + (b ? "" : "");
    marcar();
  }

  async function carregarVendas() {
    const E = $("#vendas");
    E.replaceChildren(vazio("Carregando..."));
    let s;
    try { s = await api("/api/admin/pix"); } catch (e) { E.replaceChildren(vazio("Erro: " + e.message)); return; }
    const real = (c) => "R$ " + (c / 100).toFixed(2).replace(".", ",");
    const campo = el("input", { type: "password", placeholder: "APP_USR-...", autocomplete: "off", style: "width:100%;max-width:520px" });
    const salvar = el("button", { class: "adm-botao" }, s.configurado ? "Trocar token" : "Salvar token");
    salvar.onclick = async () => {
      try { const r = await post("/api/admin/pix", { Token: campo.value }); campo.value = ""; aviso(r.conta ? "Token salvo. Conta: " + r.conta : "Token salvo."); carregarVendas(); }
      catch (e) { aviso(e.message, true); }
    };
    const partes = [el("div", { class: "adm-tiles" },
      tile("Pagamentos", s.configurado ? "LIGADO" : "DESLIGADO", s.configurado ? (s.chave ? "Pix e cartão ligados" : "Pix ligado, falta a Public Key pro cartão") : "cole o token abaixo", s.configurado ? "laranja" : ""),
      tile("Vendido este mês", real(s.mes || 0), "VIPs entregues"),
      tile("Vendido no total", real(s.total || 0), "desde que ligou o Pix")),
    el("article", { class: "adm-bloco" }, el("h2", {}, "Access Token do Mercado Pago"),
      el("p", { class: "fraco" }, "Mercado Pago > Suas integrações > sua aplicação > Credenciais de produção > Access Token. Ele fica guardado só no servidor e não aparece de novo aqui."),
      campo, el("div", { style: "margin-top:10px" }, salvar)),
    el("article", { class: "adm-bloco" }, el("h2", {}, "Public Key (cartão)"),
      el("p", { class: "fraco" }, "Mesma tela das credenciais. Ela é pública e serve pro formulário de cartão. Atual: " + (s.chave || "nenhuma")),
      chave, el("div", { style: "margin-top:10px" }, salvarChave))];
    const v = s.vendas || [];
    partes.push(el("article", { class: "adm-bloco" }, el("h2", {}, "Últimos pedidos"),
      v.length ? el("table", { class: "adm-tabela" }, el("thead", {}, el("tr", {}, el("th", {}, "Quando"), el("th", {}, "Steam"), el("th", {}, "Pacote"), el("th", {}, "Forma"), el("th", {}, "Valor"), el("th", {}, "Situação"))),
        el("tbody", {}, v.map((x) => el("tr", {}, el("td", {}, new Date(x.criado).toLocaleString("pt-BR")), el("td", {}, x.steam),
          el("td", {}, x.pacote + (x.escolha ? " (" + x.escolha + ")" : "")), el("td", {}, x.metodo === "cartao" ? "Cartão" : "Pix"), el("td", {}, real(x.valor)),
          el("td", {}, x.entregue ? "✅ pago e entregue" : x.estado === "aprovado" ? "pago, entregando" : x.estado === "cancelado" ? "❌ não pago / cancelado" : "esperando pagamento")))))
        : vazio("Nenhum pedido ainda.")));
    E.replaceChildren(...partes);
  }

  function desenharEconomia() {
    const E = $("#economia");
    const e = economia;
    if (!e) { E.replaceChildren(vazio("Carregando...")); return; }
    if (e.vazio) { E.replaceChildren(vazio("O jogo ainda não mandou os números. Eles chegam uns 2 minutos depois que o servidor liga com a versão nova do plugin.")); return; }
    const t = e.totais || {};
    const pct = (v) => t.total ? Math.round(v * 100 / t.total) + "% do total" : "";
    const partes = [
      el("div", { class: "adm-tiles" },
        tile("Dinheiro total", dz(t.total), "banco + bolso + baús + chão", "laranja"),
        tile("No banco", dz(t.banco), pct(t.banco)),
        tile("No bolso", dz(t.bolso), pct(t.bolso) + " · em notas"),
        tile("Em baús", dz(t.baus), `${t.bausComDinheiro || 0} baús com dinheiro · ${pct(t.baus)}`),
        tile("No chão", dz(t.chao), pct(t.chao)),
        tile("Revenda", (e.revenda || 0) + "%", "do preço de compra a loja paga")),
      el("p", { class: "fraco" }, "Atualizado em " + data(e.atualizado) + ". O bolso de quem está offline é o que ele tinha quando saiu.")];

    // controles
    const lojas = e.lojas || [];
    const selLoja = () => el("select", {}, el("option", { value: "" }, "Todas as lojas"), lojas.map((l) => el("option", { value: l.id }, `${l.nome} (${l.tipo})`)));
    const nRev = el("input", { type: "number", min: 0, max: 100, step: 1, value: e.revenda || 60 });
    const nCompra = el("input", { type: "number", min: -95, max: 1000, step: 1, placeholder: "ex: 10 ou -10" });
    const lCompra = selLoja();
    const nSo = el("input", { type: "number", min: -95, max: 1000, step: 1, placeholder: "ex: 10 ou -10" });
    const lSo = selLoja();
    const nomeLoja = (s) => s.value ? s.options[s.selectedIndex].text : "todas as lojas";
    const pode = !!eu.precos;
    partes.push(el("div", { class: "adm-grade" },
      el("article", { class: "adm-bloco" }, el("h2", {}, "Revenda (quanto a loja paga)"),
        el("p", { class: "fraco" }, "Quando o jogador vende um item que a loja também vende, ela paga essa porcentagem do menor preço de compra. Ex: 60% = arma de $1.000 é revendida por $600."),
        el("div", { class: "adm-linha" }, el("label", { class: "adm-campo" }, el("span", {}, "Porcentagem (0 a 100)"), nRev),
          el("button", { class: "botao pequeno", disabled: !pode, onclick: () => ajustarEconomia("revenda", Number(nRev.value), "", `Mudar a revenda para ${Number(nRev.value)}%?`) }, "Salvar revenda"))),
      el("article", { class: "adm-bloco" }, el("h2", {}, "Preço de compra"),
        el("p", { class: "fraco" }, "Sobe ou desce em % o preço de tudo que o jogador compra. Positivo encarece, negativo barateia. A revenda acompanha sozinha."),
        el("div", { class: "adm-linha" }, el("label", { class: "adm-campo" }, el("span", {}, "Porcentagem"), nCompra), el("label", { class: "adm-campo" }, el("span", {}, "Loja"), lCompra)),
        el("button", { class: "botao pequeno", disabled: !pode, onclick: () => { const v = Number(nCompra.value); ajustarEconomia("compra", v, lCompra.value, `${v > 0 ? "Aumentar" : "Baixar"} em ${Math.abs(v)}% os preços de compra em ${nomeLoja(lCompra)}?`); } }, "Aplicar")),
      el("article", { class: "adm-bloco" }, el("h2", {}, "Itens que a loja só compra (caça)"),
        el("p", { class: "fraco" }, "Carne, couro e outros itens que o jogador só vende. Sobe ou desce em % o que a loja paga por eles."),
        el("div", { class: "adm-linha" }, el("label", { class: "adm-campo" }, el("span", {}, "Porcentagem"), nSo), el("label", { class: "adm-campo" }, el("span", {}, "Loja"), lSo)),
        el("button", { class: "botao pequeno", disabled: !pode, onclick: () => { const v = Number(nSo.value); ajustarEconomia("soCompra", v, lSo.value, `${v > 0 ? "Aumentar" : "Baixar"} em ${Math.abs(v)}% o que a loja paga pela caça em ${nomeLoja(lSo)}?`); } }, "Aplicar"))));
    if (!pode) partes.push(el("p", { class: "adm-erro" }, "Você só pode ver. Para mudar preços precisa da permissão Precos."));

    const th = (x, num) => el("th", { class: num ? "num" : "" }, x);
    const td = (x, num) => el("td", { class: num ? "num" : "" }, x);
    // notas
    const notas = e.notas || [];
    partes.push(el("div", { class: "adm-secao" }, el("h2", {}, "Notas espalhadas")),
      el("div", { class: "adm-tabela-envolve" }, el("table", { class: "adm-tabela" },
        el("thead", {}, el("tr", {}, th("Nota"), th("No bolso", 1), th("Em baús", 1), th("No chão", 1), th("Valor somado", 1))),
        el("tbody", {}, notas.map((n) => el("tr", {}, td(dz(n.valor)), td(n.bolso, 1), td(n.baus, 1), td(n.chao, 1), td(dz(n.valor * (n.bolso + n.baus + n.chao)), 1)))))));
    // lojas
    partes.push(el("div", { class: "adm-secao" }, el("h2", {}, "Lojas")),
      el("div", { class: "adm-tabela-envolve" }, el("table", { class: "adm-tabela" },
        el("thead", {}, el("tr", {}, th("Loja"), th("Tipo"), th("Itens à venda", 1), th("Preço médio", 1), th("Itens que só compra", 1))),
        el("tbody", {}, lojas.map((l) => el("tr", {}, td(l.nome), td(el("span", { class: "adm-tag" }, l.tipo)), td(l.itensCompra, 1), td(dz(l.mediaCompra), 1), td(l.itensSoCompra, 1)))))));
    // jogadores
    const busca = el("input", { type: "search", placeholder: "Buscar jogador ou Steam ID", class: "adm-busca-local" });
    const corpo = el("tbody");
    const pintar = () => {
      const q = busca.value.trim().toLowerCase();
      const l = (e.jogadores || []).filter((j) => !q || j.nome.toLowerCase().includes(q) || j.id === q);
      corpo.replaceChildren(...l.slice(0, 300).map((j, i) => el("tr", {}, td(String(i + 1), 1),
        td([el("span", { class: "adm-ponto" + (j.online ? " on" : ""), title: j.online ? "online" : "offline" }), j.nome]),
        td(dz(j.banco), 1), td(dz(j.bolso), 1), td(dz(j.banco + j.bolso), 1), td(steamLink(j.id)))));
      if (!l.length) corpo.replaceChildren(el("tr", {}, el("td", { colspan: 6 }, "Ninguém encontrado.")));
    };
    busca.addEventListener("input", pintar);
    partes.push(el("div", { class: "adm-secao" }, el("h2", {}, "Dinheiro de cada jogador")), busca,
      el("div", { class: "adm-tabela-envolve" }, el("table", { class: "adm-tabela" },
        el("thead", {}, el("tr", {}, th("#", 1), th("Jogador"), th("Banco", 1), th("Bolso", 1), th("Total", 1), th("Steam"))), corpo)));
    pintar();
    E.replaceChildren(...partes);
  }

  // ---------------- loot dos eventos (só o dono) ----------------
  // O site grava loot_eventos.json e o plugin relê no próximo evento. Catálogo = o mesmo do inventário (catalogo.json do plugin).
  const LE_EVENTOS = [
    ["Heli Crash", [["auto_helicrash", "Caixa do item raro"], ["auto_helicrash2", "Outras caixas"]]],
    ["Comboio", [["auto_comboio", "Caixas do comboio"]]],
    ["Evento de clima", [["auto_evento", "Baú do evento"]]],
    ["Airdrop automático", [["auto_armas", "Caixa de armas"], ["auto_equip", "Caixa de equipamento"]]],
  ];
  const LE_MODOS = [["sorteio", "Sorteio do jogo", "Como sempre: o plugin sorteia o loot. Os itens daqui ficam guardados, mas não entram."],
    ["fixo", "Só o que eu puser", "A caixa vem só com estes itens. Cada um cai na chance marcada (100% = sempre)."],
    ["junto", "Meus itens + sorteio", "Estes itens vêm junto do sorteio de sempre."]];
  const le = { carregado: false, caixas: {}, catalogo: [], porId: {}, cx: "auto_helicrash", sel: -1, busca: "", mudou: false, info: null };
  const leNome = (id) => (le.porId[id] && le.porId[id].nome) || "Item " + id;
  const leFoto = (id) => el("img", { src: "/icones/" + id + ".png", alt: "", loading: "lazy", draggable: "false" });
  function leCaixa() {
    if (!le.caixas[le.cx]) le.caixas[le.cx] = { modo: "sorteio", itens: [] };
    return le.caixas[le.cx];
  }
  async function carregarLootEventos() {
    try {
      const [l, c] = await Promise.all([api("/api/admin/lootEventos"), le.catalogo.length ? null : api("/api/admin/inventario/catalogo")]);
      le.caixas = l.caixas || {}; le.info = l; le.mudou = false;
      if (c) { le.catalogo = c.itens || []; le.porId = {}; le.catalogo.forEach((i) => { le.porId[i.id] = i; }); }
      le.carregado = true;
      desenharLootEventos();
    } catch (e) { aviso("Erro ao carregar o loot dos eventos: " + e.message, true); }
  }
  function lePor(id) {
    id = parseInt(id, 10);
    if (!(id > 0 && id < 65536)) return;
    const c = leCaixa();
    if (c.itens.length >= 60) { aviso("No máximo 60 itens por caixa.", true); return; }
    c.itens.push({ id, qt: 1, ch: 100 });
    if (c.modo === "sorteio") c.modo = "fixo";
    le.sel = c.itens.length - 1; le.mudou = true;
    desenharLootEventos();
  }
  function trocarCaixaLoot(k) {
    if (le.mudou && !confirm("Tem mudança não salva nesta caixa. Trocar mesmo assim e perder?")) return;
    if (le.mudou) { le.mudou = false; carregarLootEventos().then(() => { le.cx = k; le.sel = -1; desenharLootEventos(); }); return; }
    le.cx = k; le.sel = -1; desenharLootEventos();
  }
  async function salvarCaixaLoot() {
    const c = leCaixa();
    try {
      const r = await post("/api/admin/lootEventos", { caixa: le.cx, dados: { modo: c.modo, itens: c.itens } });
      le.mudou = false;
      aviso(`Caixa salva (${r.itens} itens). Vale no próximo evento, sem reiniciar.`);
      carregarLootEventos();
    } catch (e) { aviso("Erro ao salvar: " + e.message, true); }
  }
  function desenharLootEventos() {
    const E = $("#lootEventos");
    if (!E) return;
    if (!le.carregado) { E.replaceChildren(vazio("Carregando…")); return; }
    const c = leCaixa();
    let nomeCx = "", nomeEv = "";
    // esquerda: eventos e caixas
    const lado = el("aside", { class: "le-lado" }, el("p", { class: "le-rotulo" }, "Eventos e caixas"),
      LE_EVENTOS.map(([ev, cxs]) => el("div", { class: "le-ev" }, el("b", {}, ev), cxs.map(([k, n]) => {
        if (k === le.cx) { nomeCx = n; nomeEv = ev; }
        const m = (le.caixas[k] || {}).modo || "sorteio";
        return el("button", { class: "le-cx" + (k === le.cx ? " ativa" : ""), onclick: () => trocarCaixaLoot(k) }, el("span", {}, n),
          el("small", { class: "le-selo" + (m === "sorteio" ? "" : " meu") }, m === "fixo" ? "SÓ MEUS" : m === "junto" ? "+ MEUS" : "SORTEIO"));
      }))));
    // meio: a caixa
    const modos = el("nav", { class: "le-modos", "aria-label": "Como a caixa é montada" }, LE_MODOS.map(([k, n]) =>
      el("button", { class: k === c.modo ? "ativa" : "", onclick: () => { c.modo = k; le.mudou = true; desenharLootEventos(); } }, n)));
    const textoModo = el("p", { class: "fraco pequeno" }, LE_MODOS.find((m) => m[0] === c.modo)[2]);
    const alvo = el("div", { class: "le-alvo" + (c.modo === "sorteio" ? " apagada" : "") },
      c.itens.length ? c.itens.map((it, i) => {
        const b = el("button", { class: "le-item" + (i === le.sel ? " ativa" : ""), draggable: "true", title: leNome(it.id) + " · ID " + it.id,
          onclick: () => { le.sel = i; desenharLootEventos(); },
          ondragstart: (ev) => ev.dataTransfer.setData("text/plain", "cx:" + i) },
          leFoto(it.id), el("span", { class: "le-nome" }, leNome(it.id)), el("span", { class: "le-qt" }, `x${it.qt} · ${it.ch}%`));
        return b;
      }) : el("p", { class: "le-dica" }, "Arraste itens da direita pra cá (ou clique neles)."));
    alvo.addEventListener("dragover", (ev) => { ev.preventDefault(); alvo.classList.add("sobre"); });
    alvo.addEventListener("dragleave", () => alvo.classList.remove("sobre"));
    alvo.addEventListener("drop", (ev) => { ev.preventDefault(); alvo.classList.remove("sobre"); const d = ev.dataTransfer.getData("text/plain"); if (d && !d.startsWith("cx:")) lePor(d); });
    const partesMeio = [el("div", { class: "le-topo" }, el("h2", {}, nomeEv + " · " + nomeCx),
      el("span", { class: "fraco pequeno mono" }, `${c.itens.length} itens · ${c.itens.reduce((t, x) => t + x.qt, 0)} unidades`)), modos, textoModo, alvo];
    const it = c.itens[le.sel];
    if (it) {
      const qt = el("input", { type: "number", min: "1", max: "100", value: it.qt });
      qt.addEventListener("change", () => { it.qt = Math.max(1, Math.min(100, parseInt(qt.value, 10) || 1)); le.mudou = true; desenharLootEventos(); });
      const ch = el("input", { type: "number", min: "1", max: "100", value: it.ch });
      ch.addEventListener("change", () => { it.ch = Math.max(1, Math.min(100, parseInt(ch.value, 10) || 100)); le.mudou = true; desenharLootEventos(); });
      partesMeio.push(el("div", { class: "le-sel" }, el("div", { class: "le-sel-foto" }, leFoto(it.id)),
        el("div", { class: "le-sel-nome" }, el("b", {}, leNome(it.id)), el("span", { class: "fraco pequeno mono" }, "ID " + it.id)),
        el("label", { class: "le-campo" }, "Qtd.", qt), el("label", { class: "le-campo" }, "Chance %", ch),
        el("button", { class: "botao fantasma pequeno", onclick: () => { c.itens.splice(le.sel, 1); le.sel = -1; le.mudou = true; desenharLootEventos(); } }, "Tirar da caixa")));
    }
    partesMeio.push(el("div", { class: "le-botoes" },
      el("button", { class: "botao", onclick: salvarCaixaLoot }, le.mudou ? "Salvar caixa *" : "Salvar caixa"),
      el("button", { class: "botao fantasma", onclick: () => { if (c.itens.length && confirm("Tirar todos os itens desta caixa?")) { c.itens = []; le.sel = -1; le.mudou = true; desenharLootEventos(); } } }, "Esvaziar"),
      el("span", { class: "fraco pequeno" }, le.info && le.info.atualizado ? `Última mudança: ${data(le.info.atualizado)} por ${le.info.por || "?"}` : "Nada salvo ainda.")));
    const meio = el("section", { class: "le-meio" }, partesMeio);
    // direita: catálogo
    const busca = el("input", { type: "search", placeholder: "ex.: maple, 363, kit", value: le.busca, "aria-label": "Buscar item por nome ou ID" });
    const grade = el("div", { class: "le-cat" });
    const pintar = () => {
      const q = le.busca.trim().toLowerCase();
      const l = le.catalogo.filter((i) => !q || i.nome.toLowerCase().includes(q) || String(i.id) === q || (/^\d+$/.test(q) && String(i.id).startsWith(q)));
      l.sort((a, b) => (String(b.id) === q) - (String(a.id) === q));
      const filhos = l.slice(0, 150).map((i) => el("button", { class: "le-item", draggable: "true", title: `${i.nome} · ID ${i.id} · ${i.tipo || ""}`,
        onclick: () => lePor(i.id), ondragstart: (ev) => ev.dataTransfer.setData("text/plain", String(i.id)) },
        leFoto(i.id), el("span", { class: "le-nome" }, i.nome), el("span", { class: "le-id" }, String(i.id))));
      if (!filhos.length && /^\d+$/.test(q)) filhos.push(el("button", { class: "botao fantasma pequeno", onclick: () => lePor(q) }, `Pôr o ID ${q} mesmo assim`));
      if (!filhos.length) filhos.push(el("p", { class: "fraco pequeno" }, le.catalogo.length ? "Nenhum item com esse nome ou ID." : "A lista de itens aparece depois que o servidor ligar com o plugin novo. Dá pra digitar o ID."));
      if (l.length > 150) filhos.push(el("p", { class: "fraco pequeno le-mais" }, `Mostrando 150 de ${l.length}. Digite mais pra achar.`));
      grade.replaceChildren(...filhos);
    };
    busca.addEventListener("input", () => { le.busca = busca.value; pintar(); });
    pintar();
    const dir = el("section", { class: "le-dir" }, el("h2", {}, "Itens do jogo"), busca, grade,
      el("p", { class: "fraco pequeno" }, "Arraste pra caixa ou clique pra pôr. Itens dos mods também aparecem."));
    E.replaceChildren(lado, meio, dir);
  }

  // ---------------- INVENTÁRIO (ver, retirar, dar item/veículo, dinheiro) ----------------
  // O plugin grava o inventário a cada 2 s enquanto a aba está aberta. Itens e roupas viram "chaves":
  // "pagina,x,y,id" (grades e armas) ou "r,slot,id" (roupa). É isso que vai pro plugin na retirada.
  const INV = { sel: "", nomeSel: "", dados: null, online: [], ret: [], acao: "retirar", cat: null, catItem: null, catVeic: null,
    buscaJog: "", buscaItem: "", buscaVeic: "", arrastando: false, timer: 0, montado: false };
  const SLOTS_ROUPA = [["chapeu", "Chapéu", 150, 0], ["oculos", "Óculos", 0, 10], ["mascara", "Máscara", 300, 10],
    ["camisa", "Camisa", 0, 130], ["colete", "Colete", 300, 130], ["pagina0", "Primária", 0, 250], ["mochila", "Mochila", 300, 250],
    ["pagina1", "Secundária", 0, 370], ["calca", "Calça", 300, 370]];
  const CELULA = 38;
  const fmtR = (n) => "R$ " + Number(n || 0).toLocaleString("pt-BR");
  function fotoItem(id, classe) {
    const i = el("img", { src: "/icones/" + id + ".png?f=0", alt: "", loading: "lazy", class: classe || "" });
    i.addEventListener("error", () => { i.replaceWith(el("span", { class: "inv-semfoto" }, String(id))); });
    return i;
  }
  function fotoVeiculo(v) {
    const tipo = /PLANE|HELI/.test(v.tipo || "") ? (v.tipo === "PLANE" ? "aviao" : "heli") : /BOAT/.test(v.tipo || "") ? "barco" : "carro";
    const desenhos = {
      carro: '<path d="M8 34l6-12 22-4 14-10h34l16 12 12 4v10z" fill="#2a2c31" stroke="#FF7A2E" stroke-width="2" stroke-linejoin="round"/><circle cx="30" cy="36" r="8" fill="#0d0e10" stroke="#C9CDD3" stroke-width="2"/><circle cx="92" cy="36" r="8" fill="#0d0e10" stroke="#C9CDD3" stroke-width="2"/>',
      heli: '<path d="M10 6h100M60 6v8" stroke="#C9CDD3" stroke-width="2"/><path d="M30 18h44l12 10-6 10H38c-8 0-12-6-8-20zM86 26h26l4-6" fill="#2a2c31" stroke="#FF7A2E" stroke-width="2" stroke-linejoin="round"/><path d="M36 44h44" stroke="#C9CDD3" stroke-width="2"/>',
      aviao: '<path d="M6 26h96l12-6v12l-12-2H6z M44 26l-10-18h10l20 18M44 28l-10 16h10l20-16" fill="#2a2c31" stroke="#FF7A2E" stroke-width="2" stroke-linejoin="round"/>',
      barco: '<path d="M6 26h108l-14 16H22z" fill="#2a2c31" stroke="#FF7A2E" stroke-width="2" stroke-linejoin="round"/><path d="M40 26v-12h30l8 12" fill="none" stroke="#C9CDD3" stroke-width="2"/>' };
    const caixa = el("span", { class: "inv-veic-foto" });
    const i = el("img", { src: "/icones/v" + v.id + ".png?f=0", alt: "", loading: "lazy" });
    i.addEventListener("error", () => {
      const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.setAttribute("viewBox", "0 0 120 50"); s.setAttribute("aria-hidden", "true");
      s.innerHTML = desenhos[tipo]; // desenhos fixos daqui do código
      i.replaceWith(s);
    });
    caixa.append(i);
    return caixa;
  }
  const chaveItem = (pg, it) => `${pg},${it.x},${it.y},${it.id}`;
  function nomeQualidade(it) { return `${it.nome} · ID ${it.id}` + (it.qtd ? ` · ${it.qtd}/${it.max}` : "") + ` · ${it.qualidade}%`; }
  function arrastavel(no, chave, info) {
    no.draggable = true;
    no.addEventListener("dragstart", (e) => { INV.arrastando = true; e.dataTransfer.setData("text/plain", chave); e.dataTransfer.effectAllowed = "move"; INV.arrastavelInfo = info; });
    no.addEventListener("dragend", () => { INV.arrastando = false; });
    no.addEventListener("click", () => mandarPraRetirada(chave, info));
  }
  function mandarPraRetirada(chave, info) {
    if (INV.ret.some((r) => r.chave === chave)) return;
    INV.ret.push({ chave, ...info });
    INV.acao = "retirar";
    desenharInvMeio(); desenharInvAcoes();
  }
  function devolver(chave) { INV.ret = INV.ret.filter((r) => r.chave !== chave); desenharInvMeio(); desenharInvAcoes(); }
  function alvoDeSoltar(no, aoSoltar) {
    no.addEventListener("dragover", (e) => { e.preventDefault(); no.classList.add("inv-sobre"); });
    no.addEventListener("dragleave", () => no.classList.remove("inv-sobre"));
    no.addEventListener("drop", (e) => { e.preventDefault(); e.stopPropagation(); no.classList.remove("inv-sobre"); INV.arrastando = false; aoSoltar(e.dataTransfer.getData("text/plain")); });
  }

  function montarInventario() {
    const E = $("#inventario");
    const busca = el("input", { type: "search", placeholder: "Buscar jogador", "aria-label": "Buscar jogador" });
    busca.addEventListener("input", () => { INV.buscaJog = busca.value; desenharInvJogadores(); });
    const meio = el("div", { class: "inv-meio", id: "inv-meio" });
    alvoDeSoltar(meio, devolver);
    E.replaceChildren(
      el("aside", { class: "inv-jogs adm-bloco" }, el("p", { class: "inv-rotulo", id: "inv-nonline" }, "ONLINE"), busca, el("div", { id: "inv-lista-jogs", class: "inv-lista-jogs" })),
      meio,
      el("section", { class: "inv-acoes adm-bloco", id: "inv-acoes" }));
    INV.montado = true;
  }
  function desenharInvJogadores() {
    const b = INV.buscaJog.trim().toLowerCase();
    const l = INV.online.filter((j) => !b || (j.nome || "").toLowerCase().includes(b) || j.id.includes(b));
    $("#inv-nonline").textContent = `ONLINE AGORA · ${INV.online.length}`;
    $("#inv-lista-jogs").replaceChildren(...(l.length ? l.map((j) => el("button", { class: "inv-jog" + (j.id === INV.sel ? " ativa" : ""), onclick: () => escolherJogador(j) },
      el("span", { class: "inv-ponto" }), el("b", {}, j.nome), el("small", {}, j.patente || ""))) : [vazio(INV.online.length ? "Ninguém com esse nome." : "Ninguém online agora.")]));
  }
  function escolherJogador(j) {
    INV.sel = j.id; INV.nomeSel = j.nome; INV.dados = null; INV.ret = [];
    desenharInvJogadores(); desenharInvMeio(); desenharInvAcoes(); carregarInventario();
  }
  async function carregarOnline() {
    try { const r = await api("/api/admin/inventario/online"); INV.online = r.jogadores || []; desenharInvJogadores(); }
    catch (e) { aviso("Erro: " + e.message, true); }
  }
  async function carregarInventario() {
    if (!INV.sel) return;
    try {
      const r = await api("/api/admin/inventario?steam=" + INV.sel);
      const antes = JSON.stringify(INV.dados) + INV.offline;
      if (r.jogador && r.jogador.id === INV.sel) INV.dados = r.jogador;
      INV.offline = !r.online;
      if (!INV.arrastando && antes !== JSON.stringify(INV.dados) + INV.offline) desenharInvMeio();
      if (INV.acao === "dinheiro") desenharDinheiroValores();
    } catch (e) { aviso("Erro: " + e.message, true); }
  }
  function cicloInventario() {
    clearInterval(INV.timer);
    INV.timer = setInterval(() => {
      if (aba !== "inventario") { clearInterval(INV.timer); return; }
      if (!document.hidden) carregarInventario();
    }, 2500);
    carregarOnline();
  }

  function desenharInvMeio() {
    const M = $("#inv-meio");
    if (!M) return;
    if (!INV.sel) { M.replaceChildren(el("div", { class: "adm-bloco inv-vazio" }, vazio("Escolha um jogador online na lista."))); return; }
    const d = INV.dados;
    if (!d) { M.replaceChildren(el("div", { class: "adm-bloco inv-vazio" }, vazio(INV.offline ? `${INV.nomeSel} saiu do servidor.` : `Carregando o inventário de ${INV.nomeSel}… (o servidor precisa estar ligado)`))); return; }
    const fora = new Set(INV.ret.map((r) => r.chave));
    // grades: mãos, mochila, colete, camisa, calça
    const grades = el("div", { class: "inv-grades adm-bloco" }, el("h2", {}, "Bolsos e mochila"));
    for (const pg of d.paginas.filter((p) => p.pagina >= 2 && p.largura > 0 && p.altura > 0)) {
      const usados = pg.itens.reduce((t, i) => t + i.w * i.h, 0);
      const g = el("div", { class: "inv-grade", style: `width:${pg.largura * CELULA + 1}px;height:${pg.altura * CELULA + 1}px` });
      for (const it of pg.itens) {
        const k = chaveItem(pg.pagina, it);
        if (fora.has(k)) continue;
        const w = it.rot % 2 ? it.h : it.w, h = it.rot % 2 ? it.w : it.h;
        const b = el("button", { class: "inv-item", title: nomeQualidade(it), "aria-label": it.nome,
          style: `left:${it.x * CELULA + 2}px;top:${it.y * CELULA + 2}px;width:${w * CELULA - 3}px;height:${h * CELULA - 3}px` },
          fotoItem(it.id, it.rot % 2 ? "inv-girado" : ""), it.qtd ? el("span", { class: "inv-qtd" }, String(it.qtd)) : null);
        arrastavel(b, k, { nome: it.nome, id: it.id, onde: pg.nome });
        g.append(b);
      }
      grades.append(el("div", { class: "inv-grade-caixa" }, el("p", { class: "inv-rotulo" }, el("span", {}, pg.nome), el("span", { class: "fraco" }, `${usados}/${pg.largura * pg.altura}`)), g));
    }
    // boneco
    const boneco = el("div", { class: "inv-boneco" });
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 200 400"); s.setAttribute("aria-hidden", "true"); s.classList.add("inv-silhueta");
    s.innerHTML = '<g fill="#16171a" stroke="#2a2c31" stroke-width="2"><circle cx="100" cy="42" r="28"/><path d="M62 82h76l14 110-20 4-8-70-4 92H80l-4-92-8 70-20-4z"/><path d="M78 210h44l6 180h-26l-2-140-2 140H72z"/></g>';
    boneco.append(s);
    for (const [slot, rotulo, x, y] of SLOTS_ROUPA) {
      let it = null, k = "", onde = rotulo;
      if (slot.startsWith("pagina")) {
        const pg = d.paginas[Number(slot.slice(6))];
        if (pg && pg.itens[0]) { it = pg.itens[0]; k = chaveItem(pg.pagina, it); }
      } else {
        const r = d.roupas.find((x) => x.slot === slot);
        if (r && r.id) { it = r; k = `r,${slot},${r.id}`; }
      }
      const tem = it && !fora.has(k);
      const caixa = tem ? el("button", { class: "inv-slot", title: nomeQualidade(it), "aria-label": rotulo + ": " + it.nome }, fotoItem(it.id))
        : el("div", { class: "inv-slot vazio" }, "vazio");
      if (tem) arrastavel(caixa, k, { nome: it.nome, id: it.id, onde });
      boneco.append(el("div", { class: "inv-slot-caixa", style: `left:${x}px;top:${y}px` }, caixa, el("span", {}, rotulo)));
    }
    const stats = el("p", { class: "inv-stats" },
      el("span", {}, "Vida ", el("b", {}, String(d.vida))), el("span", {}, "Comida ", el("b", {}, String(d.comida))),
      el("span", {}, "Água ", el("b", {}, String(d.agua))), el("span", {}, "Bolso ", el("b", {}, fmtR(d.bolso))),
      el("span", {}, "Banco ", el("b", {}, fmtR(d.banco))), el("span", { class: "fraco" }, "posição " + d.pos));
    M.replaceChildren(grades, el("div", { class: "inv-centro" }, el("h2", {}, d.nome, " ", el("small", { class: "inv-online" }, INV.offline ? "saiu" : "● online")), boneco, stats));
  }

  function desenharInvAcoes() {
    const A = $("#inv-acoes");
    if (!A) return;
    const abas = [["retirar", "Retirar"], ["dar", "Item"], ["veiculo", "Veículo"], ["kit", "Kit"], ["dinheiro", "Dinheiro"]];
    const seg = el("div", { class: "adm-seg inv-seg" }, abas.map(([k, n]) => el("button", { class: INV.acao === k ? "ativa" : "", onclick: () => { INV.acao = k; desenharInvAcoes(); } },
      n, k === "retirar" && INV.ret.length ? ` (${INV.ret.length})` : "")));
    const corpo = { retirar: abaRetirar, dar: abaDarItem, veiculo: abaVeiculo, kit: abaKit, dinheiro: abaDinheiro }[INV.acao]();
    A.replaceChildren(seg, ...(INV.sel ? [corpo] : [vazio("Escolha um jogador primeiro.")]));
  }
  async function esperarResultado(pedido) {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      try {
        const r = await api("/api/admin/inventario/resultado?pedido=" + encodeURIComponent(pedido));
        if (!r.esperando) return r;
      } catch { /* tenta de novo */ }
    }
    return { ok: false, texto: "o servidor não respondeu (está ligado?)" };
  }
  async function mandarAcao(acao, dadosAcao, botao) {
    if (botao) botao.disabled = true;
    try {
      const r = await post("/api/admin/inventario", { acao, steam: INV.sel, dados: dadosAcao });
      const res = await esperarResultado(r.pedido);
      aviso((res.ok ? "Feito: " : "Não deu: ") + res.texto, !res.ok);
      carregarInventario();
      return res.ok;
    } catch (e) { aviso("Erro: " + e.message, true); return false; }
    finally { if (botao) botao.disabled = false; }
  }
  function abaRetirar() {
    const caixa = el("div", { class: "inv-retirada" });
    alvoDeSoltar(caixa, (k) => {
      const info = INV.arrastavelInfo;
      if (k && info) mandarPraRetirada(k, info);
    });
    if (!INV.ret.length) caixa.append(el("p", { class: "inv-dica" }, "Arraste os itens do boneco ou da mochila pra cá (ou clique neles)."));
    for (const r of INV.ret) caixa.append(el("button", { class: "inv-ret-item", title: "Clique pra devolver", onclick: () => devolver(r.chave) },
      fotoItem(r.id), el("span", {}, r.nome), el("small", {}, r.onde + " ✕")));
    const temMochila = INV.ret.some((r) => /^r,(mochila|colete|camisa|calca),/.test(r.chave));
    const botao = el("button", { class: "botao perigo", disabled: !INV.ret.length }, `Retirar ${INV.ret.length} ${INV.ret.length === 1 ? "item" : "itens"}`);
    botao.addEventListener("click", async () => {
      if (!confirm(`Retirar ${INV.ret.length} item(ns) de ${INV.nomeSel}? Some do inventário dele na hora.`)) return;
      // roupas por último (o plugin também ordena), pra tirar o que está dentro antes
      const dadosRet = INV.ret.map((r) => r.chave).join(";");
      if (await mandarAcao("retirar", dadosRet, botao)) INV.ret = [];
      desenharInvMeio(); desenharInvAcoes();
    });
    return el("div", { class: "inv-aba" }, caixa,
      temMochila ? el("p", { class: "inv-alerta" }, "Tirar mochila, colete, camisa ou calça: o que estiver dentro e não estiver na caixa cai no chão do lado dele.") : null,
      botao, INV.ret.length ? el("button", { class: "botao fantasma pequeno", onclick: () => { INV.ret = []; desenharInvMeio(); desenharInvAcoes(); } }, "Devolver tudo") : null);
  }
  async function carregarCatalogo() {
    if (INV.cat) return INV.cat;
    try { INV.cat = await api("/api/admin/inventario/catalogo"); } catch (e) { aviso("Erro: " + e.message, true); INV.cat = { itens: [], veiculos: [] }; }
    return INV.cat;
  }
  function filtrar(lista, busca) {
    const b = busca.trim().toLowerCase();
    if (!b) return lista;
    return lista.filter((x) => (x.nome || "").toLowerCase().includes(b) || String(x.id) === b || String(x.id).startsWith(b));
  }
  const TIPOS_ITEM = { GUN: "Arma", MELEE: "Corpo a corpo", MAGAZINE: "Munição", SIGHT: "Mira", BARREL: "Cano", GRIP: "Empunhadura", TACTICAL: "Tático",
    FOOD: "Comida", WATER: "Bebida", MEDICAL: "Médico", SHIRT: "Camisa", PANTS: "Calça", HAT: "Chapéu", VEST: "Colete", BACKPACK: "Mochila",
    MASK: "Máscara", GLASSES: "Óculos", THROWABLE: "Granada", BARRICADE: "Construção", STRUCTURE: "Construção", SUPPLY: "Material", TOOL: "Ferramenta",
    FUEL: "Combustível", TRAP: "Armadilha", STORAGE: "Baú", GENERATOR: "Gerador" };
  function abaDarItem() {
    const caixa = el("div", { class: "inv-aba" });
    const previa = el("div", { class: "inv-previa" });
    const grade = el("div", { class: "inv-cat" });
    const busca = el("input", { type: "search", placeholder: "ex.: maple, 363, kit", value: INV.buscaItem });
    const qtd = el("input", { type: "number", min: "1", max: "100", value: "1" });
    const botao = el("button", { class: "botao", disabled: true }, "Escolha um item");
    function desenharPrevia() {
      const it = INV.catItem;
      if (!it) { previa.replaceChildren(el("p", { class: "inv-dica" }, "Clique num item pra ver antes de dar.")); botao.disabled = true; botao.textContent = "Escolha um item"; return; }
      previa.replaceChildren(el("span", { class: "inv-previa-foto" }, fotoItem(it.id)),
        el("div", {}, el("b", {}, it.nome), el("small", {}, `ID ${it.id} · ${TIPOS_ITEM[it.tipo] || it.tipo}`), el("small", {}, `ocupa ${it.w}×${it.h} slots`)));
      botao.disabled = false; botao.textContent = "Dar " + it.nome;
    }
    function desenharGrade() {
      const l = filtrar(INV.cat ? INV.cat.itens : [], INV.buscaItem).slice(0, 60);
      grade.replaceChildren(...(INV.cat ? (l.length ? l.map((it) => el("button", { class: "inv-cat-item" + (INV.catItem && INV.catItem.id === it.id ? " ativa" : ""), title: `${it.nome} (ID ${it.id})`,
        onclick: () => { INV.catItem = it; desenharPrevia(); desenharGrade(); } }, fotoItem(it.id), el("span", {}, it.nome))) : [vazio("Nenhum item com esse nome.")]) : [vazio("Carregando a lista de itens…")]));
    }
    busca.addEventListener("input", () => { INV.buscaItem = busca.value; desenharGrade(); });
    botao.addEventListener("click", async () => {
      const it = INV.catItem, n = Math.max(1, Math.min(100, Number(qtd.value) || 1));
      if (!it || !confirm(`Dar ${n}x ${it.nome} pra ${INV.nomeSel}?`)) return;
      await mandarAcao("dar", `${it.id},${n}`, botao);
    });
    desenharPrevia(); desenharGrade();
    if (!INV.cat) carregarCatalogo().then(() => { if (INV.acao === "dar") desenharGrade(); });
    caixa.append(previa, el("label", { class: "adm-campo" }, "Buscar item (nome ou ID)", busca), grade,
      el("div", { class: "inv-linha" }, el("label", { class: "adm-campo inv-qtd-campo" }, "Qtd.", qtd), botao));
    return caixa;
  }
  function abaVeiculo() {
    const caixa = el("div", { class: "inv-aba" });
    const lista = el("div", { class: "inv-veics" });
    const busca = el("input", { type: "search", placeholder: "Buscar veículo (nome ou ID)", value: INV.buscaVeic, "aria-label": "Buscar veículo" });
    const botao = el("button", { class: "botao", disabled: !INV.catVeic }, INV.catVeic ? "Dar " + INV.catVeic.nome : "Escolha um veículo");
    const nomeTipo = { PLANE: "avião", HELICOPTER: "helicóptero", BOAT: "barco", CAR: "carro", TRAIN: "trem", BLIMP: "dirigível" };
    function desenharLista() {
      const l = filtrar(INV.cat ? INV.cat.veiculos : [], INV.buscaVeic).slice(0, 60);
      lista.replaceChildren(...(INV.cat ? (l.length ? l.map((v) => el("button", { class: "inv-veic" + (INV.catVeic && INV.catVeic.id === v.id ? " ativa" : ""),
        onclick: () => { INV.catVeic = v; botao.disabled = false; botao.textContent = "Dar " + v.nome; desenharLista(); } },
        fotoVeiculo(v), el("b", {}, v.nome), el("small", {}, `ID ${v.id} · ${nomeTipo[v.tipo] || (v.tipo || "").toLowerCase()}`))) : [vazio("Nenhum veículo com esse nome.")]) : [vazio("Carregando…")]));
    }
    busca.addEventListener("input", () => { INV.buscaVeic = busca.value; desenharLista(); });
    botao.addEventListener("click", async () => {
      const v = INV.catVeic;
      if (!v || !confirm(`Dar ${v.nome} pra ${INV.nomeSel}? Nasce do lado dele, trancado no nome dele.`)) return;
      await mandarAcao("veiculo", String(v.id), botao);
    });
    desenharLista();
    if (!INV.cat) carregarCatalogo().then(() => { if (INV.acao === "veiculo") desenharLista(); });
    caixa.append(busca, lista, el("p", { class: "inv-dica" }, "Nasce do lado dele, já trancado no nome dele."), botao);
    return caixa;
  }
  function abaKit() {
    const caixa = el("div", { class: "inv-aba" });
    const lista = el("div", { class: "inv-kits" });
    const botao = el("button", { class: "botao", disabled: !INV.catKit }, INV.catKit ? "Dar o kit " + INV.catKit.nome : "Escolha um kit");
    function desenharLista() {
      const l = INV.cat ? INV.cat.kits || [] : [];
      lista.replaceChildren(...(INV.cat ? (l.length ? l.map((k) => el("button", { class: "inv-kit" + (INV.catKit && INV.catKit.nome === k.nome ? " ativa" : ""),
        onclick: () => { INV.catKit = k; botao.disabled = false; botao.textContent = "Dar o kit " + k.nome; desenharLista(); } },
        el("b", {}, k.nome), k.descricao ? el("small", {}, k.descricao) : null,
        el("span", { class: "inv-kit-itens" }, k.itens.slice(0, 12).map((i) => el("span", { class: "inv-kit-item", title: `${i.qtd}x ${i.nome} (ID ${i.id})` }, fotoItem(i.id), i.qtd > 1 ? el("em", {}, "x" + i.qtd) : null))),
        k.itens.length > 12 ? el("small", {}, `+${k.itens.length - 12} itens`) : null)) : [vazio("Nenhum kit no servidor.")]) : [vazio("Carregando…")]));
    }
    botao.addEventListener("click", async () => {
      const k = INV.catKit;
      if (!k || !confirm(`Dar o kit ${k.nome} pra ${INV.nomeSel}? Não conta a espera do kit.`)) return;
      await mandarAcao("kit", k.nome, botao);
    });
    desenharLista();
    if (!INV.cat) carregarCatalogo().then(() => { if (INV.acao === "kit") desenharLista(); });
    caixa.append(lista, el("p", { class: "inv-dica" }, "Se não couber tudo, ele pega o resto com /kit nome."), botao);
    return caixa;
  }
  function desenharDinheiroValores() {
    const d = INV.dados;
    const b = $("#inv-din-bolso"), c = $("#inv-din-banco");
    if (b) b.textContent = d ? fmtR(d.bolso) : "…";
    if (c) c.textContent = d ? fmtR(d.banco) : "…";
  }
  function abaDinheiro() {
    const valor = el("input", { type: "number", min: "1", step: "1", value: "500" });
    const ir = (onde, sinal, rotulo) => {
      const b = el("button", { class: sinal < 0 ? "botao perigo" : "botao fantasma" }, rotulo);
      b.addEventListener("click", async () => {
        const v = Math.floor(Number(valor.value) || 0);
        if (v <= 0) { aviso("Coloque um valor.", true); return; }
        if (!confirm(`${rotulo}: ${fmtR(v)} de ${INV.nomeSel}?`)) return;
        await mandarAcao("dinheiro", `${onde},${sinal * v}`, b);
      });
      return b;
    };
    const caixa = el("div", { class: "inv-aba" },
      el("div", { class: "inv-din" }, el("span", {}, "Bolso (notas)"), el("b", { id: "inv-din-bolso" }, "…")),
      el("div", { class: "inv-din" }, el("span", {}, "Banco"), el("b", { id: "inv-din-banco" }, "…")),
      el("label", { class: "adm-campo" }, "Valor", valor),
      el("div", { class: "inv-duas" }, ir("bolso", -1, "Tirar do bolso"), ir("banco", -1, "Tirar do banco")),
      el("div", { class: "inv-duas" }, ir("bolso", 1, "Dar no bolso"), ir("banco", 1, "Dar no banco")),
      el("p", { class: "inv-dica" }, "Do bolso some com as notas e o jogo devolve o troco. Se ele tiver menos, tira só o que tem."));
    setTimeout(desenharDinheiroValores, 0);
    return caixa;
  }
  function abrirInventario() {
    if (!INV.montado) montarInventario();
    desenharInvJogadores(); desenharInvMeio(); desenharInvAcoes();
    cicloInventario();
    if (INV.sel) carregarInventario();
  }

  // ---------------- navegação e carga ----------------
  function abrir(nova) {
    aba = nova;
    if (location.hash.slice(1) !== aba) history.replaceState(null, "", "#" + aba);
    $$("#abas button").forEach((x) => x.classList.toggle("ativa", x.dataset.aba === aba));
    const [t, s] = titulos[aba] || [aba, ""];
    $("#titulo").textContent = t; $("#subtitulo").textContent = s;
    const ehLista = ["banidos", "suspeitos", "reports", "jogadores"].includes(aba);
    $$("[data-painel]").forEach((p) => { p.hidden = !(p.dataset.painel === aba || (ehLista && p.dataset.painel === "lista")); });
    desenhar();
    if (aba === "logs") carregarLog();
    if (aba === "jogadores") carregarJogadores();
    if (aba === "faccoes") carregarFaccoes();
    if (aba === "economia") carregarEconomia();
    if (aba === "estatisticas") carregarEstatisticas();
    if (aba === "vendas") carregarVendas();
    if (aba === "servidor") carregarConfigJogo();
    if (aba === "lootEventos") carregarLootEventos();
    if (aba === "inventario") abrirInventario();
    if (aba === "mensagens" || aba === "wipe" || aba === "dashboard") carregarPainel();
  }
  function desenhar() {
    $("#n-banidos").textContent = dados.banidos.length || "";
    $("#n-suspeitos").textContent = dados.suspeitos.length || "";
    $("#n-reports").textContent = dados.reports.length || "";
    $("#n-jogadores").textContent = painel ? painel.contagem.jogadores || "" : "";
    if (aba === "dashboard") desenharDashboard();
    if (aba === "wipe") desenharWipe();
    if (aba === "mensagens" && painel) { preencherCanais($("#msg-canal"), (painel.canaisBot || {}).anuncios); previa(); }
    if (aba === "staff") desenharStaff();
    if (aba === "jogadores") desenharJogadores();
    if (aba === "faccoes") desenharFaccoes();
    if (aba === "economia") desenharEconomia();
    if (aba === "lootEventos") desenharLootEventos();
    const f = { banidos: cardBanido, suspeitos: cardSuspeito, reports: cardReport }[aba];
    if (f) {
      const itens = dados[aba].filter(filtro);
      $("#lista").replaceChildren(...(itens.length ? itens.map(f) : [vazio("Nada aqui por enquanto.")]));
    }
  }
  function pilulas() {
    const st = (painel && painel.status) || {};
    const s = $("#pilula-servidor"), b = $("#pilula-bot");
    s.className = "adm-pilula " + (st.online ? "on" : "off");
    s.textContent = st.online ? `Servidor ${(st.jogadores || []).length}/${st.max}` : "Servidor offline";
    b.className = "adm-pilula " + (painel && painel.botOnline ? "on" : "off");
    b.textContent = painel && painel.botOnline ? "Bot Discord" : "Bot offline";
  }
  async function carregarPainel() {
    try { painel = await api("/api/admin/painel"); pilulas(); desenhar(); }
    catch (e) { aviso("Erro ao carregar o painel: " + e.message, true); }
  }
  async function carregarListas() {
    try {
      const [b, s, r] = await Promise.all([api("/api/admin/banidos"), api("/api/admin/suspeitos"), api("/api/admin/reports")]);
      Object.assign(dados, { banidos: b, suspeitos: s, reports: r });
      if (eu.dono) staff = await api("/api/admin/staff");
      desenhar();
    } catch (e) { aviso("Erro ao carregar: " + e.message, true); }
  }
  async function carregarJogadores() {
    try { jogadores = await api("/api/admin/jogadores"); if (aba === "jogadores") desenharJogadores(); }
    catch (e) { aviso("Erro: " + e.message, true); }
  }
  let linhasLog = [];
  function desenharLog() {
    const f = ($("#log-filtro").value || "").trim().toLowerCase();
    const l = f ? linhasLog.filter((x) => x.toLowerCase().includes(f)) : linhasLog;
    $("#log-texto").textContent = l.join("\n") || (f ? "Nada com esse filtro." : "Vazio.");
  }
  async function carregarLog() {
    try { linhasLog = await api("/api/admin/log?q=" + log); desenharLog(); }
    catch (e) { linhasLog = []; $("#log-texto").textContent = "Erro: " + e.message; }
  }
  async function comecarEvento() {
    if (!confirm("Começar um evento de clima agora? O jogo avisa no chat e em 1 minuto começa o clima e cai o baú do evento com zumbis.")) return;
    try { await post("/api/admin/evento", {}); aviso("Evento marcado. Começa em 1 minuto."); }
    catch (e) { aviso("Erro: " + e.message, true); }
  }

  $$("[data-i]").forEach((i) => i.append(icone(i.dataset.i)));
  $$("#abas button").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.aba === "entradas") {
      log = "entradas";
      $$("#sub-logs button").forEach((x) => x.classList.toggle("ativa", x.dataset.log === "entradas"));
      abrir("logs");
      $$("#abas button").forEach((x) => x.classList.toggle("ativa", x === b));
      return;
    }
    abrir(b.dataset.aba);
  }));
  $$("#sub-logs button").forEach((b) => b.addEventListener("click", () => {
    $$("#sub-logs button").forEach((x) => x.classList.toggle("ativa", x === b));
    log = b.dataset.log; carregarLog();
  }));
  $("#busca").addEventListener("input", desenhar);
  $("#log-filtro").addEventListener("input", desenharLog);
  $("#zoom").addEventListener("click", () => { $("#zoom").hidden = true; });
  $("#form-banir").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    if (!confirm(`Banir ${f.get("steam")}?`)) return;
    if (await acao("banir", f.get("steam"), f.get("horas"), f.get("motivo"))) ev.target.reset();
  });

  (async function iniciar() {
    eu = await api("/api/admin/eu").catch(() => ({}));
    if (!eu.staff) {
      $("#fora").hidden = false;
      $("#naostaff").hidden = !eu.steam;
      return;
    }
    $("#quem").replaceChildren(el("b", {}, eu.nome || eu.steam), el("span", { class: "fraco" }, eu.dono ? "dono" : eu.ban ? "staff" : "staff (sem ban)"), el("a", { href: "/sair" }, "sair"));
    $$("#abas button[data-precisa]").forEach((b) => { b.hidden = !eu[b.dataset.precisa]; });
    $("#dentro").hidden = false;
    prepararMensagens();
    prepararWipe();
    prepararDesempenho();
    carregarMaquina();
    setInterval(() => { if (aba === "dashboard" && !document.hidden) carregarMaquina(); }, 2000);
    const inicial = (location.hash || "").slice(1);
    abrir(titulos[inicial] ? inicial : "dashboard");
    window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (titulos[h] && h !== aba) abrir(h); });
    carregarListas();
    setInterval(carregarListas, 30000);
    setInterval(() => { if (["dashboard", "wipe"].includes(aba) && !document.hidden) carregarPainel(); }, 20000);
  })();
})();
