package main

import (
	"fmt"
	"learn/basics/formatter"
	"os"
)

func runCmd() {
	if len(os.Args) > 1 {
		fmt.Println(formatter.Say(os.Args[1]))
	} else {
		fmt.Println("hello world without cmd args :D")
	}
}