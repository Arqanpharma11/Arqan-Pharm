"""Publish a branded platform-awareness photo; no stock or drug claims."""
import os,json,urllib.request,urllib.parse,urllib.error,uuid,sys,pathlib
PAGE="734225076447525"
CAPTION="بتحضّر طلبية الصيدلية؟ ابدأ بالأصناف اللي محتاج تجدّدها.\nافتح كتالوج أركان فارم، وابحث باسم الصنف، وراجع العبوة وحدّد الكمية. ولما تخلّص، راجع طلبيتك وابعتها من بوابة الصيدلي.\nللصيدليات المرخّصة في مصر.\nhttps://arqanpharma11.github.io/Arqan-Pharm/?utm_source=facebook&utm_medium=organic&utm_campaign=catalog-order-guide-20261129"
def main():
    photo=pathlib.Path("campaign-revisions/catalog-order-guide.png").read_bytes()
    assert photo.startswith(b"\x89PNG\r\n\x1a\n")
    if "--test" in sys.argv:return
    token=os.environ["META_PAGE_ACCESS_TOKEN"]
    assert os.environ["META_PAGE_ID"]==PAGE
    base="https://graph.facebook.com/v27.0/"
    def call(path,body=None,ctype=None):
        h={"Authorization":"Bearer "+token}
        if ctype:h["Content-Type"]=ctype
        with urllib.request.urlopen(urllib.request.Request(base+path,data=body,headers=h),timeout=30) as r:return json.load(r)
    assert str(call("me?fields=id").get("id"))==PAGE
    prev=call(PAGE+"/published_posts?fields=id,message,permalink_url&limit=100")
    assert "data" in prev
    for p in prev["data"]:
        if "utm_campaign=catalog-order-guide-20261129" in p.get("message",""):
            print("Existing campaign:",p.get("permalink_url"));return
    b=uuid.uuid4().hex
    parts=[]
    for k,v in {"caption":CAPTION,"published":"true"}.items():
        parts.append(f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode())
    parts.append(f"--{b}\r\nContent-Disposition: form-data; name=\"source\"; filename=\"arqan.png\"\r\nContent-Type: image/png\r\n\r\n".encode()+photo+b"\r\n")
    result=call(PAGE+"/photos",b"".join(parts)+f"--{b}--\r\n".encode(),"multipart/form-data; boundary="+b)
    print("Photo ID:",result.get("id"),"Post ID:",result.get("post_id"))
    post=result.get("post_id")
    if not post:raise RuntimeError("No post ID; inspect page before retrying")
    verified=call(post+"?fields=id,permalink_url,is_published")
    print("Verification:",json.dumps(verified))
    assert verified.get("is_published") is True and verified.get("permalink_url")
if __name__=="__main__":
    try:main()
    except urllib.error.HTTPError as e:
        try:
            d=json.load(e).get("error",{});print("Meta HTTP",e.code,"code",d.get("code"),"subcode",d.get("error_subcode"))
        except Exception:print("Meta HTTP",e.code)
        sys.exit(1)
