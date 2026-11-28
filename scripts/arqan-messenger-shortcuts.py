"""Set a Messenger website shortcut without replacing existing custom menus."""
import os,json,sys,urllib.request,urllib.error
PAGE="734225076447525"
SITE="https://arqanpharma11.github.io/Arqan-Pharm/"
MENU={"locale":"default","composer_input_disabled":False,"call_to_actions":[{"type":"web_url","title":"زيارة منصة أركان فارم","url":SITE,"webview_height_ratio":"full"}]}
def main():
    if "--test" in sys.argv:
        assert len(MENU["call_to_actions"][0]["title"])<=30
        assert MENU["call_to_actions"][0]["url"].startswith("https://")
        return 0
    token=os.environ.get("META_PAGE_ACCESS_TOKEN","")
    if not token or os.environ.get("META_PAGE_ID")!=PAGE:return 1
    def call(path,body=None):
        req=urllib.request.Request("https://graph.facebook.com/v27.0/"+path,data=None if body is None else json.dumps(body,ensure_ascii=False).encode(),headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"})
        with urllib.request.urlopen(req,timeout=25) as response:return json.load(response)
    try:
        if call("me?fields=id").get("id")!=PAGE:return 1
        path="me/messenger_profile"
        data=call(path+"?fields=persistent_menu").get("data",[])
        old=data[0].get("persistent_menu",[]) if data else []
        if not isinstance(old,list):return 1
        if old:
            print("Existing menu preserved; manual review required")
            return 1
        profile=call(path+"?fields=get_started").get("data",[])
        if not any(d.get("get_started") for d in profile):
            result=call(path,{"get_started":{"payload":"ARQAN_GET_STARTED"}})
            if result.get("result")!="success" and result.get("success") is not True:
                print("Get started write not confirmed");return 1
        result=call(path,{"persistent_menu":[MENU]})
        if result.get("result")!="success" and result.get("success") is not True:return 1
        data=call(path+"?fields=persistent_menu").get("data",[])
        verified=any(a.get("url")==SITE for d in data for m in d.get("persistent_menu",[]) for a in m.get("call_to_actions",[]))
        print("Messenger website shortcut verified:",verified)
        return 0 if verified else 1
    except urllib.error.HTTPError as e:
        try: err=json.load(e).get("error",{})
        except (ValueError,OSError):err={}
        print("Meta HTTP",e.code,"code",err.get("code"),"subcode",err.get("error_subcode"));return 1
    except (OSError,ValueError,TypeError):return 1
if __name__=="__main__":sys.exit(main())
