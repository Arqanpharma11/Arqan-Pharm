"""Render a campaign from local pack photo; publish only with explicit evidence."""
import argparse,csv,json,pathlib,datetime,subprocess,sys,os,uuid,urllib.request,urllib.error,html,re
from PIL import Image
ROOT=pathlib.Path(".").resolve()
PAGE="734225076447525"
def safe(p):
    p=(ROOT/p).resolve()
    if ROOT not in p.parents or not p.is_file():raise ValueError("Missing local asset")
    return p
def render(c,out):
    pack=safe(c["pack_photo"]);logo=safe(c["logo"])
    for p in (pack,logo):
        with Image.open(p) as im: im.verify()
    def esc(v):return html.escape(v,quote=True)
    markup=f'''<html lang="ar"><meta charset="utf-8"><style>
    *{{box-sizing:border-box}}body{{margin:0;width:1080px;height:1080px;background:#074839;color:#fff;font-family:"Noto Sans Arabic",sans-serif;position:relative;overflow:hidden}}
    .glow{{position:absolute;inset:0;background:radial-gradient(ellipse at 30% 54%,#29866a,transparent 60%),linear-gradient(135deg,#07362b,#0b5343 70%,#092c26)}}
    .logo{{position:absolute;top:45px;right:48px;width:110px;height:110px;object-fit:contain}}
    .tag{{position:absolute;left:50px;top:60px;color:#e8d29a;font:600 25px sans-serif;letter-spacing:3px}}
    h1{{position:absolute;top:150px;right:55px;left:55px;text-align:right;font-size:60px;line-height:1.3;margin:0;direction:rtl}}
    .stage{{position:absolute;top:330px;left:165px;width:750px;height:500px;background:linear-gradient(145deg,#fff,#dcece5);border-radius:50px;box-shadow:0 35px 60px #001b1466;border:2px solid #d6b86c;display:flex;align-items:center;justify-content:center}}
    .stage img{{max-width:88%;max-height:88%;object-fit:contain}}
    .cta{{position:absolute;bottom:125px;right:55px;left:55px;text-align:center;font-size:34px;color:#f1dfad;direction:rtl}}
    footer{{position:absolute;bottom:45px;left:0;right:0;text-align:center;font-size:22px;color:#e0eae4}}
    </style><body><div class="glow"></div><img class="logo" src="{logo.as_uri()}"><div class="tag">ARQAN PHARM / PRODUCT SPOTLIGHT</div><h1>{esc(c["product"])}</h1><div class="stage"><img src="{pack.as_uri()}"></div><div class="cta">اكتشف تفاصيل الصنف على أركان فارم</div><footer>للصيدليات المرخصة • arqanpharma11.github.io/Arqan-Pharm</footer></body></html>'''
    from playwright.sync_api import sync_playwright
    p=out.with_suffix(".html");p.write_text(markup,encoding="utf-8")
    with sync_playwright() as w:
        b=w.chromium.launch(args=["--no-sandbox"]);page=b.new_page(viewport={"width":1080,"height":1080},device_scale_factor=1)
        page.goto(p.resolve().as_uri());page.evaluate("document.fonts.ready");assert page.locator("img").evaluate_all("imgs => imgs.every(i => i.complete && i.naturalWidth > 0)")
        page.screenshot(path=str(out));b.close()
    with Image.open(out) as im:assert im.size==(1080,1080)
def validate(c):
    assert re.fullmatch(r"[a-z0-9_-]{3,80}",c["campaign_id"])
    with open("docs/pdf-master-4489-2026-11-23.csv",encoding="utf-8-sig") as f:assert any(x["Product_Name_PDF"]==c["product"] for x in csv.DictReader(f)), "Not in master catalog"
    assert c["category"] in {"cosmetic", "otc_medicine", "child_milk"}
    if c["category"] != "cosmetic":
        clearance = c["public_advertising_clearance"]
        assert clearance["product"] == c["product"] and clearance["channel"] == "public_facebook"
        assert clearance["approved_artwork"] == c["approved_artwork"]
        assert clearance["reference"].strip() and clearance["source_url"].startswith("https://")
        assert datetime.date.fromisoformat(clearance["valid_through"]) >= datetime.datetime.now(datetime.timezone.utc).date()
    assert c["public_promotion_permitted"] is True and c["photo_verified"] is True and c["photo_rights_confirmed"] is True and c["official_logo_confirmed"] is True
    for k in ("stock_evidence","promotion_evidence","photo_evidence","market_evidence"):assert isinstance(c[k],str) and len(c[k].strip())>=12
    dt=datetime.datetime.fromisoformat(c["stock_checked_at"]);assert dt.tzinfo
    assert datetime.timedelta(0)<=datetime.datetime.now(datetime.timezone.utc)-dt<=datetime.timedelta(hours=24)
def publish(c,out):
    token=os.environ["META_PAGE_ACCESS_TOKEN"];assert os.environ["META_PAGE_ID"]==PAGE
    def call(path,data=None,ctype=None):
        h={"Authorization":"Bearer "+token}
        if ctype:h["Content-Type"]=ctype
        with urllib.request.urlopen(urllib.request.Request("https://graph.facebook.com/v27.0/"+path,data=data,headers=h),timeout=30) as r:return json.load(r)
    assert call("me?fields=id")["id"]==PAGE
    mark="utm_campaign="+c["campaign_id"]
    prev=call(PAGE+"/published_posts?fields=id,message,permalink_url,created_time&limit=100")
    assert "data" in prev
    for p in prev["data"]:
        if mark in p.get("message",""):print("Existing campaign:",p.get("permalink_url"));return
    caption=c["product"]+" | أركان فارم\nللصيدليات المرخصة: اكتشف تفاصيل الصنف ضمن كتالوج أركان فارم.\nhttps://arqanpharma11.github.io/Arqan-Pharm/?utm_source=facebook&utm_medium=organic&"+mark
    if c.get("caption"):
        caption = c["caption"].strip() + "\nhttps://arqanpharma11.github.io/Arqan-Pharm/?utm_source=facebook&utm_medium=organic&" + mark
    boundary=uuid.uuid4().hex;parts=[]
    for k,v in {"caption":caption,"published":"true"}.items():parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode())
    parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"source\"; filename=\"campaign.png\"\r\nContent-Type: image/png\r\n\r\n".encode()+out.read_bytes()+b"\r\n")
    result=call(PAGE+"/photos",b"".join(parts)+f"--{boundary}--\r\n".encode(),"multipart/form-data; boundary="+boundary)
    print("Photo ID:",result.get("id"),"Post ID:",result.get("post_id"))
    v=call(result["post_id"]+"?fields=id,permalink_url,is_published");assert v["is_published"] is True;print("Verified:",v["permalink_url"])
def main():
    a=argparse.ArgumentParser();a.add_argument("--test",action="store_true");a.add_argument("--publish",action="store_true");a.add_argument("--campaign",default="marketing/creative-campaign.json");args=a.parse_args()
    out=pathlib.Path("creative-output/campaign.png");out.parent.mkdir(exist_ok=True)
    if args.test:
        render({"product":"معاينة تصميم — غير مخصصة للنشر","pack_photo":"og-preview.png","logo":"icon-192.png"},out);print("Render test passed; preview only");return
    c=json.loads(safe(args.campaign).read_text());validate(c)
    if c.get("approved_artwork"):
        out = safe(c["approved_artwork"])
        with Image.open(out) as artwork:
            assert artwork.format == "PNG" and artwork.size == (1080, 1080)
            artwork.verify()
    else:
        render(c,out)
    if args.publish:publish(c,out)
if __name__=="__main__":
    try:main()
    except urllib.error.HTTPError as e:
        try:d=json.load(e).get("error",{});print("Meta HTTP",e.code,"code",d.get("code"),"subcode",d.get("error_subcode"))
        except Exception:print("Meta HTTP",e.code)
        sys.exit(1)
