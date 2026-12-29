// HideSearchPill27.js
// @param: switch | hideByAlpha | Also fade out (alpha 0) | true
// @param: slider | maxDepth | Search depth | 14 | 6-24
//
// Hide the Home Screen Search pill on iOS 26 / 27 (Liquid Glass SpringBoard).
// Works via Cyanide QuickLoader (local .js) or as a RepoTweaks source entry.
// Reversible: respring to restore. Applies in memory for the current boot only.
//
// Why the stock "Hide Search Pill" fails on 27: it only checks the iOS 18
// rootFolderController.folderView path and the old SBFolderScrollAccessoryView
// class. iOS 26+ moved the home grid to rootFolderView and renamed the search
// element, so the old script reports "folderView not found" and stops. This
// version resolves the root the 26+ way and matches by isKindOfClass against a
// broad candidate list, with a recursive view-tree fallback.

(function () {
    "use strict";

    var VERSION = "1.0.1";

    function say(m) {
        try { if (typeof log === "function") { log(String(m)); return; } } catch (_) {}
        try { if (typeof console !== "undefined" && console.log) console.log(String(m)); } catch (_) {}
    }
    say("[HideSearchPill27] Running v" + VERSION + " ...");

    function isPtr(v) {
        if (v === null || v === undefined) return false;
        if (typeof v === "number") return v !== 0;
        if (typeof v === "string") return v !== "" && v !== "0" && v !== "0x0";
        return true;
    }
    function truthy(v) {
        if (typeof v === "number") return v !== 0;
        if (typeof v === "string") { var s = v.toLowerCase(); return s !== "" && s !== "0" && s !== "0x0" && s !== "false" && s !== "no"; }
        return !!v;
    }
    function cls(name) { try { return r_class(name); } catch (_) { return 0; } }
    function msg(obj, sel, a1, a2, a3, a4) { if (!isPtr(obj)) return 0; try { return r_msg2(obj, sel, a1 || 0, a2 || 0, a3 || 0, a4 || 0); } catch (_) { return 0; } }
    function msgM(obj, sel, a1, a2, a3, a4) { if (!isPtr(obj)) return 0; try { return r_msg2_main(obj, sel, a1 || 0, a2 || 0, a3 || 0, a4 || 0); } catch (_) { return 0; } }
    function responds(obj, sel) {
        if (!isPtr(obj)) return false;
        try {
            if (typeof r_responds !== "function") return true;
            var selRef = (typeof r_sel === "function") ? r_sel(sel) : sel;
            return truthy(r_responds(obj, selRef));
        } catch (_) { return true; }
    }
    function count(arr) { if (!isPtr(arr)) return 0; var n = parseInt(msgM(arr, "count")); return isFinite(n) ? n : 0; }
    function at(arr, i) { return msgM(arr, "objectAtIndex:", i); }

    // Param reading: prefer the injected global (QuickLoader / RepoTweaks expose
    // @param varNames as globals, as in floating_icons.js); fall back to the
    // documented r_pref_* QuickLoader prefs; then to the hard default.
    function paramBool(globalVal, key, def) {
        try { if (typeof globalVal !== "undefined") return truthy(globalVal); } catch (_) {}
        try { if (typeof r_pref_bool === "function") { var b = r_pref_bool(key); if (b !== undefined && b !== null) return truthy(b); } } catch (_) {}
        return def;
    }
    function paramNum(globalVal, key, def, lo, hi) {
        var n = def;
        try { if (typeof globalVal !== "undefined") n = Number(globalVal); } catch (_) {}
        if (!isFinite(n)) { try { if (typeof r_pref_num === "function") n = Number(r_pref_num(key)); } catch (_) {} }
        if (!isFinite(n)) n = def;
        if (n < lo) n = lo; if (n > hi) n = hi;
        return n;
    }

    var FADE = paramBool((typeof hideByAlpha !== "undefined") ? hideByAlpha : undefined, "hideByAlpha", true);
    var MAXDEPTH = paramNum((typeof maxDepth !== "undefined") ? maxDepth : undefined, "maxDepth", 14, 6, 24);

    // --- Candidate classes for the home-screen search affordance, across versions.
    var CANDIDATE_NAMES = [
        "SBFolderScrollAccessoryView",       // iOS 17/18 container
        "SBSearchPillView",
        "SBHSearchPillView",
        "SBHomeScreenSearchPillView",
        "SBHomeScreenSearchButtonView",
        "SBHomeScreenSearchButton",
        "SBHSearchButton",
        "SBSearchButton",
        "SBFloatingSearchButtonContainerView",
        "SBFluidSearchButtonView",
        "SBSearchAffordanceView",
        "SBDockSearchAffordanceView",
        "SBHSearchAffordanceView",
        "SBIconListSearchAffordanceView"
    ];
    var CANDIDATES = [];
    for (var ci = 0; ci < CANDIDATE_NAMES.length; ci++) {
        var c = cls(CANDIDATE_NAMES[ci]);
        if (isPtr(c)) CANDIDATES.push({ name: CANDIDATE_NAMES[ci], cls: c });
    }
    say("[HideSearchPill27] Resolved " + CANDIDATES.length + " candidate class(es) on this build.");

    function matchesCandidate(view) {
        for (var i = 0; i < CANDIDATES.length; i++) {
            if (truthy(msgM(view, "isKindOfClass:", CANDIDATES[i].cls))) return CANDIDATES[i].name;
        }
        return null;
    }

    var hiddenCount = 0;
    function hideView(view, label) {
        if (!isPtr(view)) return false;
        msgM(view, "setHidden:", 1);
        if (FADE && responds(view, "setAlpha:")) msgM(view, "setAlpha:", 0);
        var sup = msgM(view, "superview");
        if (isPtr(sup)) msgM(sup, "setNeedsLayout");
        hiddenCount++;
        say("[HideSearchPill27] Hid " + label + ".");
        return true;
    }

    // --- Resolve the home root the iOS 26+ way, with iOS 18 fallbacks.
    var ctrl = msg(cls("SBIconController"), "sharedInstance");
    var mgr = msg(ctrl, "iconManager");

    var rootFC = msg(mgr, "rootFolderController");
    if (!isPtr(rootFC)) rootFC = msg(mgr, "_rootFolderController");
    if (!isPtr(rootFC)) rootFC = msg(ctrl, "rootFolderController");

    var rootView = 0;
    if (isPtr(rootFC)) {
        rootView = msgM(rootFC, "rootFolderView");
        if (!isPtr(rootView)) rootView = msgM(rootFC, "rootFolderViewIfLoaded");
        if (!isPtr(rootView)) rootView = msgM(rootFC, "folderView"); // iOS 18
    }
    if (!isPtr(rootView)) say("[HideSearchPill27] WARN: no root folder view; will try window sweep.");

    // --- Direct getters some builds expose on the controller/root.
    var directGetters = ["searchAccessoryView", "scrollAccessoryView", "searchPillView", "searchButton", "accessoryView"];
    for (var g = 0; g < directGetters.length; g++) {
        var host = isPtr(rootFC) ? rootFC : rootView;
        if (responds(host, directGetters[g])) {
            var dv = msgM(host, directGetters[g]);
            if (isPtr(dv) && matchesCandidate(dv)) hideView(dv, "direct." + directGetters[g]);
        }
    }

    // --- Recursive sweep of the view subtree.
    var visited = 0, CAP = 6000;
    function sweep(view, depth) {
        if (!isPtr(view) || depth > MAXDEPTH || visited > CAP) return;
        visited++;
        var m = matchesCandidate(view);
        if (m) { hideView(view, m); return; } // whole affordance hidden; no need to go deeper
        var subs = msgM(view, "subviews");
        var n = count(subs);
        for (var i = 0; i < n; i++) sweep(at(subs, i), depth + 1);
    }

    if (isPtr(rootView)) sweep(rootView, 0);

    // --- Last resort: sweep from the key window if nothing matched yet.
    if (hiddenCount === 0) {
        var app = msg(cls("UIApplication"), "sharedApplication");
        var win = msgM(app, "keyWindow");
        if (!isPtr(win)) {
            var wins = msgM(app, "windows");
            if (count(wins) > 0) win = at(wins, 0);
        }
        if (isPtr(win)) { say("[HideSearchPill27] Falling back to key-window sweep."); sweep(win, 0); }
    }

    if (hiddenCount > 0) {
        say("[HideSearchPill27] SUCCESS: hid " + hiddenCount + " view(s). Respring to restore.");
    } else {
        say("[HideSearchPill27] Nothing matched. Candidate classes present: " + CANDIDATES.length + ". The pill class on your build may differ — run Dump Views and send me the class names and I'll target it exactly.");
    }
})();
