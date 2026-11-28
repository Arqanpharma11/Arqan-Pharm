"""Respond only to recent inbound Messenger FAQ messages. Default audit, no identity logging."""
import os, sys, json, re, runpy, urllib.request, urllib.error
from pathlib import Path
from datetime import datetime, timezone, timedelta
PAGE="734225076447525"
suggest=runpy.run_path(str(Path(__file__).with_name("arqan-facebook-reply-drafts.py")))["suggest"]
def candidate(messages,now):
    if not messages:return None
    try:
        latest=max(messages,key=lambda m:datetime.fromisoformat(m["created_time"].replace("Z","+00:00")))
        sender=latest["from"]["id"]
        stamp=datetime.fromisoformat(latest["created_time"].replace("Z","+00:00"))
        if sender==PAGE or not re.fullmatch(r"[0-9]+",sender):return None
        if not timedelta(0)<=now-stamp<timedelta(hours=23):return None
        reply=suggest(latest.get("message",""))["reply"]
        return (sender,reply) if reply else None
    except (ValueError,TypeError,KeyError):return None
def main():
    now=datetime.now(timezone.utc)
    if "--test" in sys.argv:
        m={"created_time":now.isoformat(),"from":{"id":"123"},"message":"عايز أسجل"}
        assert candidate([m],now)
        assert not candidate([{**m,"from":{"id":PAGE}}],now)
        assert not candidate([{**m,"message":"عندي مشكلة"}],now)
        assert not candidate([{**m,"created_time":(now-timedelta(days=2)).isoformat()}],now)
        print("Messenger response safeguards passed");return 0
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    if not token or os.environ.get("META_PAGE_ID")!=PAGE:return 1
    live=os.environ.get("REPLY_MODE")=="live"
    def call(path,body=None):
        req=urllib.request.Request("https://graph.facebook.com/v27.0/"+path,data=None if body is None else json.dumps(body,ensure_ascii=False).encode(),headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"})
        with urllib.request.urlopen(req,timeout=20) as r:return json.load(r)
    stats={"checked":0,"eligible":0,"sent":0}
    try:
        if call("me?fields=id").get("id")!=PAGE:return 1
        conversations=call(PAGE+"/conversations?platform=messenger&fields=id&limit=20")
        for c in conversations["data"]:
            cid=c.get("id","")
            if not re.fullmatch(r"[A-Za-z0-9_-]+",cid):continue
            messages=call(cid+"/messages?fields=id,from,created_time,message&limit=10")
            stats["checked"]+=1
            choice=candidate(messages.get("data",[]),now)
            if not choice:continue
            stats["eligible"]+=1
            if live and stats["sent"]<5:
                # Re-read the latest message to avoid responding after an agent reply.
                fresh=call(cid+"/messages?fields=id,from,created_time,message&limit=10")
                if fresh.get("data",[])!=messages.get("data",[]):continue
                sender,reply=choice
                result=call("me/messages",{"recipient":{"id":sender},"messaging_type":"RESPONSE","message":{"text":reply}})
                if not result.get("message_id"):raise ValueError("unconfirmed send")
                stats["sent"]+=1
        print("Messenger reply report:",json.dumps(stats),"mode","live" if live else "audit");return 0
    except urllib.error.HTTPError as e:
        try:err=json.load(e).get("error",{})
        except (ValueError,OSError):err={}
        print("Meta HTTP",e.code,"code",err.get("code"));return 1
    except (OSError,ValueError,KeyError,TypeError):
        print("Messenger operation failed; inspect before retry");return 1
if __name__=="__main__":sys.exit(main())
