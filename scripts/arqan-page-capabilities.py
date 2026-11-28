"""Check actual page capabilities without posting, messaging or changing settings."""
import os,json,sys,urllib.request,urllib.error
PAGE="734225076447525"
def main():
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    if not token or os.environ.get("META_PAGE_ID")!=PAGE:
        print("Invalid page configuration");return 1
    def get(path):
        req=urllib.request.Request("https://graph.facebook.com/v27.0/"+path,headers={"Authorization":"Bearer "+token})
        with urllib.request.urlopen(req,timeout=20) as resp:
            return json.load(resp)
    try:
        me=get("me?fields=id")
        if me.get("id")!=PAGE:
            print("Page identity mismatch");return 1
    except (OSError,ValueError):
        print("Page identity verification failed");return 1
    checks={"page_metadata":PAGE+"?fields=id,website,about","comment_access":PAGE+"/published_posts?fields=id,comments.limit(0).summary(true)&limit=5","messenger_read":PAGE+"/conversations?fields=id&limit=1","messenger_profile":PAGE+"/messenger_profile?fields=greeting,get_started,persistent_menu"}
    report={}
    for name,path in checks.items():
        try:
            get(path)
            report[name]={"read_access":True}
        except urllib.error.HTTPError as exc:
            try: err=json.load(exc).get("error",{})
            except (ValueError,TypeError,OSError): err={}
            report[name]={"read_access":False,"http":exc.code,"code":err.get("code"),"subcode":err.get("error_subcode")}
        except (OSError,ValueError):
            report[name]={"read_access":False,"error":"request_failed"}
    print("Page capability audit:",json.dumps(report))
    return 0 if all(v["read_access"] for v in report.values()) else 1
if __name__=="__main__":
    if "--test" in sys.argv:
        assert PAGE.isdigit()
        print("Audit configuration test passed")
    else: sys.exit(main())
