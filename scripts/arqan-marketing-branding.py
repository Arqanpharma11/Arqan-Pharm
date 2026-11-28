"""Apply official branding assets to the confirmed Meta Page, on manual request."""
import os, json, sys, urllib.request, urllib.parse, urllib.error, re
PAGE = "734225076447525"
ROOT = "https://raw.githubusercontent.com/Arqanpharma11/Arqan-Pharm/main/"
ASSETS = {"profile":"icon-512.png","cover":"og-preview.png"}
def main():
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    page=os.environ.get("META_PAGE_ID","")
    mode=os.environ.get("BRAND_MODE","check")
    if page!=PAGE or not token or mode not in ("check","profile","cover","description"):
        print("Invalid configuration"); return 1
    def call(path, data=None):
        req=urllib.request.Request("https://graph.facebook.com/v27.0/"+path, data=None if data is None else urllib.parse.urlencode(data).encode(), headers={"Authorization":"Bearer "+token})
        with urllib.request.urlopen(req,timeout=30) as response:
            return json.load(response)
    try:
        before=call(page+"?fields=id,cover,picture,about,website")
        if str(before.get("id"))!=PAGE:
            print("Page identity mismatch"); return 1
        if mode=="check":
            print("Page branding read successful. No writes."); return 0
        if mode=="description":
            about="أركان فارم | منصة إلكترونية لتجهيز طلبات الصيدليات المرخصة بأسعار الجملة، ومراجعة الخصومات وتوافر الأصناف."
            website="https://arqanpharma11.github.io/Arqan-Pharm/"
            result=call(page,{"about":about,"website":website})
            after=call(page+"?fields=id,about,website")
            ok=after.get("about")==about and str(after.get("website","")).rstrip("/")==website.rstrip("/")
            print("Page description and website verified:",ok)
            return 0 if ok else 1
        asset=ROOT+ASSETS[mode]
        with urllib.request.urlopen(asset,timeout=20) as response:
            if response.read(8)!=b"\x89PNG\r\n\x1a\n":
                print("Asset not PNG"); return 1
        upload=call(page+"/photos",{"url":asset,"published":"false"})
        photo=str(upload.get("id",""))
        if not photo.isdigit():
            print("Photo upload not confirmed"); return 1
        if mode=="profile":
            result=call(page+"/picture",{"photo":photo})
        else:
            result=call(page,{"cover":photo})
        if not (result.get("success") is True or result.get("id")):
            print("Brand update not confirmed; inspect page before retry"); return 1
        after=call(page+"?fields=id,cover,picture")
        if mode=="cover":
            verified=str(after.get("cover",{}).get("id",""))==photo
        else:
            old=before.get("picture",{}).get("data",{}).get("url")
            new=after.get("picture",{}).get("data",{}).get("url")
            verified=bool(new and new!=old)
        print("Brand update accepted; readback changed:",verified)
        return 0 if verified else 1
    except urllib.error.HTTPError as exc:
        try:
            e=json.load(exc).get("error",{})
            print("Meta HTTP",exc.code,"code",int(e.get("code",0)),"subcode",int(e.get("error_subcode",0)))
        except (ValueError,TypeError,OSError):
            print("HTTP",exc.code)
        return 1
    except (OSError,ValueError):
        print("Request failed; inspect page before retry"); return 1
if __name__=="__main__":
    sys.exit(main())
