# cyanide-tweaks

A [Cyanide](https://github.com/kolbicz/Cyanide-terminus) **RepoTweaks** source.

**Add in Cyanide:** Sources tab → add source →
`https://raw.githubusercontent.com/pinguinooo/cyanide-tweaks/main/repotweaks.json`

## Tweaks

### Hide Search Pill (iOS 27)
Hides the Home Screen search pill on the iOS 26/27 Liquid Glass SpringBoard.
Resolves the home root the 26+ way (`rootFolderView` / `rootFolderViewIfLoaded`)
and matches the pill by `isKindOfClass:` across known class names, with a
recursive view-tree fallback. Applied in memory for the current boot —
**respring to restore**. Options: *Also fade out* (alpha 0), *Search depth*.

> Only run repos and scripts you trust; Cyanide JavaScript tweaks can call
> kernel RemoteCall helpers.
