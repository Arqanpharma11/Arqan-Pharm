"""Read public page comments, aggregate FAQ intent, never store customer identities or send replies."""
import os, json, sys, re, runpy, urllib.request, urllib.error
from pathlib import Path
from collections import Counter
suggest=runpy.run_path(str(Path(__file__).with_name("arqan-facebook-reply-drafts.py")))["suggest"]
PAGE="734225076447525"
def aggregate(messages):
    return dict(Counter(suggest(m)["intent"] for m in messages))
def main():
    if "--test" in sys.argv:
        assert aggregate(["عايز أسجل","الخصومات كام","عندي مشكلة"])=={"registration":1,"discount":1,"human_review":1}
        assert aggregate([])=={}
        print("Customer insight tests passed")
        return 0
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    if not token or os.environ.get("META_PAGE_ID")!=PAGE:
        print("Invalid configuration");return 1
    endpoint="initial"
    def get(path):
        nonlocal endpoint
        endpoint="published_posts" if "/published_posts?" in path else "comments"
        req=urllib.request.Request("https://graph.facebook.com/v27.0/"+path,headers={"Authorization":"Bearer "+token})
        with urllib.request.urlopen(req,timeout=20) as response:
            return json.load(response)
    try:
        posts=get(PAGE+"/published_posts?fields=id&limit=10")
        comments=[]; partial=bool(posts.get("paging",{}).get("next"))
        for p in posts["data"]:
            post=str(p.get("id",""))
            if not re.fullmatch(PAGE+r"_[0-9]+",post):
                raise ValueError("invalid post")
            batch=get(post+"/comments?fields=message&limit=100")
            partial=partial or bool(batch.get("paging",{}).get("next"))
            comments.extend(c.get("message","") for c in batch["data"])
        print(json.dumps({"posts_sampled":len(posts["data"]),"comments_sampled":len(comments),"topics":aggregate(comments),"truncated":partial},ensure_ascii=False))
        return 0
    except urllib.error.HTTPError as e:
        try:
            err=json.load(e).get("error",{})
            print("Meta diagnostic:",json.dumps({"endpoint":endpoint,"http":e.code,"code":err.get("code"),"subcode":err.get("error_subcode"),"type":err.get("type")}))
        except (ValueError,TypeError,OSError):
            print("Meta HTTP",e.code,"endpoint",endpoint)
        return 1
    except (ValueError,OSError,KeyError,TypeError):
        print("Read failed");return 1
if __name__=="__main__":
    sys.exit(main())
