package main

import "github.com/fatih/color"

func sayHello() {
	c := color.New(color.FgBlue).Add(color.BlinkRapid)
	c.Println("Hello World")
}

