#!/usr/bin/env python3
"""Generate WireMock stub mappings from captured Carnage HTTP traffic.

Reads artifacts/capture.har, extracts a representative response per .pl endpoint
on lutecia.carnage.com.ru (first non-empty 200 body; cp1251 -> utf-8), and emits
WireMock JSON mappings to packages/mock/mappings/. HTML/XML responses are wrapped
as JSON {"html": "<body>"} so the clone's mock mode can render them. POST endpoints
(char.pl, chr.pl, enter.pl) are mapped with their captured form-field names.
"""
import base64
import json
import os
import re
import sys
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HAR_PATH = os.path.join(ROOT, "artifacts", "capture.har")
OUT_DIR = os.path.join(ROOT, "packages", "mock", "mappings")
FILES_DIR = os.path.join(ROOT, "packages", "mock", "__files")
GAME_HOST = "lutecia.carnage.com.ru"
PORTAL_HOST = "www.carnage.com.ru"

GET_ENDPOINTS = [
    "main.pl", "char.pl", "chr.pl", "map.pl", "top.pl", "zayavka.pl",
    "questbook.pl", "bank.pl", "stats.pl", "settings.pl", "npc.pl", "faq.pl",
    "locator.pl", "panel.pl", "button.pl", "ch.pl", "tick.pl", "common_ajax.pl",
]
POST_ENDPOINTS = ["char.pl", "chr.pl", "enter.pl"]


def decode_body(text, encoding):
    """Decode a HAR response body to a unicode string.

    Handles base64-encoded cp1251 bodies and plain-text bodies. For plain text,
    attempts a latin-1 -> cp1251 rescue in case cp1251 bytes were stored as
    latin-1 (mojibake); falls back to the original string when that is not valid.
    """
    if not text:
        return ""
    if encoding == "base64":
        try:
            return base64.b64decode(text).decode("cp1251", errors="replace")
        except Exception:
            return text
    try:
        return text.encode("latin-1").decode("cp1251")
    except (UnicodeEncodeError, UnicodeDecodeError):
        return text


def content_type_short(mime):
    return (mime or "").split(";")[0].strip() or "text/html"


def find_first_get(entries, endpoint):
    """Find a representative GET response for endpoint on the game host.

    Prefers the first non-empty 200 body. Falls back to the first response of any
    status (e.g. tick.pl empty 200 long-poll, npc.pl 302 redirect) so the endpoint
    still gets a faithful mapping.
    """
    fallback = None
    for e in entries:
        req = e.get("request", {})
        if req.get("method") != "GET":
            continue
        parsed = urlparse(req.get("url", ""))
        if parsed.netloc != GAME_HOST or parsed.path != "/" + endpoint:
            continue
        res = e.get("response", {})
        c = res.get("content", {})
        body = decode_body(c.get("text", ""), c.get("encoding"))
        info = {
            "body": body,
            "mimeType": c.get("mimeType", "text/html; charset=windows-1251"),
            "status": res.get("status", 200),
            "headers": res.get("headers", []) or [],
        }
        if fallback is None:
            fallback = info
        if res.get("status") == 200 and body.strip():
            return info
    return fallback


def find_post(entries, endpoint):
    for e in entries:
        req = e.get("request", {})
        if req.get("method") != "POST":
            continue
        parsed = urlparse(req.get("url", ""))
        if parsed.path != "/" + endpoint:
            continue
        if endpoint == "enter.pl" and parsed.netloc != PORTAL_HOST:
            continue
        if endpoint != "enter.pl" and parsed.netloc != GAME_HOST:
            continue
        res = e.get("response", {})
        pd = req.get("postData", {}) or {}
        c = res.get("content", {})
        body = decode_body(c.get("text", ""), c.get("encoding"))
        params = pd.get("params", []) or []
        if params:
            form_keys = [p.get("name", "") for p in params if p.get("name")]
        else:
            txt = pd.get("text", "") or ""
            form_keys = [kv.split("=", 1)[0] for kv in txt.split("&") if "=" in kv]
        return {
            "status": res.get("status", 200),
            "body": body,
            "mimeType": c.get("mimeType", "text/html; charset=windows-1251"),
            "form_keys": form_keys,
            "headers": res.get("headers", []) or [],
            "host": parsed.netloc,
        }
    return None


def sanitize_location(loc):
    loc = re.sub(r"code=[a-fA-F0-9]+", "code=MOCK_CODE", loc)
    for host in ("http://lutecia.carnage.com.ru", "http://www.carnage.com.ru",
                 "https://lutecia.carnage.com.ru", "https://www.carnage.com.ru"):
        if loc.startswith(host):
            loc = loc[len(host):]
            break
    return loc


def build_get_mapping(endpoint, info):
    response = {"headers": {"Content-Type": "application/json"}}
    if info["status"] == 302:
        loc = ""
        for h in info["headers"]:
            if h.get("name", "").lower() == "location":
                loc = sanitize_location(h.get("value", ""))
                break
        response["status"] = 302
        response["headers"]["Location"] = loc
        response["jsonBody"] = {"html": info["body"] or "", "redirect": loc}
    else:
        response["status"] = 200
        response["jsonBody"] = {"html": info["body"] or "", "_contentType": content_type_short(info["mimeType"])}
    return {
        "name": "GET /api/%s" % endpoint,
        "request": {
            "urlPath": "/api/%s" % endpoint,
            "method": "GET",
        },
        "response": response,
    }


def build_post_mapping(endpoint, info):
    body_patterns = [{"contains": "%s=" % k} for k in info["form_keys"] if k]
    request = {"urlPath": "/api/%s" % endpoint, "method": "POST"}
    if body_patterns:
        request["bodyPatterns"] = body_patterns
    response = {"headers": {"Content-Type": "application/json"}}
    if info["status"] == 302:
        loc = ""
        for h in info["headers"]:
            if h.get("name", "").lower() == "location":
                loc = sanitize_location(h.get("value", ""))
                break
        response["status"] = 302
        response["headers"]["Location"] = loc
        response["jsonBody"] = {"html": info["body"] or "", "redirect": loc}
    else:
        response["status"] = 200
        response["jsonBody"] = {"html": info["body"] or "", "_contentType": content_type_short(info["mimeType"])}
    return {
        "name": "POST /api/%s" % endpoint,
        "request": request,
        "response": response,
    }


def slug(endpoint):
    return endpoint.replace(".", "-")


def main():
    if not os.path.isfile(HAR_PATH):
        print("ERROR: HAR not found: %s" % HAR_PATH, file=sys.stderr)
        return 2
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(FILES_DIR, exist_ok=True)
    with open(os.path.join(FILES_DIR, ".gitkeep"), "w"):
        pass

    print("Loading %s ..." % HAR_PATH)
    with open(HAR_PATH, "r", encoding="utf-8") as f:
        har = json.load(f)
    entries = har.get("log", {}).get("entries", [])
    print("  %d entries" % len(entries))

    mappings = []
    issues = []

    for ep in GET_ENDPOINTS:
        info = find_first_get(entries, ep)
        if info is None:
            issues.append("GET %s: no response captured" % ep)
            continue
        if info["status"] != 200:
            issues.append("GET %s: no non-empty 200 body; using status %s fallback" % (ep, info["status"]))
        elif not (info["body"] or "").strip():
            issues.append("GET %s: 200 body empty (long-poll); mapped with empty html" % ep)
        mappings.append(("get-%s" % slug(ep), build_get_mapping(ep, info)))

    for ep in POST_ENDPOINTS:
        info = find_post(entries, ep)
        if info is None:
            issues.append("POST %s: no POST captured" % ep)
            continue
        if ep == "enter.pl" and info["status"] != 302:
            issues.append("POST %s: expected 302, got %s" % (ep, info["status"]))
        mappings.append(("post-%s" % slug(ep), build_post_mapping(ep, info)))

    for fname, mapping in mappings:
        path = os.path.join(OUT_DIR, fname + ".json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(mapping, f, ensure_ascii=False, indent=2)
            f.write("\n")

    print("\n=== REPORT ===")
    print("Mappings generated: %d" % len(mappings))
    print("Output dir: %s" % OUT_DIR)
    print("\nFiles:")
    for fname, _ in mappings:
        size = os.path.getsize(os.path.join(OUT_DIR, fname + ".json"))
        print("  %-28s %8d bytes" % (fname + ".json", size))
    if mappings:
        sample_name, sample = mappings[0]
        preview = json.dumps(sample, ensure_ascii=False, indent=2)
        if len(preview) > 1200:
            preview = preview[:1200] + "\n  ... (truncated)"
        print("\nSample mapping (%s.json):" % sample_name)
        print(preview)
    if issues:
        print("\nIssues:")
        for i in issues:
            print("  - %s" % i)
    else:
        print("\nNo issues.")
    print("\nStart WireMock:  npm run mock:start   (from repo root)")
    print("  -> java -jar tools/wiremock/wiremock-standalone.jar --root-dir packages/mock --port 8080")
    print("First download the JAR:  bash tools/wiremock/download.sh")
    return 0


if __name__ == "__main__":
    sys.exit(main())
