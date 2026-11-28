"""Read-only service health checks. Never expose credentials or customer data."""
import os,json,time,sys,urllib.request,urllib.error
PAGE="734225076447525"
WORKER="https://arqan-facebook-assistant.mostafaalaaqweasdq123.workers.dev/"
FIELDS={"feed","messages","messaging_postbacks"}
def worker_ok(data):
    return data.get("online") is True and data.get("configured") is True
def subscription_ok(data,app):
    return bool(app) and any(str(a.get("id"))==str(app) and FIELDS.issubset(set(a.get("subscribed_fields",[]))) for a in data.get("data",[]))
def main():
    if "--test" in sys.argv:
        assert worker_ok({"online":True,"configured":True})
        assert not worker_ok({"online":True,"configured":False})
        assert subscription_ok({"data":[{"id":"1","subscribed_fields":list(FIELDS)}]},"1")
        assert not subscription_ok({"data":[{"id":"2","subscribed_fields":list(FIELDS)}]},"1")
        assert not subscription_ok({"data":[{"id":"1","subscribed_fields":["feed"]}]},"1")
        print("Health monitor unit checks passed");return 0
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    if not token or os.environ.get("META_PAGE_ID")!=PAGE:
        print("Missing or mismatched configuration");return 1
    report={}
    def check(name,url,predicate,auth=False):
        start=time.monotonic()
        try:
            req=urllib.request.Request(url,headers={"Authorization":"Bearer "+token,"Accept":"application/json"} if auth else {"User-Agent":"Arqan-Service-Health/1.1","Accept":"application/json","Cache-Control":"no-cache"})
            with urllib.request.urlopen(req,timeout=12) as r:data=json.load(r)
            report[name]={"ok":bool(predicate(data)),"probe_ms":round((time.monotonic()-start)*1000)}
            return data
        except urllib.error.HTTPError as e:
            detail={}
            if auth:
                try:detail=json.load(e).get("error",{})
                except (ValueError,OSError):pass
            report[name]={"ok":False,"http":e.code,"code":detail.get("code"),"subcode":detail.get("error_subcode")}
            if not auth and e.code in (401,403,429):
                report[name]["diagnosis"]="probe_denied_or_rate_limited; actual reply health unknown"
            if auth and detail.get("code")==190:
                report[name]["diagnosis"]="token rejected or expired; authorization renewal may be needed"
        except (OSError,ValueError,TypeError,KeyError):
            report[name]={"ok":False,"error":"probe_failed"}
        return {}
    graph="https://graph.facebook.com/v27.0/"
    check("worker",WORKER,worker_ok)
    check("github_page_token",graph+"me?fields=id",lambda d:str(d.get("id"))==PAGE,True)
    app=check("app_identity",graph+"app?fields=id",lambda d:bool(d.get("id")),True).get("id")
    check("subscriptions",graph+PAGE+"/subscribed_apps",lambda d:subscription_ok(d,app),True)
    check("comment_read",graph+PAGE+"/published_posts?fields=id,comments.limit(0).summary(true)&limit=1",lambda d:isinstance(d.get("data"),list),True)
    check("messenger_read",graph+PAGE+"/conversations?fields=id&limit=1",lambda d:isinstance(d.get("data"),list),True)
    ok=all(v["ok"] for v in report.values())
    print("Service health:",json.dumps(report))
    with open(os.environ.get("GITHUB_STEP_SUMMARY",os.devnull),"a",encoding="utf-8") as f:
        f.write("## Arqan service health\n\n| Probe | Result | Probe latency |\n|---|---|---|\n")
        for k,v in report.items():f.write(f"| {k} | {'PASS' if v['ok'] else 'FAIL'} | {v.get('probe_ms','n/a')} ms |\n")
        f.write("\nRead-only probes. A blocked Worker probe is not proof of downtime. Worker token validity and actual reply latency are not measured.\n")
    return 0 if ok else 1
if __name__=="__main__":sys.exit(main())
