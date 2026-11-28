"""Arabic FAQ reply drafts. Never send messages or infer stock, prices or medical advice."""
import re
import unicodedata

SITE = "https://arqanpharma11.github.io/Arqan-Pharm/"
def normalize(text):
    text=unicodedata.normalize("NFKC",str(text)).lower()
    text=re.sub(r"[\u064b-\u065f\u0670ـ]","",text)
    return text.translate(str.maketrans("أإآىة","ااايه"))
RULES=[
    ("registration", r"تسجيل|اسجل|حساب جديد|register|sign up", "أهلاً بحضرتك 💚 لتسجيل صيدليتك، افتح الموقع الرسمي واتبع خطوات التسجيل: "),
    ("discount", r"خصم|خصومات|سعر|اسعار|discount|price", "تقدر تراجع الأسعار والخصومات الحالية في كتالوج المنصة بعد تسجيل الدخول. الأسعار حسب البيانات المعروضة وقت الطلب: "),
    ("availability", r"نواقص|ناقص|متوفر|توافر|موجود|availability|stock", "ابحث عن الصنف داخل الكتالوج وراجع التوافر الحالي قبل إرسال الطلب. لا يمكن تأكيد مخزون صنف من خلال التعليق وحده: "),
    ("ordering", r"طلبيه|طلب|اوردر|order", "تقدر تختار الأصناف وتراجع طلب صيدليتك قبل إرساله من خلال المنصة: "),
    ("website", r"لينك|رابط|موقع|منصه|website|link", "ده رابط منصة أركان فارم الرسمي: "),
]
def suggest(text):
    t=normalize(text)
    if re.search(r"شكوي|مشكل|غلط|استرجاع|مرتجع|الغاء|فلوس|دفع|جرعه|اعراض|علاج|حامل|طفل|حساسيه|complaint|refund|dose|side effect",t):
        return {"intent":"human_review","reply":None}
    matches=[(name,reply) for name,pattern,reply in RULES if re.search(pattern,t)]
    if len(matches)!=1:
        return {"intent":"human_review","reply":None}
    name,reply=matches[0]
    return {"intent":name,"reply":reply+SITE}
if __name__=="__main__":
    import json,sys
    if len(sys.argv)>1:
        print(json.dumps(suggest(" ".join(sys.argv[1:])),ensure_ascii=False))
    else:
        assert suggest("عايز أسجل صيدلية")["intent"]=="registration"
        assert suggest("الخصومات كام")["intent"]=="discount"
        assert suggest("الصنف متوفر؟")["intent"]=="availability"
        assert suggest("لينك الموقع")["intent"]=="website"
        assert suggest("عندي مشكلة في الطلب")["reply"] is None
        assert suggest("جرعة الدواء كام")["reply"] is None
        assert suggest("الخصم والتوافر")["reply"] is None
        print("FAQ reply safety tests passed; no messages sent.")
