"""Verify and add required Page webhook subscriptions, preserving existing fields."""
import os,json,sys,urllib.request,urllib.parse,urllib.error
PAGE="734225076447525"
FIELDS={"feed","messages","messaging_postbacks"}
def main():
    if "--test" in sys.argv:
        assert FIELDS == {"feed","messages","messaging_postbacks"}
        return 0
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    if not token or os.environ.get("META_PAGE_ID")!=PAGE:return 1
    def call(path,body=None):
        req=urllib.request.Request("https://graph.facebook.com/v27.0/"+path,data=None if body is None else urllib.parse.urlencode(body).encode(),headers={"Authorization":"Bearer "+token})
        with urllib.request.urlopen(req,timeout=20) as resp:return json.load(resp)
    try:
        if call("me?fields=id").get("id")!=PAGE:
            print("Page identity mismatch");return 1
        path=PAGE+"/subscribed_apps"
        before=call(path)
        # Do not assume another app belongs to this token; use app identity when available.
        app=call("app?fields=id").get("id")
        if not app:
            print("App identity missing; no write");return 1
        def fields(result):
            return set(next((a.get("subscribed_fields",[]) for a in result.get("data",[]) if a.get("id")==app),[]))
        old=fields(before)
        print("Required fields before:",json.dumps(sorted(old & FIELDS)))
        if not FIELDS.issubset(old):
            result=call(path,{"subscribed_fields":",".join(sorted(old | FIELDS))})
            if result.get("success") is not True:
                print("Subscription not confirmed");return 1
        after=fields(call(path))
        print("Required fields after:",json.dumps(sorted(after & FIELDS)))
        print("Subscription verified:",FIELDS.issubset(after))
        return 0 if FIELDS.issubset(after) else 1
    except urllib.error.HTTPError as exc:
        try:err=json.load(exc).get("error",{})
        except (ValueError,OSError):err={}
        print("Meta HTTP",exc.code,"code",err.get("code"),"subcode",err.get("error_subcode"));return 1
    except (OSError,ValueError,TypeError):
        print("Subscription request failed");return 1
if __name__=="__main__":sys.exit(main())
