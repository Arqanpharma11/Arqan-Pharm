"""Configure Messenger greeting only; preserve existing menus and webhook integrations."""
import os,json,sys,urllib.request,urllib.error
PAGE="734225076447525"
GREETING="أهلاً بك في أركان فارم. يسعدنا مساعدتك في تسجيل صيدليتك والوصول إلى منصتنا."
def main():
    if "--test" in sys.argv:
        assert len(GREETING)<=160
        print("Greeting validation passed")
        return 0
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    if not token or os.environ.get("META_PAGE_ID")!=PAGE:
        print("Invalid configuration");return 1
    base="https://graph.facebook.com/v27.0/"
    def call(path,body=None):
        req=urllib.request.Request(base+path,data=None if body is None else json.dumps(body,ensure_ascii=False).encode("utf-8"),headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"})
        with urllib.request.urlopen(req,timeout=25) as response:
            return json.load(response)
    try:
        if call("me?fields=id").get("id")!=PAGE:
            print("Identity mismatch");return 1
        path="me/messenger_profile"
        desired={"locale":"default","text":GREETING}
        before=call(path+"?fields=greeting").get("data",[])
        greetings=before[0].get("greeting",[]) if before else []
        if not isinstance(greetings,list):
            print("Unrecognized greeting; no write");return 1
        updated=[{"locale":g["locale"],"text":g["text"]} for g in greetings if g.get("locale")!="default" and "locale" in g and "text" in g]+[desired]
        if desired not in greetings:
            print("Attempting greeting write; locale count:",len(updated))
            result=call(path,{"greeting":updated})
            if result.get("result")!="success" and result.get("success") is not True:
                print("Write not confirmed");return 1
        after=call(path+"?fields=greeting").get("data",[])
        verified=bool(after and desired in after[0].get("greeting",[]))
        print("Messenger greeting verified:",verified)
        return 0 if verified else 1
    except urllib.error.HTTPError as e:
        try: err=json.load(e).get("error",{})
        except (ValueError,OSError): err={}
        print("Meta HTTP",e.code,"code",err.get("code"),"subcode",err.get("error_subcode"));return 1
    except (ValueError,TypeError,OSError):
        print("Request failed");return 1
if __name__=="__main__":sys.exit(main())
