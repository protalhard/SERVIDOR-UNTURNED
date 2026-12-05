package main

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// Aba "Loot dos eventos" do painel admin (só o dono): escolhe o que vem em cada caixa dos eventos.
// O site grava loot_eventos.json na pasta do plugin; o plugin (LootEventos.cs) relê quando o arquivo muda,
// então vale no próximo evento sem reiniciar. A busca de itens usa o catálogo do inventário (/api/admin/inventario/catalogo).

type itemLootEvento struct {
	ID int `json:"id"`
	Qt int `json:"qt"`
	Ch int `json:"ch"`
}

type caixaLootEvento struct {
	Modo  string           `json:"modo"`
	Itens []itemLootEvento `json:"itens"`
}

type arquivoLootEventos struct {
	Caixas     map[string]caixaLootEvento `json:"caixas"`
	Atualizado int64                      `json:"atualizado,omitempty"`
	Por        string                     `json:"por,omitempty"`
}

// caixas que o plugin conhece (os nomes "auto_..." do AirdropSorteio.cs)
var caixasLootEventos = map[string]bool{
	"auto_helicrash": true, "auto_helicrash2": true, "auto_comboio": true,
	"auto_evento": true, "auto_armas": true, "auto_equip": true,
}

var muLootEventos sync.Mutex

func arqLootEventos() string { return filepath.Join(fonte.Pasta, "loot_eventos.json") }

func lerLootEventos() arquivoLootEventos {
	var a arquivoLootEventos
	if b, err := os.ReadFile(arqLootEventos()); err == nil {
		_ = json.Unmarshal(b, &a)
	}
	if a.Caixas == nil {
		a.Caixas = map[string]caixaLootEvento{}
	}
	return a
}

func rotasLootEventos(mux *http.ServeMux) {
	mux.HandleFunc("/api/admin/lootEventos", func(w http.ResponseWriter, r *http.Request) {
		a, ok := exigirStaff(w, r)
		if !ok {
			return
		}
		if !a.Dono {
			http.Error(w, "so o dono", http.StatusForbidden)
			return
		}
		if r.Method == http.MethodGet {
			w.Header().Set("Cache-Control", "no-store")
			jsonOK(w, lerLootEventos())
			return
		}
		if r.Method != http.MethodPost || r.Header.Get("X-DZ") != "1" {
			http.Error(w, "metodo", http.StatusMethodNotAllowed)
			return
		}
		var q struct {
			Caixa string          `json:"caixa"`
			Dados caixaLootEvento `json:"dados"`
		}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64*1024)).Decode(&q); err != nil {
			http.Error(w, "pedido invalido", http.StatusBadRequest)
			return
		}
		if !caixasLootEventos[q.Caixa] {
			http.Error(w, "caixa desconhecida", http.StatusBadRequest)
			return
		}
		if q.Dados.Modo != "sorteio" && q.Dados.Modo != "fixo" && q.Dados.Modo != "junto" {
			http.Error(w, "modo invalido", http.StatusBadRequest)
			return
		}
		if len(q.Dados.Itens) > 60 {
			http.Error(w, "no maximo 60 itens por caixa", http.StatusBadRequest)
			return
		}
		limpos := []itemLootEvento{}
		for _, it := range q.Dados.Itens {
			if it.ID <= 0 || it.ID > 65535 {
				continue
			}
			it.Qt = min(max(it.Qt, 1), 100)
			if it.Ch <= 0 || it.Ch > 100 {
				it.Ch = 100
			}
			limpos = append(limpos, it)
		}
		muLootEventos.Lock()
		defer muLootEventos.Unlock()
		arq := lerLootEventos()
		arq.Caixas[q.Caixa] = caixaLootEvento{Modo: q.Dados.Modo, Itens: limpos}
		arq.Atualizado = time.Now().Unix()
		arq.Por = a.Nome
		if arq.Por == "" {
			arq.Por = a.Steam
		}
		b, _ := json.MarshalIndent(arq, "", "  ")
		tmp := arqLootEventos() + ".tmp"
		if err := os.WriteFile(tmp, b, 0o664); err != nil {
			http.Error(w, "nao consegui gravar", http.StatusInternalServerError)
			return
		}
		if err := os.Rename(tmp, arqLootEventos()); err != nil {
			http.Error(w, "nao consegui gravar", http.StatusInternalServerError)
			return
		}
		jsonOK(w, map[string]any{"ok": true, "itens": len(limpos)})
	})
}
