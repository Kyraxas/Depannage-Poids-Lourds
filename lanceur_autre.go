//go:build !windows

package main

import (
	"context"
	"fmt"
	"os"
	"os/exec"
)

func dire(t string)       { fmt.Fprintln(os.Stderr, t) }
func arreter(c *exec.Cmd) { c.Process.Signal(os.Interrupt) }
func devant() bool        { return false }

func fenetre(context.Context, *jeu, string, string, func()) bool { return false }
