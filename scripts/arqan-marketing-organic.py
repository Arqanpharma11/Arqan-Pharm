"""Publish general B2B platform content, once per distinct message."""
import os, re, json, sys, urllib.request, urllib.parse, urllib.error
from zoneinfo import ZoneInfo
from datetime import datetime

PAGE = "734225076447525"
LINK = "https://arqanpharma11.github.io/Arqan-Pharm/?utm_source=facebook&utm_medium=organic&utm_campaign=arqan_intro"
MESSAGES = [
    "أركان فارم | منصة إلكترونية لتجهيز طلبات الصيدليات المرخصة. تصفح الكتالوج وراجع الأسعار والتوافر قبل الطلب.",
    "بتجهز طلبية صيدليتك؟ مع أركان فارم تقدر تبحث في الكتالوج وتقارن الأسعار والخصومات المعروضة.",
    "لأصحاب الصيدليات المرخصة: راجع احتياجات صيدليتك من خلال أركان فارم، وتأكد من توافر الأصناف قبل الطلب.",
    "وفّر وقت تجهيز طلبية صيدليتك. تصفح منصة أركان فارم من الموبايل أو الكمبيوتر."
]
def choose(posts, day):
    used = {p.get("message","") for p in posts}
    if any(str(p.get("created_time",""))[:10] == day for p in posts):
        return None
    return next((m+"\n"+LINK for m in MESSAGES if m+"\n"+LINK not in used), None)
def main():
    page=os.environ.get("META_PAGE_ID","")
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    version=os.environ.get("META_GRAPH_VERSION","v27.0")
    if page != PAGE or not token or not re.fullmatch(r"v[0-9]+\.0",version):
        print("Invalid configuration"); return 1
    base=f"https://graph.facebook.com/{version}"
    def call(path, body=None):
        req=urllib.request.Request(base+path,data=None if body is None else urllib.parse.urlencode(body).encode(),headers={"Authorization":"Bearer "+token})
        with urllib.request.urlopen(req,timeout=25) as response:
            return json.load(response)
    try:
        if str(call(f"/{page}?fields=id").get("id")) != PAGE:
            print("Page identity mismatch"); return 1
        feed=call(f"/{page}/published_posts?fields=id,message,created_time&limit=100")
        if not isinstance(feed.get("data"),list) or feed.get("paging",{}).get("next"):
            print("Feed incomplete; stop to avoid duplicates"); return 1
        message=choose(feed["data"],datetime.now(ZoneInfo("Africa/Cairo")).date().isoformat())
        if not message:
            print("No new approved message; skip"); return 0
        result=call(f"/{page}/feed",{"message":message,"published":"true"})
        post=result.get("id","")
        if not re.fullmatch(PAGE+r"_[0-9]+",post):
            print("Unexpected response; inspect page"); return 1
        print("Public post created:",post)
        return 0
    except urllib.error.HTTPError as exc:
        try:
            e=json.load(exc).get("error",{})
            print("Meta HTTP",exc.code,"code",int(e.get("code",0)))
        except (ValueError,TypeError,OSError):
            print("Meta HTTP",exc.code)
        return 1
    except (OSError,ValueError):
        print("Request failed; inspect page before retry"); return 1
if __name__=="__main__":
    sys.exit(main())
