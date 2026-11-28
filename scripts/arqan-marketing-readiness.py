"""Prepare Facebook page onboarding content without resuming marketing."""
import os, json, sys, re, urllib.request, urllib.parse, urllib.error

PAGE = "734225076447525"
SITE = "https://arqanpharma11.github.io/Arqan-Pharm/"
INTRO = """أهلاً بكم في أركان فارم | Arqan Pharm 💚

منصة إلكترونية مخصصة للصيدليات المرخصة لتجهيز طلبياتها بسهولة، ومراجعة أسعار الجملة والخصومات وتوافر الأصناف.

ابدأ من الموقع الرسمي:
""" + SITE + """

تصفح الكتالوج، راجع بيانات الأصناف، وجهز طلب صيدليتك إلكترونياً.
التوافر والأسعار وفق البيانات المعروضة وقت الطلب."""
FAQ = [
    {"question":"إزاي أسجل صيدليتي؟","answer":"افتح الموقع الرسمي واتبع خطوات تسجيل الصيدلية: "+SITE},
    {"question":"إزاي أعرف الخصومات؟","answer":"راجع الأسعار والخصومات المعروضة في كتالوج المنصة بعد تسجيل الدخول."},
    {"question":"إزاي أعرف النواقص المتوفرة؟","answer":"ابحث عن الصنف في الكتالوج وتأكد من التوافر قبل إرسال الطلب."},
    {"question":"إزاي أجهز الطلبية؟","answer":"أضف الأصناف المطلوبة إلى الطلب وراجع بياناته قبل الإرسال."}
]
def main():
    mode=os.environ.get("READINESS_MODE","audit")
    if mode=="drafts":
        print(json.dumps({"intro":INTRO,"faq":FAQ,"website":SITE},ensure_ascii=False))
        return 0
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    if os.environ.get("META_PAGE_ID")!=PAGE or not token or mode not in ("audit","intro","analytics"):
        print("Invalid configuration"); return 1
    def call(path, body=None):
        req=urllib.request.Request("https://graph.facebook.com/v27.0/"+path, data=None if body is None else urllib.parse.urlencode(body).encode(), headers={"Authorization":"Bearer "+token})
        with urllib.request.urlopen(req,timeout=25) as response:
            return json.load(response)
    try:
        info=call(PAGE+"?fields=id,about,website")
        if str(info.get("id"))!=PAGE:
            print("Page identity mismatch"); return 1
        if str(info.get("website","")).rstrip("/")!=SITE.rstrip("/"):
            print("Official website mismatch"); return 1
        feed=call(PAGE+"/published_posts?fields=id,message,created_time&limit=100")
        posts=feed.get("data")
        if not isinstance(posts,list) or feed.get("paging",{}).get("next"):
            print("Feed incomplete"); return 1
        print("Official website confirmed; posts examined:",len(posts))
        if mode=="analytics":
            totals={"posts":len(posts),"reactions":0,"comments":0,"shares":0,"measured":0}
            for p in posts[:20]:
                post=str(p.get("id",""))
                if not re.fullmatch(PAGE+r"_[0-9]+",post):
                    continue
                metrics=call(post+"?fields=reactions.limit(0).summary(true),comments.limit(0).summary(true),shares")
                for key in ("reactions","comments"):
                    totals[key]+=int(metrics.get(key,{}).get("summary",{}).get("total_count",0))
                totals["shares"]+=int(metrics.get("shares",{}).get("count",0))
                totals["measured"]+=1
            print("Aggregate engagement:",json.dumps(totals))
            return 0
        if mode=="audit":
            print("Audit only; no writes."); return 0
        existing=next((p for p in posts if p.get("message")==INTRO),None)
        if existing:
            print("Intro already exists:",existing.get("id")); return 0
        result=call(PAGE+"/feed",{"message":INTRO,"published":"true"})
        post=str(result.get("id",""))
        if not re.fullmatch(PAGE+r"_[0-9]+",post):
            print("Post response not confirmed; inspect page before retry"); return 1
        print("Intro published:",post)
        return 0
    except urllib.error.HTTPError as exc:
        try:
            error=json.load(exc).get("error",{})
            print("Meta HTTP",exc.code,"code",int(error.get("code",0)))
        except (ValueError,TypeError,OSError):
            print("Meta HTTP",exc.code)
        return 1
    except (OSError,ValueError):
        print("Request failed; inspect page before retry"); return 1
if __name__=="__main__":
    sys.exit(main())
