package formatter

import (
	"fmt"

	"github.com/fatih/color"
)

func Say(str string) string {
	if str == "" {
		return "Hello, my beautiful empty world! o.o"
	}

	coloredInput := color.New(color.FgBlue).Add(color.BlinkRapid)
	return fmt.Sprintf("Hello, %s", coloredInput.Sprint(str))
}
