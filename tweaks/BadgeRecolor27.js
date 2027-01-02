// BadgeRecolor27.js
// @param: switch | enabled | Enable badge recolor | true
// @param: switch | whiteText | White number text | true
// @param: switch | clearBg | Force solid black oval | true
// @param: slider | maxDepth | Search depth | 28 | 10-40
//
// Recolor the Home Screen notification badges to BLACK with WHITE text on
// iOS 26 / 27 (Liquid Glass SpringBoard). Cyanide QuickLoader (local .js) or a
// RepoTweaks source entry. Reversible: respring restores. In memory only.
//
// How it works: resolves the home root the iOS 26+ way (same as HideSearchPill27),
// recursively finds views of the badge classes, then repaints the badge's
// background subviews black and its number label white. Re-applies on a timer
// because badges redraw as counts change / pages scroll. All UIKit calls run on
// the main thread; the sweep is depth/visit bounded to stay light.
//
// EXPERIMENTAL on 27: badges use the new glass material, so "black" may render
// as tinted glass rather than flat black. If it looks off, grab a screenshot +
// the log lines and I'll tune the strategy.

(function () {
    "use strict";
    var VERSION = "1.0.1";

    function say(m){ try{ if(typeof log==="function"){ log(String(m)); return; } }catch(_){}
        try{ if(typeof console!=="undefined"&&console.log) console.log(String(m)); }catch(_){} }
    say("[BadgeRecolor27] Running v"+VERSION+" ...");

    function isPtr(v){ if(v===null||v===undefined) return false;
        if(typeof v==="number") return v!==0;
        if(typeof v==="string") return v!==""&&v!=="0"&&v!=="0x0"; return true; }
    function truthy(v){ if(typeof v==="number") return v!==0;
        if(typeof v==="string"){ var s=v.toLowerCase(); return s!==""&&s!=="0"&&s!=="0x0"&&s!=="false"&&s!=="no"; }
        return !!v; }
    function cls(n){ try{ return r_class(n); }catch(_){ return 0; } }
    function msg(o,s,a1,a2,a3,a4){ if(!isPtr(o)) return 0; try{ return r_msg2(o,s,a1||0,a2||0,a3||0,a4||0); }catch(_){ return 0; } }
    function msgM(o,s,a1,a2,a3,a4){ if(!isPtr(o)) return 0; try{ return r_msg2_main(o,s,a1||0,a2||0,a3||0,a4||0); }catch(_){ return 0; } }
    function responds(o,s){ if(!isPtr(o)) return false; try{
        if(typeof r_responds!=="function") return true;
        var sel=(typeof r_sel==="function")?r_sel(s):s; return truthy(r_responds(o,sel)); }catch(_){ return true; } }
    function count(a){ if(!isPtr(a)) return 0; var n=parseInt(msgM(a,"count")); return isFinite(n)?n:0; }
    function at(a,i){ return msgM(a,"objectAtIndex:",i); }

    function paramBool(g,k,d){ try{ if(typeof g!=="undefined") return truthy(g); }catch(_){}
        try{ if(typeof r_pref_bool==="function"){ var b=r_pref_bool(k); if(b!==undefined&&b!==null) return truthy(b); } }catch(_){}
        return d; }
    function paramNum(g,k,d,lo,hi){ var n=d; try{ if(typeof g!=="undefined") n=Number(g); }catch(_){}
        if(!isFinite(n)){ try{ if(typeof r_pref_num==="function") n=Number(r_pref_num(k)); }catch(_){} }
        if(!isFinite(n)) n=d; if(n<lo) n=lo; if(n>hi) n=hi; return n; }

    var ENABLED   = paramBool((typeof enabled    !=="undefined")?enabled    :undefined,"enabled",true);
    var WHITETEXT = paramBool((typeof whiteText  !=="undefined")?whiteText  :undefined,"whiteText",true);
    var CLEARBG   = paramBool((typeof clearBg    !=="undefined")?clearBg    :undefined,"clearBg",true);
    var MAXDEPTH  = paramNum ((typeof maxDepth   !=="undefined")?maxDepth   :undefined,"maxDepth",28,10,40);

    if(!ENABLED){ say("[BadgeRecolor27] Disabled by setting; nothing to do."); return; }

    // colors (singletons, safe to cache)
    var BLACK = msg(cls("UIColor"),"blackColor");
    var WHITE = msg(cls("UIColor"),"whiteColor");
    var UILabelCls     = cls("UILabel");
    var UIImageViewCls = cls("UIImageView");

    var BADGE_NAMES = [
        "SBIconBadgeView","_SBIconBadgeView","SBIconBadgeImageView","SBIconBadgeBackgroundView",
        "SBIconBadgeWrapperView","SBIconBadgeContainerView","SBIconAccessoryBadgeView",
        "SBIconBadge","SBHIconBadgeView"
    ];
    var BADGES = [];
    for(var bi=0; bi<BADGE_NAMES.length; bi++){ var c=cls(BADGE_NAMES[bi]); if(isPtr(c)) BADGES.push({name:BADGE_NAMES[bi],cls:c}); }
    say("[BadgeRecolor27] Resolved "+BADGES.length+" badge class(es) on this build.");

    function isBadge(view){ for(var i=0;i<BADGES.length;i++){ if(truthy(msgM(view,"isKindOfClass:",BADGES[i].cls))) return BADGES[i].name; } return null; }
    function isKind(view,kcls){ return isPtr(kcls)&&truthy(msgM(view,"isKindOfClass:",kcls)); }

    // Recolor a badge view and everything inside it.
    function recolorBadgeTree(view,depth){
        if(!isPtr(view)||depth>8) return;
        if(isKind(view,UILabelCls)){
            if(WHITETEXT && responds(view,"setTextColor:")) msgM(view,"setTextColor:",WHITE);
        } else {
            if(CLEARBG){
                if(responds(view,"setBackgroundColor:")) msgM(view,"setBackgroundColor:",BLACK);
                // a red oval image would sit on top of bg; drop it so black shows
                if(isKind(view,UIImageViewCls) && responds(view,"setImage:")) msgM(view,"setImage:",0);
            }
        }
        var subs=msgM(view,"subviews"); var n=count(subs);
        for(var i=0;i<n;i++) recolorBadgeTree(at(subs,i),depth+1);
    }

    // Bounded sweep of the home subtree; recolor each badge found.
    var visited, CAP=9000, painted;
    function sweep(view,depth){
        if(!isPtr(view)||depth>MAXDEPTH||visited>CAP) return;
        visited++;
        if(isBadge(view)){ recolorBadgeTree(view,0); painted++; return; }
        var subs=msgM(view,"subviews"); var n=count(subs);
        for(var i=0;i<n;i++) sweep(at(subs,i),depth+1);
    }

    function resolveRoot(){
        var ctrl=msg(cls("SBIconController"),"sharedInstance");
        var mgr=msg(ctrl,"iconManager");
        var rootFC=msg(mgr,"rootFolderController");
        if(!isPtr(rootFC)) rootFC=msg(mgr,"_rootFolderController");
        if(!isPtr(rootFC)) rootFC=msg(ctrl,"rootFolderController");
        var rv=0;
        if(isPtr(rootFC)){
            rv=msgM(rootFC,"rootFolderView");
            if(!isPtr(rv)) rv=msgM(rootFC,"rootFolderViewIfLoaded");
            if(!isPtr(rv)) rv=msgM(rootFC,"folderView");
        }
        return rv;
    }

    function pass(){
        try{
            visited=0; painted=0;
            var root=resolveRoot();
            if(!isPtr(root)){ say("[BadgeRecolor27] WARN: no root view this pass."); return; }
            sweep(root,0);
        }catch(e){ say("[BadgeRecolor27] pass error: "+e); }
    }

    // One pass now, plus two delayed one-shots to catch badges that load a beat
    // later (after the first Home Screen layout). NO repeating timer -> no freeze.
    // Badges that change afterward won't repaint until you re-apply the tweak.
    pass();
    if(BADGES.length===0){
        say("[BadgeRecolor27] No badge classes matched on this build. Run Dump Views and send me the class name of a badge bubble and I'll target it exactly.");
    } else {
        say("[BadgeRecolor27] First pass painted "+painted+" badge(s). Two more one-shot passes queued; no repeating loop. Respring to restore.");
    }
    try{ if(typeof setTimeout==="function"){ setTimeout(pass,1500); setTimeout(pass,4500); } }catch(_){}
})();
