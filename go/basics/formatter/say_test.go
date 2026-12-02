package formatter

import "testing"

func TestSay(t *testing.T) {
	expectedStr := "Hello, world"
	result := Say("world")

	if result != expectedStr {
		t.Errorf("expected %s, got %s", expectedStr, result)
	}
}

func TestSayEmptyStr(t *testing.T) {
	expectedStr := "Hello, my beautiful empty world! o.o"
	result := Say("")

	if result != expectedStr {
		t.Errorf("expected %s, got %s", expectedStr, result)
	}
}
