import json
import os
import re
import sys
import urllib.request
import urllib.parse
import urllib.error

def main():
    page = os.environ.get("META_PAGE_ID", "")
    token = os.environ.get("META_PAGE_ACCESS_TOKEN", "")
    version = os.environ.get("META_GRAPH_VERSION", "")
    if not page.isdigit() or not token or not re.fullmatch(r"v[0-9]+\.0", version):
        print("Missing or invalid page ID, token, or Graph API version.")
        return 1
    url = f"https://graph.facebook.com/{version}/{page}?" + urllib.parse.urlencode({"fields":"id,name"})
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            data = json.load(response)
    except urllib.error.HTTPError as exc:
        print("Meta connection failed: HTTP", exc.code)
        return 1
    except (OSError, ValueError):
        print("Meta connection failed.")
        return 1
    if str(data.get("id")) != page:
        print("Page identity mismatch.")
        return 1
    print("Page identity confirmed. Publishing is not enabled.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
