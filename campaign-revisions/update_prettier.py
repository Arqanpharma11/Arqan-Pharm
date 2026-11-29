import json
import os
import time
import requests

page = os.environ["PAGE"]
post = page + "_122151821445002768"
client = requests.Session()
client.headers["Authorization"] = "Bearer " + os.environ["PAGE_TOKEN"]
base = "https://graph.facebook.com/v27.0/"

def graph(method, path, **kwargs):
    response = client.request(method, base + path, timeout=45, **kwargs)
    result = response.json()
    if "error" in result:
        error = result["error"]
        raise RuntimeError(f"Meta {error.get('code')}/{error.get('error_subcode')}: {error.get('message')}")
    response.raise_for_status()
    return result

def read():
    return graph("GET", post, params={"fields":"id,is_published,message,permalink_url,attachments{target,subattachments{target}}"})

def photo_ids(record):
    ids = []
    for attachment in record["attachments"]["data"]:
        children = attachment.get("subattachments", {}).get("data") or [attachment]
        ids.extend(str(child.get("target", {}).get("id")) for child in children)
    return ids

before = read()
assert before["is_published"] and "utm_campaign=prettier_winter_2026" in before["message"]
assert photo_ids(before) == ["122151821427002768"], "Post artwork has already changed"
with open("campaign-revisions/prettier-winter-v2.jpg", "rb") as image:
    photo = graph("POST", page + "/photos", data={"published":"false"}, files={"source":("prettier.jpg",image,"image/jpeg")})["id"]
print("Staged photo", photo, flush=True)
graph("POST", post, data={"attached_media":json.dumps([{"media_fbid":photo}]), "message":before["message"]})
for attempt in range(5):
    after = read()
    if after["id"] == before["id"] and after["is_published"] and after["message"] == before["message"] and photo_ids(after) == [photo]:
        print("Verified replacement:", after["permalink_url"], flush=True)
        break
    time.sleep(3)
else:
    raise RuntimeError("Photo replacement was not verified")
