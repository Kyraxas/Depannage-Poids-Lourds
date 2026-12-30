// Dépannage Poids Lourds : le lanceur Windows.
// Il ouvre le jeu dans sa propre fenêtre et va chercher les mises à jour sur GitHub : celles du jeu, et les siennes.
// Le jeu n'est servi qu'à ce PC (127.0.0.1). Chaque fichier reçu est vérifié avant de servir.
package main

import (
	"archive/zip"
	"bytes"
	"context"
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"mime"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// Le code du jeu est dans l'exe ; les photos et les modèles (jeu/m, 150 Mo) se téléchargent une fois, au premier démarrage.
//
//go:embed jeu/*.*
var embarque embed.FS

//go:embed version.json
var versionEmbarquee []byte

const signature = "depannage-poids-lourds"
const argSuite = "--suite"

var source = "https://raw.githubusercontent.com/Kyraxas/Depannage-Poids-Lourds/main/"

type fichier struct {
	Nom    string `json:"nom"`
	Sha256 string `json:"sha256"`
	Taille int64  `json:"taille"`
}

// Le programme lui-même : build augmente seulement quand le lanceur change.
type programme struct {
	Build  int    `json:"build"`
	Sha256 string `json:"sha256"` // empreinte du zip
	Taille int64  `json:"taille"`
}
type version struct {
	Numero int       `json:"numero"`
	Nom    string    `json:"version"`
	Date   string    `json:"date"`
	Notes  []string  `json:"notes"`
	Web    []fichier `json:"web"`
	Exe    programme `json:"exe"`
}
type etat struct {
	Phase   string   `json:"phase"` // cherche, charge, pret, horsligne, erreur
	Version string   `json:"version"`
	Notes   []string `json:"notes"`
	Pct     int      `json:"pct"`
	Mo      string   `json:"mo"`
	Avant   string   `json:"avant,omitempty"`
	Lanceur bool     `json:"lanceur"` // le programme vient d'être remplacé, il servira au prochain démarrage
	Build   int      `json:"build"`
	Relance bool     `json:"relance"` // le nouveau lanceur prend la suite tout de suite
	Coince  bool     `json:"coince"`  // une mise à jour du lanceur existe, mais ce dossier ne permet pas de le remplacer
	Manque  bool     `json:"manque"`  // des fichiers du jeu ne sont pas encore là : impossible de jouer avant
	Page    string   `json:"page"`    // empreinte de l'écran du lanceur : s'il change, il se recharge
}

type jeu struct {
	mu      sync.RWMutex
	dossier string            // fichiers téléchargés, rangés par empreinte
	table   map[string]string // nom -> empreinte, pour la version en cours
	base    map[string]string // nom -> empreinte, pour la version embarquée
	v       version
	e       etat
	vu      time.Time  // dernier signe de vie de la fenêtre
	page    bool       // la fenêtre a affiché sa première page
	parti   bool       // la partie est lancée : on ne change plus les fichiers sous ses pieds
	build   int        // numéro de ce lanceur
	suite   bool       // ouvert par l'ancien lanceur, qui vient de se remplacer
	enCours sync.Mutex // une seule recherche à la fois
	quitter func()
}

func (j *jeu) prendre(v version) {
	t := make(map[string]string, len(v.Web))
	for _, f := range v.Web {
		t[f.Nom] = f.Sha256
	}
	j.mu.Lock()
	j.v, j.table = v, t
	j.e.Version, j.e.Notes, j.e.Page = v.Nom, v.Notes, t["lanceur.html"]+t["couverture.jpg"]
	j.mu.Unlock()
}
func (j *jeu) noter(f func(*etat)) { j.mu.Lock(); f(&j.e); j.mu.Unlock() }

func nomSur(n string) bool {
	return n != "" && fs.ValidPath(n) && !strings.ContainsAny(n, `\:`)
}
func empreinteSure(h string) bool {
	if len(h) != 64 {
		return false
	}
	_, err := hex.DecodeString(h)
	return err == nil
}
func (v version) valide() bool {
	if v.Numero < 1 || len(v.Web) == 0 || len(v.Web) > 2000 {
		return false
	}
	index := false
	for _, f := range v.Web {
		if !nomSur(f.Nom) || !empreinteSure(f.Sha256) || f.Taille < 0 || f.Taille > 95<<20 {
			return false
		}
		index = index || f.Nom == "index.html"
	}
	return index
}
func empreinte(b []byte) string { h := sha256.Sum256(b); return hex.EncodeToString(h[:]) }

/* Lit un fichier du jeu : dans l'exe s'il n'a pas changé, sinon dans le dossier des mises à jour. */
func (j *jeu) lire(nom string) ([]byte, bool) {
	j.mu.RLock()
	h, ok := j.table[nom]
	b := j.base[nom]
	j.mu.RUnlock()
	if !ok {
		return nil, false
	}
	if h == b {
		d, err := embarque.ReadFile("jeu/" + nom)
		return d, err == nil
	}
	d, err := os.ReadFile(filepath.Join(j.dossier, h))
	return d, err == nil
}
func (j *jeu) present(f fichier) bool {
	if j.base[f.Nom] == f.Sha256 {
		return true
	}
	d, err := os.ReadFile(filepath.Join(j.dossier, f.Sha256))
	return err == nil && empreinte(d) == f.Sha256
}
func (j *jeu) complet(v version) bool {
	for _, f := range v.Web {
		if !j.present(f) {
			return false
		}
	}
	return true
}
func ecrire(chemin string, d []byte) error {
	t := chemin + ".tmp"
	if err := os.WriteFile(t, d, 0o644); err != nil {
		return err
	}
	return os.Rename(t, chemin)
}

func telecharger(ctx context.Context, c *http.Client, u string, max int64, vu func(int)) ([]byte, error) {
	q, err := http.NewRequestWithContext(ctx, "GET", u, nil)
	if err != nil {
		return nil, err
	}
	r, err := c.Do(q)
	if err != nil {
		return nil, err
	}
	defer r.Body.Close()
	if r.StatusCode != 200 {
		return nil, fmt.Errorf("réponse %d", r.StatusCode)
	}
	var out []byte
	buf := make([]byte, 64<<10)
	for {
		n, err := r.Body.Read(buf)
		out = append(out, buf[:n]...)
		if int64(len(out)) > max {
			return nil, fmt.Errorf("fichier trop gros")
		}
		if vu != nil && n > 0 {
			vu(n)
		}
		if err == io.EOF {
			return out, nil
		}
		if err != nil {
			return nil, err
		}
	}
}

func (j *jeu) mettreAJour() {
	if !j.enCours.TryLock() {
		return
	}
	defer j.enCours.Unlock()
	j.mu.RLock()
	moiV := j.v
	j.mu.RUnlock()
	manque := !j.complet(moiV)
	j.noter(func(e *etat) { e.Phase, e.Pct, e.Manque = "cherche", 0, manque })
	fin := func(p string) {
		if manque && p != "pret" {
			p = "manque"
		}
		j.noter(func(e *etat) { e.Phase = p })
	}
	ctx, stop := context.WithTimeout(context.Background(), 8*time.Second)
	defer stop()
	c := &http.Client{}
	d, err := telecharger(ctx, c, source+"version.json?t="+fmt.Sprint(time.Now().Unix()), 4<<20, nil)
	if err != nil {
		fin("horsligne")
		return
	}
	var n version
	if json.Unmarshal(d, &n) != nil || !n.valide() {
		fin("erreur")
		return
	}
	j.mu.RLock()
	ici, avant, notes := j.v.Numero, j.v.Nom, j.v.Notes
	j.mu.RUnlock()
	web := n.Numero > ici || manque && n.Numero == ici
	if manque && n.Numero < ici { // GitHub n'a pas encore cette version : on complète celle du programme
		web, n.Web, n.Numero, n.Nom, n.Notes = true, moiV.Web, moiV.Numero, moiV.Nom, moiV.Notes
		d, _ = json.Marshal(moiV)
	}
	moi, remplacable := monFichier()
	exe := n.Exe.Build > j.build && empreinteSure(n.Exe.Sha256) && n.Exe.Taille > 0 && n.Exe.Taille < 300<<20 && !j.suite // jamais deux fois de suite
	if exe && !remplacable {
		exe = false
		j.noter(func(e *etat) { e.Coince = true })
	}
	if !web && !exe {
		fin("pret")
		return
	}
	var liste []fichier
	var total, recu int64
	if web {
		for _, f := range n.Web {
			if !j.present(f) {
				liste = append(liste, f)
				total += f.Taille
			}
		}
	}
	if exe {
		total += n.Exe.Taille
	}
	j.noter(func(e *etat) {
		e.Phase, e.Version, e.Notes, e.Pct = "charge", n.Nom, n.Notes, 0
		e.Mo = strings.Replace(fmt.Sprintf("%.1f", float64(total)/1e6), ".", ",", 1)
	})
	var verrou sync.Mutex
	vu := func(k int) {
		verrou.Lock()
		recu += int64(k)
		p := 0
		if total > 0 {
			p = int(recu * 100 / total)
		}
		verrou.Unlock()
		j.noter(func(e *etat) { e.Pct = max(e.Pct, min(p, 99)) })
	}
	if web {
		rate := func() {
			if manque {
				fin("manque")
				return
			}
			j.noter(func(e *etat) { e.Phase, e.Version, e.Notes = "erreur", avant, notes })
		}
		if !j.recevoir(c, liste, vu) || ecrire(filepath.Join(j.dossier, "version.json"), d) != nil {
			rate()
			return
		}
		if j.adopter(n) { // sinon la partie a déjà commencé : la nouvelle version servira au prochain démarrage
			j.menage(n)
		}
		manque = false
		j.noter(func(e *etat) { e.Manque = false })
	}
	change := false
	if exe {
		cx, arret := context.WithTimeout(context.Background(), 20*time.Minute)
		b, err := telecharger(cx, c, source+"Depannage-Poids-Lourds-Windows.zip?v="+n.Exe.Sha256[:12], n.Exe.Taille+1, vu)
		arret()
		if err == nil && empreinte(b) == n.Exe.Sha256 {
			if p, err := extraire(b); err == nil {
				change = remplacer(moi, p) == nil
			}
		}
	}
	if change && j.relancer(moi) {
		return
	}
	j.noter(func(e *etat) {
		e.Phase, e.Pct, e.Lanceur = "pret", 100, change
		if web && n.Nom != avant {
			e.Avant = avant
		}
	})
}

/* Télécharge plusieurs fichiers à la fois. Ce qui est déjà arrivé reste sur le disque : après une coupure, on reprend où on en était. */
func (j *jeu) recevoir(c *http.Client, liste []fichier, vu func(int)) bool {
	file := make(chan fichier)
	var w sync.WaitGroup
	var mu sync.Mutex
	bon := true
	for k := 0; k < 5; k++ {
		w.Add(1)
		go func() {
			defer w.Done()
			for f := range file {
				mu.Lock()
				ok := bon
				mu.Unlock()
				if !ok {
					continue
				}
				seg := strings.Split(f.Nom, "/")
				for i := range seg {
					seg[i] = url.PathEscape(seg[i])
				}
				ok = false
				for essai := 0; essai < 3 && !ok; essai++ {
					cx, arret := context.WithTimeout(context.Background(), 15*time.Minute)
					b, err := telecharger(cx, c, source+"jeu/"+strings.Join(seg, "/")+"?v="+f.Sha256[:12], f.Taille+1, nil)
					arret()
					ok = err == nil && empreinte(b) == f.Sha256 && ecrire(filepath.Join(j.dossier, f.Sha256), b) == nil
					if !ok {
						time.Sleep(time.Duration(essai+1) * 700 * time.Millisecond)
					}
				}
				if ok {
					vu(int(f.Taille))
					continue
				}
				mu.Lock()
				bon = false
				mu.Unlock()
			}
		}()
	}
	for _, f := range liste {
		file <- f
	}
	close(file)
	w.Wait()
	return bon
}

/* Passe à la nouvelle version, sauf si la partie est déjà lancée. */
func (j *jeu) adopter(n version) bool {
	j.mu.RLock()
	parti := j.parti
	j.mu.RUnlock()
	if parti {
		return false
	}
	j.prendre(n)
	return true
}

/* ---------- Le lanceur se remplace lui-même ---------- */

/* Ouvre le nouveau lanceur et lui laisse la place. Si la partie est déjà lancée, il attendra le prochain démarrage. */
func (j *jeu) relancer(moi string) bool {
	j.mu.Lock()
	if j.parti {
		j.mu.Unlock()
		return false
	}
	j.e.Pct, j.e.Relance = 100, true
	j.mu.Unlock()
	c := exec.Command(moi, argSuite)
	c.Dir = filepath.Dir(moi)
	if c.Start() != nil {
		j.noter(func(e *etat) { e.Relance = false })
		return false
	}
	time.Sleep(900 * time.Millisecond) // le temps de lire le message
	j.quitter()
	return true
}

/* Où est ce programme, et a-t-on le droit de le remplacer ? Pas s'il a été ouvert depuis l'intérieur du zip. */
func monFichier() (string, bool) {
	p, err := os.Executable()
	if err != nil {
		return "", false
	}
	if q, err := filepath.EvalSymlinks(p); err == nil {
		p = q
	}
	if t, err := filepath.EvalSymlinks(os.TempDir()); err == nil && strings.HasPrefix(strings.ToLower(p), strings.ToLower(t)+string(filepath.Separator)) {
		return p, false
	}
	f, err := os.CreateTemp(filepath.Dir(p), ".essai-*")
	if err != nil {
		return p, false
	}
	f.Close()
	os.Remove(f.Name())
	return p, true
}

/* Le programme rangé dans le zip. */
func extraire(b []byte) ([]byte, error) {
	z, err := zip.NewReader(bytes.NewReader(b), int64(len(b)))
	if err != nil {
		return nil, err
	}
	for _, f := range z.File {
		if path.Ext(f.Name) != ".exe" || f.UncompressedSize64 > 400<<20 {
			continue
		}
		r, err := f.Open()
		if err != nil {
			return nil, err
		}
		defer r.Close()
		d, err := io.ReadAll(io.LimitReader(r, 400<<20))
		if err != nil {
			return nil, err
		}
		if len(d) < 1<<20 || d[0] != 'M' || d[1] != 'Z' {
			return nil, fmt.Errorf("programme abîmé")
		}
		return d, nil
	}
	return nil, fmt.Errorf("pas de programme dans le zip")
}

/* Windows laisse renommer un programme ouvert, mais pas l'effacer : l'ancien est mis de côté, puis jeté au prochain démarrage. */
func remplacer(moi string, d []byte) error {
	neuf, ancien := moi+".nouveau", moi+".ancien"
	if err := os.WriteFile(neuf, d, 0o755); err != nil {
		os.Remove(neuf)
		return err
	}
	os.Remove(ancien)
	if err := os.Rename(moi, ancien); err != nil {
		os.Remove(neuf)
		return err
	}
	if err := os.Rename(neuf, moi); err != nil {
		os.Rename(ancien, moi)
		os.Remove(neuf)
		return err
	}
	return nil
}
func jeterAncien() {
	p, err := os.Executable()
	if err != nil {
		return
	}
	for i := 0; i < 40; i++ {
		if err := os.Remove(p + ".ancien"); err == nil || os.IsNotExist(err) {
			return
		}
		time.Sleep(time.Second)
	}
}

/* On jette les fichiers des anciennes versions. */
func (j *jeu) menage(v version) {
	garde := map[string]bool{"version.json": true}
	for _, f := range v.Web {
		garde[f.Sha256] = true
	}
	l, _ := os.ReadDir(j.dossier)
	for _, f := range l {
		if !f.IsDir() && !garde[f.Name()] {
			os.Remove(filepath.Join(j.dossier, f.Name()))
		}
	}
}

func (j *jeu) servir(port string, quitter func()) http.Handler {
	hote := "127.0.0.1:" + port
	types := map[string]string{".js": "text/javascript; charset=utf-8", ".html": "text/html; charset=utf-8", ".ogg": "audio/ogg", ".woff2": "font/woff2", ".jpg": "image/jpeg"}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != hote { // personne d'autre que notre fenêtre
			http.Error(w, "refusé", http.StatusForbidden)
			return
		}
		j.mu.Lock()
		j.vu = time.Now()
		j.mu.Unlock()
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Jeu", signature)
		switch r.URL.Path {
		case "/_/quitter":
			if r.Method != "POST" || r.Header.Get("Origin") != "http://"+hote {
				http.Error(w, "refusé", http.StatusForbidden)
				return
			}
			w.WriteHeader(http.StatusNoContent)
			go func() { time.Sleep(150 * time.Millisecond); quitter() }()
			return
		case "/_/reessayer":
			if r.Method != "POST" || r.Header.Get("Origin") != "http://"+hote {
				http.Error(w, "refusé", http.StatusForbidden)
				return
			}
			w.WriteHeader(http.StatusNoContent)
			go j.mettreAJour()
			return
		case "/_/parties": // les parties enregistrées, une par fichier, à l'abri d'un nettoyage du navigateur
			d := filepath.Join(filepath.Dir(j.dossier), "parties")
			if r.Method == "GET" {
				t := map[string]json.RawMessage{}
				l, _ := os.ReadDir(d)
				for _, f := range l {
					if n := strings.TrimSuffix(f.Name(), ".json"); n != f.Name() && nomDePartie(n) {
						if b, err := os.ReadFile(filepath.Join(d, f.Name())); err == nil && json.Valid(b) {
							t[n] = b
						}
					}
				}
				b, _ := json.Marshal(t)
				w.Header().Set("Content-Type", "application/json")
				w.Write(b)
				return
			}
			n := r.URL.Query().Get("n")
			if (r.Method != "POST" && r.Method != "DELETE") || r.Header.Get("Origin") != "http://"+hote || !nomDePartie(n) {
				http.Error(w, "refusé", http.StatusForbidden)
				return
			}
			if r.Method == "DELETE" {
				os.Remove(filepath.Join(d, n+".json"))
				w.WriteHeader(http.StatusNoContent)
				return
			}
			b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 2<<20))
			if err != nil || !json.Valid(b) {
				http.Error(w, "illisible", http.StatusBadRequest)
				return
			}
			os.MkdirAll(d, 0o755)
			if ecrire(filepath.Join(d, n+".json"), b) != nil {
				http.Error(w, "disque", http.StatusInternalServerError)
				return
			}
			w.WriteHeader(http.StatusNoContent)
			return
		case "/etat.json":
			j.mu.RLock()
			b, _ := json.Marshal(j.e)
			j.mu.RUnlock()
			w.Header().Set("Content-Type", "application/json")
			w.Write(b)
			return
		}
		nom := strings.TrimPrefix(path.Clean("/"+r.URL.Path), "/")
		if nom == "" {
			nom = "lanceur.html"
		}
		if path.Ext(nom) == ".html" {
			j.mu.Lock()
			j.page = true
			j.parti = j.parti || nom == "index.html"
			j.mu.Unlock()
		}
		d, ok := j.lire(nom)
		if !ok {
			http.NotFound(w, r)
			return
		}
		t := types[path.Ext(nom)]
		if t == "" {
			t = mime.TypeByExtension(path.Ext(nom))
		}
		if t != "" {
			w.Header().Set("Content-Type", t)
		}
		w.Write(d)
	})
}

/* Un nom de partie : quelques lettres ou chiffres, rien d'autre. */
func nomDePartie(n string) bool {
	if n == "" || len(n) > 12 {
		return false
	}
	for _, c := range n {
		if (c < 'a' || c > 'z') && (c < '0' || c > '9') {
			return false
		}
	}
	return true
}

func (j *jeu) vivant() bool {
	j.mu.RLock()
	defer j.mu.RUnlock()
	return time.Since(j.vu) < 11*time.Second
}

/* La fenêtre a-t-elle déjà demandé une page ? */
func (j *jeu) aRepondu() bool { j.mu.RLock(); defer j.mu.RUnlock(); return j.page }

func navigateur() string {
	if n := os.Getenv("DPL_NAVIGATEUR"); n != "" {
		return n
	}
	var l []string
	for _, v := range []string{"ProgramFiles(x86)", "ProgramFiles", "LocalAppData"} {
		if d := os.Getenv(v); d != "" {
			l = append(l, filepath.Join(d, "Microsoft", "Edge", "Application", "msedge.exe"), filepath.Join(d, "Google", "Chrome", "Application", "chrome.exe"))
		}
	}
	for _, n := range l {
		if s, err := os.Stat(n); err == nil && !s.IsDir() {
			return n
		}
	}
	return ""
}

func main() {
	var v0 version
	if err := json.Unmarshal(versionEmbarquee, &v0); err != nil || !v0.valide() {
		dire("Le jeu est abîmé. Télécharge-le de nouveau sur GitHub.")
		return
	}
	racine := os.Getenv("DPL_DOSSIER")
	if racine == "" {
		d, err := os.UserCacheDir()
		if err != nil {
			d = os.TempDir()
		}
		racine = filepath.Join(d, "Depannage Poids Lourds")
	}
	if s := os.Getenv("DPL_SOURCE"); strings.HasPrefix(s, "http://127.0.0.1:") { // seulement pour les essais, sur ce PC
		source = s
	}
	go jeterAncien()
	j := &jeu{dossier: filepath.Join(racine, "maj"), base: map[string]string{}, build: v0.Exe.Build, e: etat{Phase: "cherche", Build: v0.Exe.Build}}
	j.suite = len(os.Args) > 1 && os.Args[1] == argSuite
	os.MkdirAll(j.dossier, 0o755)
	for _, f := range v0.Web { // seulement ce qui est vraiment dans l'exe
		if q, err := embarque.Open("jeu/" + f.Nom); err == nil {
			q.Close()
			j.base[f.Nom] = f.Sha256
		}
	}
	j.prendre(v0)
	if d, err := os.ReadFile(filepath.Join(j.dossier, "version.json")); err == nil {
		var v version
		if json.Unmarshal(d, &v) == nil && v.valide() && v.Numero > v0.Numero && j.complet(v) {
			j.prendre(v)
		}
	}

	// Toujours la même porte, pour que les réglages soient retrouvés à chaque démarrage.
	var ln net.Listener
	var port string
	if j.suite { // l'ancien lanceur est en train de se fermer : on attend qu'il libère la place
		for i := 0; i < 80 && ln == nil; i++ {
			if l, err := net.Listen("tcp", "127.0.0.1:47841"); err == nil {
				ln, port = l, "47841"
			} else {
				time.Sleep(250 * time.Millisecond)
			}
		}
		time.Sleep(700 * time.Millisecond) // et que son moteur d'affichage s'arrête
	}
	for _, p := range []string{"47841", "47842", "47843"} {
		if ln != nil {
			break
		}
		l, err := net.Listen("tcp", "127.0.0.1:"+p)
		if err == nil {
			ln, port = l, p
			break
		}
		c := http.Client{Timeout: time.Second}
		if r, err := c.Get("http://127.0.0.1:" + p + "/etat.json"); err == nil {
			r.Body.Close()
			if r.Header.Get("X-Jeu") == signature {
				if !devant() {
					dire("Le jeu est déjà ouvert.")
				}
				return
			}
		}
	}
	if ln == nil {
		dire("Impossible de démarrer le jeu : redémarre ton PC, puis réessaie.")
		return
	}
	ctx, quitter := context.WithCancel(context.Background())
	j.quitter = quitter
	go http.Serve(ln, j.servir(port, quitter))
	go j.mettreAJour()

	adresse := "http://127.0.0.1:" + port + "/"
	secours := func() { j.dansNavigateur(ctx, adresse, racine) }
	if !fenetre(ctx, j, adresse, racine, secours) {
		secours()
	}
}

/* Filet de sécurité : sans fenêtre à lui, le jeu s'ouvre dans Edge ou Chrome, sans barre d'adresse. */
func (j *jeu) dansNavigateur(ctx context.Context, adresse, racine string) {
	nav := navigateur()
	if nav == "" {
		dire("Il faut Microsoft Edge ou Google Chrome pour jouer. Installe l'un des deux, puis relance le jeu.")
		return
	}
	args := []string{"--app=" + adresse, "--user-data-dir=" + filepath.Join(racine, "profil"), "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-sync", "--disable-features=Translate,msEdgeSidebarV2,msHubApps", "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--force_high_performance_gpu", "--start-maximized"}
	if x := os.Getenv("DPL_ARGS"); x != "" {
		args = append(args, strings.Fields(x)...)
	}
	cmd := exec.Command(nav, args...)
	if err := cmd.Start(); err != nil {
		dire("La fenêtre du jeu n'a pas pu s'ouvrir : " + err.Error())
		return
	}
	ferme := make(chan struct{})
	go func() {
		debut := time.Now()
		cmd.Wait()
		// Il arrive que le navigateur passe la main à un autre processus : tant que la fenêtre donne signe de vie, on reste.
		for time.Since(debut) < time.Minute || j.vivant() {
			if time.Since(debut) > 12*time.Second && !j.vivant() {
				break
			}
			time.Sleep(time.Second)
		}
		close(ferme)
	}()
	select {
	case <-ctx.Done():
		arreter(cmd)
	case <-ferme:
	}
}
