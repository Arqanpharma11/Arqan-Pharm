"""Retrieve the current Facebook page profile image for review, without changing the page."""
import os,json,pathlib,urllib.request,urllib.error,urllib.parse,hashlib
from PIL import Image
PAGE="734225076447525"
def main():
    token=os.environ["META_PAGE_ACCESS_TOKEN"]
    assert os.environ["META_PAGE_ID"]==PAGE
    req=urllib.request.Request("https://graph.facebook.com/v27.0/"+PAGE+"?fields=id,picture.width(512).height(512)",headers={"Authorization":"Bearer "+token})
    with urllib.request.urlopen(req,timeout=20) as r:d=json.load(r)
    assert str(d["id"])==PAGE
    pic=d["picture"]["data"];assert not pic.get("is_silhouette")
    url=pic["url"];assert urllib.parse.urlsplit(url).scheme=="https"
    with urllib.request.urlopen(url,timeout=20) as r:raw=r.read(5000001)
    assert len(raw)<=5000000
    import io
    with Image.open(io.BytesIO(raw)) as im:
        im.load();assert min(im.size)>=128
        out=pathlib.Path("creative-output");out.mkdir(exist_ok=True)
        im.convert("RGB").save(out/"page-brand.png")
    digest=hashlib.sha256((out/"page-brand.png").read_bytes()).hexdigest()
    (out/"brand-review.json").write_text(json.dumps({"page_id":PAGE,"sha256":digest,"source":"current Facebook profile picture","status":"requires visual confirmation against approved green and gold logo"}))
    print("Profile image retrieved; SHA256:",digest)
if __name__=="__main__":
    try:main()
    except urllib.error.HTTPError as e:
        print("Brand retrieval failed, HTTP",e.code);raise SystemExit(1)
