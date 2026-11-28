"""Create an unpublished Facebook Page post to test write permission."""
import json
import os
import re
import sys
import urllib.request
import urllib.parse
import urllib.error

PAGE = "734225076447525"

def main():
    page = os.environ.get("META_PAGE_ID", "")
    token = os.environ.get("META_PAGE_ACCESS_TOKEN", "")
    version = os.environ.get("META_GRAPH_VERSION", "")
    if page != PAGE or not token or not re.fullmatch(r"v[0-9]+\.0", version):
        print("Invalid configuration or unexpected page.")
        return 1
    base = f"https://graph.facebook.com/{version}"
    headers = {"Authorization": "Bearer " + token}
    def call(path, body=None):
        req = urllib.request.Request(base + path, data=None if body is None else urllib.parse.urlencode(body).encode(), headers=headers)
        with urllib.request.urlopen(req, timeout=25) as response:
            return json.load(response)
    try:
        identity = call(f"/{page}?fields=id")
        if str(identity.get("id")) != PAGE:
            print("Page identity mismatch.")
            return 1
        result = call(f"/{page}/feed", {"message":"أركان فارم | منصة لتجهيز طلبات الصيدليات المرخصة.", "published":"false"})
        post = result.get("id", "")
        if not re.fullmatch(r"[0-9]+_[0-9]+", post) or not post.startswith(PAGE+"_"):
            print("Unexpected post response; inspect Page drafts before retrying.")
            return 1
        print("Unpublished test post created:", post)
        return 0
    except urllib.error.HTTPError as exc:
        try:
            error = json.load(exc).get("error", {})
            print("Meta HTTP status:", exc.code, "code:", int(error.get("code",0)), "subcode:", int(error.get("error_subcode",0)))
        except (ValueError, TypeError, OSError):
            print("Meta HTTP status:", exc.code)
        return 1
    except (OSError, ValueError):
        print("Request failed; inspect Page drafts before retrying.")
        return 1

if __name__ == "__main__":
    sys.exit(main())
