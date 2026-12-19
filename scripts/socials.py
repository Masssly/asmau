#!/usr/bin/env python3
"""Asmau's social accounts on the site, made from one file: brand/socials.json.

    python3 scripts/socials.py           write the footer row in index.html and the page follow.html
    python3 scripts/socials.py --check   only say whether they are out of step (exit 1 if so)

A new channel is one line in brand/socials.json, then this script. Every link carries rel="me", so a profile that
links back to asmau.org can show it as verified (Mastodon and others use it). The grown-up check (shared/gate.js)
still stands in front of every link that leaves Asmau; the row and the page are web-only (never in the store apps).
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "brand", "socials.json")
INDEX = os.path.join(ROOT, "index.html")
FOLLOW = os.path.join(ROOT, "follow.html")
START = "<!-- socials: made by scripts/socials.py from brand/socials.json; change those, not this -->"
END = "<!-- /socials -->"


def esc(s):
    return html.escape(s, quote=True)


def icon(ch):
    inner = ch.get("icon") or (
        '<text x="12" y="17" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">'
        + esc(ch["name"][:1]) + "</text>")
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + "</svg>"


def footer(channels, indent):
    out = [START, '<div class="social icons web-only">', '  <a class="lab" href="follow.html">Follow Asmau</a>']
    for ch in channels:
        out.append('  <a class="soc" rel="me" href="%s" aria-label="Asmau on %s" title="%s" data-no-tr>%s</a>'
                   % (esc(ch["url"]), esc(ch["name"]), esc(ch["name"]), icon(ch)))
    out += ["</div>", END]
    return ("\n" + indent).join(out)


def follow_page(channels):
    items = []
    for ch in channels:
        items.append(
            '    <li><a class="ch" rel="me" href="%s">%s<span class="txt"><strong data-no-tr>%s</strong> <span class="handle" data-no-tr>%s</span>'
            '<br><span class="for">%s</span></span></a></li>'
            % (esc(ch["url"]), icon(ch), esc(ch["name"]), esc(ch.get("handle", "")), esc(ch["for"])))
    return """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- made by scripts/socials.py from brand/socials.json; change those, not this -->
<title>Follow Asmau</title>
<meta name="description" content="Where to follow Asmau, free Islamic story games for curious kids. Pick the one you already use.">
<meta name="theme-color" content="#0c1530">
<link rel="stylesheet" href="fonts/fonts.css">
<link rel="stylesheet" href="shared/style.css">
<style>
  body { background: #0c1530; }
  .doc { color: var(--cream); font-size: 15px; line-height: 1.55; }
  .doc h1 { font-family: var(--font-display); font-size: 28px; margin: 8px 0 4px; }
  .doc p { margin: 0 0 12px; }
  .doc a { color: var(--gold); }
  .doc .small { color: var(--muted); font-size: 13px; }
  .chs { list-style: none; margin: 18px 0; padding: 0; display: grid; gap: 10px; }
  .ch { display: flex; align-items: center; gap: 14px; padding: 12px 16px; border-radius: 14px; text-decoration: none;
        background: rgba(253,246,232,.06); border: 1px solid rgba(253,246,232,.16); color: var(--cream) !important; }
  .ch:hover, .ch:focus-visible { background: rgba(253,246,232,.13); }
  .ch svg { width: 28px; height: 28px; flex: none; color: var(--cream); }
  .ch strong { font-size: 17px; }
  .ch .handle { color: var(--muted); font-size: 13px; }
  .ch .for { font-size: 14px; opacity: .92; }
</style>
</head>
<body>
<div class="wrap doc">
  <p><a href="index.html">← Asmau</a></p>
  <h1>Follow Asmau</h1>
  <p>Pick the one you already use. You need none of them to play: every game is free at asmau.org, with no account.</p>
  <ul class="chs">
""" + "\n".join(items) + """
  </ul>
  <!--email_off--><p class="small">Or write to us: <a href="mailto:hello@asmau.org?subject=Asmau">hello@asmau.org</a></p><!--/email_off-->
</div>
<script src="shared/lang.js"></script>
<script src="shared/gate.js"></script>
<script src="shared/pwa.js"></script>
</body>
</html>
"""


def main():
    check = "--check" in sys.argv[1:]
    with open(DATA, encoding="utf-8") as f:
        channels = json.load(f)["channels"]
    for ch in channels:
        for k in ("id", "name", "url", "for"):
            if not ch.get(k):
                sys.exit("brand/socials.json: '%s' needs a %s" % (ch.get("id") or ch.get("name") or "?", k))
        if not ch["url"].startswith("https://"):
            sys.exit("brand/socials.json: %s: the address must start with https://" % ch["id"])

    with open(INDEX, encoding="utf-8") as f:
        index = f.read()
    m = re.search(r"^([ \t]*)" + re.escape(START) + r".*?" + re.escape(END), index, re.S | re.M)
    if not m:
        sys.exit("index.html: the socials markers are missing (" + START + " … " + END + ")")
    new_index = index[:m.start()] + m.group(1) + footer(channels, m.group(1)) + index[m.end():]
    new_follow = follow_page(channels)
    old_follow = open(FOLLOW, encoding="utf-8").read() if os.path.exists(FOLLOW) else ""

    stale = [n for n, a, b in (("index.html", index, new_index), ("follow.html", old_follow, new_follow)) if a != b]
    if check:
        if stale:
            print("out of step with brand/socials.json: " + ", ".join(stale) + ". Run: python3 scripts/socials.py")
            sys.exit(1)
        print("✓ socials in step (%d channels)" % len(channels))
        return
    if new_index != index:
        with open(INDEX, "w", encoding="utf-8") as f:
            f.write(new_index)
    if new_follow != old_follow:
        with open(FOLLOW, "w", encoding="utf-8") as f:
            f.write(new_follow)
    print("wrote " + (", ".join(stale) or "nothing (already in step)") + " (%d channels)" % len(channels))


if __name__ == "__main__":
    main()
