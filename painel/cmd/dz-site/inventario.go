package main

// Aba Inventário do painel admin: ver o inventário de quem está online, retirar itens, dar item/veículo
// e mexer no dinheiro (bolso e banco). Tudo precisa da permissão Itens (ou ser dono).
// O site não mexe no jogo: ele pede pelo admin_comandos.txt e lê o que o plugin grava
// (InventarioSite.cs): inventarios.json, inv_resultados.json e catalogo.json.

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/protalhard/servidor-unturned/painel/dados"
)

var (
	muInvVer      sync.Mutex
	invVendo      = map[string]time.Time{} // steam -> última vez que alguém abriu
	reSteamInv    = regexp.MustCompile(`^7656[0-9]{13}$`)
	reDadosRetira = regexp.MustCompile(`^((\d{1,3},\d{1,3},\d{1,3},\d{1,5})|(r,[a-z]{4,8},\d{1,5}))(;((\d{1,3},\d{1,3},\d{1,3},\d{1,5})|(r,[a-z]{4,8},\d{1,5})))*$`)
)

// marcarVendo grava inv_ver.txt com quem está sendo olhado agora (o plugin só exporta esses).
func marcarVendo(steam string) {
	muInvVer.Lock()
	defer muInvVer.Unlock()
	agora := time.Now()
	invVendo[steam] = agora
	var l []string
	for id, t := range invVendo {
		if agora.Sub(t) > 30*time.Second {
			delete(invVendo, id)
			continue
		}
		l = append(l, id)
	}
	_ = os.WriteFile(filepath.Join(fonte.Pasta, "inv_ver.txt"), []byte(strings.Join(l, "\n")+"\n"), 0o640)
}

// comandoInventario: igual ao comandoJogo, mas o texto pode ser maior (lista de itens).
func comandoInventario(acao, alvo, quem, texto string) error {
	limpa := strings.NewReplacer("\t", " ", "\n", " ", "\r", " ").Replace(strings.TrimSpace(texto))
	muComandos.Lock()
	defer muComandos.Unlock()
	f, err := os.OpenFile(filepath.Join(fonte.Pasta, "admin_comandos.txt"), os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o640)
	if err != nil {
		return err
	}
	defer f.Close()
	_, err = fmt.Fprintf(f, "%s\t%s\t%s\t0\t%s\n", acao, alvo, quem, limpa)
	return err
}

func exigirItens(w http.ResponseWriter, r *http.Request) (acessoAdmin, bool) {
	a, ok := exigirStaff(w, r)
	if !ok {
		return a, false
	}
	if !a.Itens {
		http.Error(w, "voce nao tem a permissao Itens", http.StatusForbidden)
		return a, false
	}
	return a, true
}

func rotasInventario(mux *http.ServeMux) {
	// GET ?steam=ID: inventário do jogador (o plugin atualiza a cada 2 s enquanto alguém olha)
	mux.HandleFunc("/api/admin/inventario", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodPost {
			postInventario(w, r)
			return
		}
		if _, ok := exigirItens(w, r); !ok {
			return
		}
		steam := r.URL.Query().Get("steam")
		if !reSteamInv.MatchString(steam) {
			http.Error(w, "Steam ID invalido", http.StatusBadRequest)
			return
		}
		marcarVendo(steam)
		var inv struct {
			Atualizado int64             `json:"atualizado"`
			Jogadores  []json.RawMessage `json:"jogadores"`
		}
		res := map[string]any{"online": false}
		if dados.LerJSON(filepath.Join(fonte.Pasta, "inventarios.json"), &inv) == nil {
			res["atualizado"] = inv.Atualizado
			for _, j := range inv.Jogadores {
				var id struct {
					ID string `json:"id"`
				}
				if json.Unmarshal(j, &id) == nil && id.ID == steam {
					res["jogador"] = j
					break
				}
			}
		}
		for _, j := range fonte.LerStatus().Jogadores {
			if j.ID == steam {
				res["online"] = true
			}
		}
		jsonOK(w, res)
	})

	// GET: quem está online agora (lista da esquerda)
	mux.HandleFunc("/api/admin/inventario/online", func(w http.ResponseWriter, r *http.Request) {
		if _, ok := exigirItens(w, r); !ok {
			return
		}
		st := fonte.LerStatus()
		l := st.Jogadores
		if !st.Online || l == nil {
			l = []dados.JogadorOnline{}
		}
		jsonOK(w, map[string]any{"online": st.Online, "jogadores": l})
	})

	// GET ?pedido=ID: resposta do plugin a uma ação
	mux.HandleFunc("/api/admin/inventario/resultado", func(w http.ResponseWriter, r *http.Request) {
		if _, ok := exigirItens(w, r); !ok {
			return
		}
		var m map[string]json.RawMessage
		_ = dados.LerJSON(filepath.Join(fonte.Pasta, "inv_resultados.json"), &m)
		if v, ok := m[r.URL.Query().Get("pedido")]; ok {
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write(v)
			return
		}
		jsonOK(w, map[string]any{"esperando": true})
	})

	// GET: lista de itens e veículos do servidor (o plugin grava ao ligar)
	mux.HandleFunc("/api/admin/inventario/catalogo", func(w http.ResponseWriter, r *http.Request) {
		if _, ok := exigirItens(w, r); !ok {
			return
		}
		b, err := os.ReadFile(filepath.Join(fonte.Pasta, "catalogo.json"))
		if err != nil {
			jsonOK(w, map[string]any{"itens": []any{}, "veiculos": []any{}})
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "private, max-age=300")
		_, _ = w.Write(b)
	})
}

// POST {Acao, Steam, Dados}: retirar | dar | veiculo | kit | dinheiro
func postInventario(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get("X-DZ") != "1" {
		http.Error(w, "metodo", http.StatusMethodNotAllowed)
		return
	}
	a, ok := exigirItens(w, r)
	if !ok {
		return
	}
	var q struct{ Acao, Steam, Dados string }
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16384)).Decode(&q); err != nil {
		http.Error(w, "pedido invalido", http.StatusBadRequest)
		return
	}
	if !reSteamInv.MatchString(q.Steam) {
		http.Error(w, "Steam ID invalido", http.StatusBadRequest)
		return
	}
	d := strings.TrimSpace(q.Dados)
	var acao string
	switch q.Acao {
	case "retirar":
		acao = "inv_retirar"
		if !reDadosRetira.MatchString(d) || strings.Count(d, ";") > 120 {
			http.Error(w, "lista de itens invalida", http.StatusBadRequest)
			return
		}
	case "dar":
		acao = "inv_dar"
		if !regexp.MustCompile(`^\d{1,5},\d{1,3}$`).MatchString(d) {
			http.Error(w, "item invalido", http.StatusBadRequest)
			return
		}
	case "veiculo":
		acao = "inv_veiculo"
		if !regexp.MustCompile(`^\d{1,5}$`).MatchString(d) {
			http.Error(w, "veiculo invalido", http.StatusBadRequest)
			return
		}
	case "kit":
		acao = "inv_kit"
		if !regexp.MustCompile(`^[\p{L}0-9 _.-]{1,40}$`).MatchString(d) {
			http.Error(w, "kit invalido", http.StatusBadRequest)
			return
		}
	case "dinheiro":
		acao = "inv_dinheiro"
		if !regexp.MustCompile(`^(bolso|banco),-?\d{1,9}$`).MatchString(d) {
			http.Error(w, "valor invalido", http.StatusBadRequest)
			return
		}
	default:
		http.Error(w, "acao invalida", http.StatusBadRequest)
		return
	}
	pedido := dados.NovoID()
	if err := comandoInventario(acao, q.Steam, a.Steam, pedido+"|"+d); err != nil {
		http.Error(w, "nao consegui falar com o jogo", http.StatusInternalServerError)
		return
	}
	jsonOK(w, map[string]any{"ok": true, "pedido": pedido})
}
