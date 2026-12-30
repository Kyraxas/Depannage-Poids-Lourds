package main

import (
	"os/exec"
	"strconv"
	"syscall"
	"unsafe"
)

/* Un message dans une petite fenêtre Windows. */
func dire(t string) {
	a, _ := syscall.UTF16PtrFromString(t)
	b, _ := syscall.UTF16PtrFromString("Dépannage Poids Lourds")
	syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(a)), uintptr(unsafe.Pointer(b)), 0x40)
}

/* Ferme la fenêtre du jeu proprement, sans toucher au navigateur habituel. */
func arreter(c *exec.Cmd) {
	k := exec.Command("taskkill", "/T", "/PID", strconv.Itoa(c.Process.Pid))
	k.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	if k.Run() != nil {
		c.Process.Kill()
	}
}
