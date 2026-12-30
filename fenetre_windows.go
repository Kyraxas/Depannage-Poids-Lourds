package main

import (
	"context"
	"io"
	"log"
	"os"
	"path/filepath"
	"runtime"
	"sync/atomic"
	"syscall"
	"time"
	"unsafe"

	"github.com/wailsapp/go-webview2/pkg/edge"
	"github.com/wailsapp/go-webview2/webviewloader"
)

/* La fenêtre du jeu : une fenêtre Windows ordinaire, remplie par WebView2 (le moteur d'Edge, présent dans Windows 10 et 11). */

const (
	classe = "DepannagePoidsLourdsFenetre"
	titre  = "Dépannage Poids Lourds"

	wmDestroy     = 0x0002
	wmMove        = 0x0003
	wmSize        = 0x0005
	wmSetFocus    = 0x0007
	wmClose       = 0x0010
	wmMoving      = 0x0216
	wmGetMinMax   = 0x0024
	wmPleinEcran  = 0x8001
	styleNormal   = 0x00CF0000 // WS_OVERLAPPEDWINDOW
	styleVisible  = 0x10000000
	gwlStyle      = -16
	swHide        = 0
	swMaximize    = 3
	swRestore     = 9
	sizeMinimized = 1
)

var (
	user32   = syscall.NewLazyDLL("user32.dll")
	kernel32 = syscall.NewLazyDLL("kernel32.dll")
	gdi32    = syscall.NewLazyDLL("gdi32.dll")

	pRegister   = user32.NewProc("RegisterClassExW")
	pCreate     = user32.NewProc("CreateWindowExW")
	pDefProc    = user32.NewProc("DefWindowProcW")
	pShow       = user32.NewProc("ShowWindow")
	pUpdate     = user32.NewProc("UpdateWindow")
	pDestroy    = user32.NewProc("DestroyWindow")
	pQuit       = user32.NewProc("PostQuitMessage")
	pGet        = user32.NewProc("GetMessageW")
	pTranslate  = user32.NewProc("TranslateMessage")
	pDispatch   = user32.NewProc("DispatchMessageW")
	pPost       = user32.NewProc("PostMessageW")
	pFind       = user32.NewProc("FindWindowW")
	pForeground = user32.NewProc("SetForegroundWindow")
	pIsIconic   = user32.NewProc("IsIconic")
	pLoadIcon   = user32.NewProc("LoadIconW")
	pLoadCursor = user32.NewProc("LoadCursorW")
	pSetLong    = user32.NewProc("SetWindowLongPtrW")
	pSetPos     = user32.NewProc("SetWindowPos")
	pGetPlace   = user32.NewProc("GetWindowPlacement")
	pSetPlace   = user32.NewProc("SetWindowPlacement")
	pMonitor    = user32.NewProc("MonitorFromWindow")
	pMonInfo    = user32.NewProc("GetMonitorInfoW")
	pModule     = kernel32.NewProc("GetModuleHandleW")
	pBrush      = gdi32.NewProc("CreateSolidBrush")
)

type wndClass struct {
	taille, style      uint32
	proc               uintptr
	clsExtra, wndExtra int32
	instance, icone    uintptr
	curseur, fond      uintptr
	menu, nom          *uint16
	petite             uintptr
}
type point struct{ x, y int32 }
type rect struct{ g, h, d, b int32 }
type message struct {
	hwnd           uintptr
	msg            uint32
	wparam, lparam uintptr
	temps          uint32
	pt             point
	prive          uint32
}
type placement struct {
	taille, drapeaux, montre uint32
	min, max                 point
	normal                   rect
}
type moniteur struct {
	taille         uint32
	ecran, travail rect
	drapeaux       uint32
}
type minMax struct{ reserve, maxTaille, maxPos, minSuivi, maxSuivi point }

func u16(s string) *uint16 { p, _ := syscall.UTF16PtrFromString(s); return p }

/* Une deuxième ouverture ramène la fenêtre déjà ouverte au premier plan. */
func devant() bool {
	h, _, _ := pFind.Call(uintptr(unsafe.Pointer(u16(classe))), 0)
	if h == 0 {
		return false
	}
	if r, _, _ := pIsIconic.Call(h); r != 0 {
		pShow.Call(h, swRestore)
	}
	pForeground.Call(h)
	return true
}

/* La bibliothèque panique si la fenêtre est fermée pendant qu'elle démarre : ce n'est pas une panne. */
func brancher(ch *edge.Chromium, hwnd uintptr) (ok bool) {
	defer func() {
		if recover() != nil {
			ok = false
		}
	}()
	return ch.Embed(hwnd) && ch.GetController() != nil
}

/* Ouvre la fenêtre et attend qu'elle se ferme. Renvoie faux si WebView2 manque. */
func fenetre(ctx context.Context, j *jeu, adresse, racine string, secours func()) bool {
	if v, err := webviewloader.GetAvailableCoreWebView2BrowserVersionString(""); err != nil || v == "" {
		return false
	}
	runtime.LockOSThread()
	log.SetOutput(io.Discard)
	donnees := filepath.Join(racine, "fenetre")

	var hwnd uintptr
	var prete, repli atomic.Bool
	var plein bool
	var avant placement
	ch := edge.NewChromium()

	pleinEcran := func(oui bool) {
		if oui == plein || hwnd == 0 {
			return
		}
		plein = oui
		st := gwlStyle
		if oui {
			avant.taille = uint32(unsafe.Sizeof(avant))
			pGetPlace.Call(hwnd, uintptr(unsafe.Pointer(&avant)))
			m, _, _ := pMonitor.Call(hwnd, 2)
			var i moniteur
			i.taille = uint32(unsafe.Sizeof(i))
			pMonInfo.Call(m, uintptr(unsafe.Pointer(&i)))
			pSetLong.Call(hwnd, uintptr(st), styleVisible|0x80000000)
			pSetPos.Call(hwnd, 0, uintptr(i.ecran.g), uintptr(i.ecran.h), uintptr(i.ecran.d-i.ecran.g), uintptr(i.ecran.b-i.ecran.h), 0x0220)
		} else {
			pSetLong.Call(hwnd, uintptr(st), styleVisible|styleNormal)
			pSetPlace.Call(hwnd, uintptr(unsafe.Pointer(&avant)))
			pSetPos.Call(hwnd, 0, 0, 0, 0, 0, 0x0227)
		}
	}

	proc := syscall.NewCallback(func(h, m, w, l uintptr) uintptr {
		switch m {
		case wmSize:
			if prete.Load() && w != sizeMinimized {
				ch.Resize()
			}
			return 0
		case wmMove, wmMoving:
			if prete.Load() {
				ch.NotifyParentWindowPositionChanged()
			}
		case wmSetFocus:
			if prete.Load() {
				ch.Focus()
			}
			return 0
		case wmGetMinMax:
			(*(**minMax)(unsafe.Pointer(&l))).minSuivi = point{720, 480}
			return 0
		case wmPleinEcran:
			pleinEcran(w == 1 || (w == 2 && !plein))
			return 0
		case wmClose:
			ch.ShuttingDown()
			pDestroy.Call(h)
			return 0
		case wmDestroy:
			pQuit.Call(0)
			return 0
		}
		r, _, _ := pDefProc.Call(h, m, w, l)
		return r
	})

	inst, _, _ := pModule.Call(0)
	icone, _, _ := pLoadIcon.Call(inst, uintptr(unsafe.Pointer(u16("APP"))))
	curseur, _, _ := pLoadCursor.Call(0, 32512)
	fond, _, _ := pBrush.Call(0x001C16C3) // rouge du menu, #c3161c
	c := wndClass{proc: proc, instance: inst, icone: icone, petite: icone, curseur: curseur, fond: fond, nom: u16(classe)}
	c.taille = uint32(unsafe.Sizeof(c))
	if a, _, _ := pRegister.Call(uintptr(unsafe.Pointer(&c))); a == 0 {
		return false
	}
	defaut := uintptr(0x80000000)
	hwnd, _, _ = pCreate.Call(0, uintptr(unsafe.Pointer(u16(classe))), uintptr(unsafe.Pointer(u16(titre))), styleNormal, defaut, defaut, 1280, 760, 0, 0, inst, 0)
	if hwnd == 0 {
		return false
	}
	pShow.Call(hwnd, swMaximize)
	pUpdate.Call(hwnd)

	// Si WebView2 refuse de démarrer, ou reste muet, le jeu s'ouvre dans Edge à la place.
	passerAuSecours := func() {
		if !repli.CompareAndSwap(false, true) {
			select {} // le secours est déjà en route sur un autre fil
		}
		pShow.Call(hwnd, swHide)
		secours()
		os.Exit(0)
	}
	ch.SetErrorCallback(func(error) {
		if !j.aRepondu() {
			passerAuSecours()
		}
	})
	go func() {
		time.Sleep(25 * time.Second)
		if !j.aRepondu() {
			passerAuSecours()
		}
	}()

	ch.DataPath = donnees
	ch.AdditionalBrowserArgs = []string{"--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--force_high_performance_gpu"}
	ch.MessageCallback = func(m string, _ *edge.ICoreWebView2, _ *edge.ICoreWebView2WebMessageReceivedEventArgs) {
		switch m {
		case "quit":
			pPost.Call(hwnd, wmClose, 0, 0)
		case "full":
			pPost.Call(hwnd, wmPleinEcran, 2, 0)
		case "focus":
			pForeground.Call(hwnd)
			ch.Focus()
		}
	}
	ch.ContainsFullScreenElementChangedCallback = func(w *edge.ICoreWebView2, _ *edge.ICoreWebView2ContainsFullScreenElementChangedEventArgs) {
		if oui, err := w.GetContainsFullScreenElement(); err == nil {
			v := uintptr(0)
			if oui {
				v = 1
			}
			pPost.Call(hwnd, wmPleinEcran, v, 0)
		}
	}
	ch.ProcessFailedCallback = func(_ *edge.ICoreWebView2, a *edge.ICoreWebView2ProcessFailedEventArgs) {
		switch k, _ := a.GetProcessFailedKind(); k {
		case edge.COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED:
			dire("Le jeu s'est arrêté tout seul. Relance-le : tes réglages sont gardés.")
			os.Exit(1)
		case edge.COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED:
			ch.Navigate(adresse)
		}
	}
	if !brancher(ch, hwnd) { // fenêtre fermée avant la fin du démarrage
		return true
	}
	if s, err := ch.GetSettings(); err == nil {
		s.PutIsStatusBarEnabled(false)
		s.PutAreDefaultContextMenusEnabled(false)
		s.PutIsZoomControlEnabled(false)
		s.PutAreDevToolsEnabled(false)
		s.PutAreBrowserAcceleratorKeysEnabled(false)
	}
	prete.Store(true)
	ch.Resize()
	ch.Navigate(adresse)
	ch.Focus()
	go func() { <-ctx.Done(); pPost.Call(hwnd, wmClose, 0, 0) }()

	var m message
	for {
		r, _, _ := pGet.Call(uintptr(unsafe.Pointer(&m)), 0, 0, 0)
		if int32(r) <= 0 {
			break
		}
		pTranslate.Call(uintptr(unsafe.Pointer(&m)))
		pDispatch.Call(uintptr(unsafe.Pointer(&m)))
	}
	if repli.Load() {
		select {} // le jeu tourne dans Edge : c'est lui qui décidera de la fin
	}
	return true
}
