function areYouPlayingBanjo(name: string): string {
  if (name.startsWith("R") || name.startsWith("r")) {
    return name + " plays banjo";
  }

  return name + " does not play banjo";
}

console.log(areYouPlayingBanjo("aboba"));
