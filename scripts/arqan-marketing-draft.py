import datetime
import json

# General platform promotion only; no drug-specific advertising or stock claims.
MESSAGES = [
    "صيدليتك تستاهل وقتك! أركان فارم منصة لتجهيز طلبات الصيدليات المرخصة. تصفح الكتالوج وراجع الأسعار والتوافر قبل الطلب.",
    "بتدور على صنف ناقص لصيدليتك؟ راجع الكتالوج على أركان فارم وتأكد من التوافر قبل تجهيز الطلب.",
    "قارن الخصومات والأسعار المتاحة لصيدليتك على أركان فارم، وجهز طلبك إلكترونياً."
]
BASE = "https://arqanpharma11.github.io/Arqan-Pharm/"
def draft(day):
    i = day.toordinal() % len(MESSAGES)
    return {"status":"draft", "budget_egp":0, "message":MESSAGES[i]+"\n"+BASE+"?utm_source=facebook&utm_medium=organic&utm_campaign=arqan_intro", "publish":False}
if __name__ == "__main__":
    print(json.dumps(draft(datetime.date.today()),ensure_ascii=False))
