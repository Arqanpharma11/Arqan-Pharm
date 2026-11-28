"""Respond to clear public FAQ comments, once per comment, without unsolicited messages."""
import os,json,sys,re,runpy,urllib.request,urllib.parse,urllib.error
from pathlib import Path
from datetime import datetime,timezone,timedelta
PAGE="734225076447525"
suggest=runpy.run_path(str(Path(__file__).with_name("arqan-facebook-reply-drafts.py")))["suggest"]
def eligible(comment,now):
    if not comment.get("from",{}).get("id") or comment["from"]["id"]==PAGE:return False
    try: created=datetime.fromisoformat(comment["created_time"].replace("Z","+00:00"))
    except (ValueError,KeyError,TypeError):return False
    return timedelta(0)<=now-created<=timedelta(hours=24) and bool(suggest(comment.get("message",""))["reply"])
def main():
    if "--test" in sys.argv:
        now=datetime.now(timezone.utc)
        c={"from":{"id":"123"},"created_time":now.isoformat(),"message":"عايز أسجل"}
        assert eligible(c,now)
        assert not eligible({**c,"from":{"id":PAGE}},now)
        assert not eligible({**c,"message":"عندي مشكلة"},now)
        assert not eligible({**c,"created_time":(now-timedelta(days=2)).isoformat()},now)
        print("Comment safety tests passed");return 0
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    if not token or os.environ.get("META_PAGE_ID")!=PAGE:return 1
    live=os.environ.get("REPLY_MODE")=="live"
    def call(path,body=None):
        req=urllib.request.Request("https://graph.facebook.com/v27.0/"+path,data=None if body is None else urllib.parse.urlencode(body).encode(),headers={"Authorization":"Bearer "+token})
        with urllib.request.urlopen(req,timeout=20) as response:return json.load(response)
    def valid_id(value):return isinstance(value,str) and bool(re.fullmatch(r"[0-9]+(?:_[0-9]+)?",value))
    try:
        if call("me?fields=id").get("id")!=PAGE:return 1
        posts=call(PAGE+"/published_posts?fields=id&limit=10")
        stats={"eligible":0,"sent":0,"skipped":0}
        now=datetime.now(timezone.utc)
        for p in posts["data"]:
            if not valid_id(p.get("id")) or not p["id"].startswith(PAGE+"_"):continue
            comments=call(p["id"]+"/comments?fields=id,message,from,created_time&filter=toplevel&limit=100")
            if comments.get("paging",{}).get("next"):
                stats["skipped"]+=1;continue
            for c in comments["data"]:
                if not eligible(c,now) or not valid_id(c.get("id")):continue
                replies=call(c["id"]+"/comments?fields=id,from&limit=100")
                if replies.get("paging",{}).get("next") or any(not x.get("from",{}).get("id") or x["from"]["id"]==PAGE for x in replies["data"]):
                    stats["skipped"]+=1;continue
                stats["eligible"]+=1
                if live and stats["sent"]<5:
                    result=call(c["id"]+"/comments",{"message":suggest(c["message"])["reply"]})
                    if not valid_id(result.get("id")):raise ValueError("unconfirmed reply")
                    stats["sent"]+=1
        print("Comment reply report:",json.dumps(stats),"mode", "live" if live else "audit")
        return 0
    except urllib.error.HTTPError as e:
        try: err=json.load(e).get("error",{})
        except (ValueError,OSError):err={}
        print("Meta HTTP",e.code,"code",err.get("code"));return 1
    except (OSError,ValueError,TypeError,KeyError):
        print("Comment operation failed; inspect before retry");return 1
if __name__=="__main__":sys.exit(main())
