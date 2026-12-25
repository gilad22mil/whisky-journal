# report.py – דוח קצר על יומן הוויסקי
#
# איך מריצים (בטרמינל, מתוך תיקיית הפרויקט):
#     python report.py                    ← קורא את whisky-journal.json
#     python report.py קובץ-אחר.json      ← קורא קובץ שתבחר
#
# אם whisky-journal.json לא קיים, הסקריפט לוקח את קובץ הייצוא הכי חדש
# (whisky-journal-YYYY-MM-DD.json) מאותה תיקייה.

# ---------- ייבוא (import) ----------
# "import" מביא כלים מוכנים שמגיעים עם Python, כמו להוציא כלי מארגז כלים.
import json                 # קריאה של קבצי JSON (הפורמט שבו היומן מייצא)
import sys                  # גישה למה שהקלדת אחרי שם הסקריפט, ויציאה מסודרת
from pathlib import Path    # עבודה נוחה עם נתיבים של קבצים ותיקיות


# ---------- פונקציה: מציאת הקובץ ----------
# פונקציה (def) היא "מתכון" עם שם: כותבים אותו פעם אחת וקוראים לו מתי שצריך.
def find_file():
    # sys.argv היא רשימה של מה שהוקלד: [0] הוא שם הסקריפט, [1] הוא המילה הבאה.
    if len(sys.argv) > 1:
        return Path(sys.argv[1])

    # __file__ הוא הנתיב של הסקריפט עצמו; parent = התיקייה שבה הוא נמצא.
    folder = Path(__file__).parent
    default = folder / "whisky-journal.json"   # הסימן / מחבר תיקייה ושם קובץ
    if default.exists():
        return default

    # glob מוצא את כל הקבצים שמתאימים לתבנית (* = "כל דבר").
    # sorted ממיין לפי השם, ובגלל שהתאריך בשם הוא YYYY-MM-DD, האחרון הוא החדש ביותר.
    exports = sorted(folder.glob("whisky-journal-*.json"))
    if exports:
        print(f"(לא נמצא whisky-journal.json, משתמש בקובץ החדש ביותר: {exports[-1].name})")
        return exports[-1]   # [-1] = האיבר האחרון ברשימה

    return default   # לא נמצא כלום; השגיאה תוצג בשלב הקריאה


# ---------- פונקציה: קריאת הטעימות מהקובץ ----------
def load_tastings(path):
    # try / except: "נסה לעשות את זה, ואם יש תקלה – אל תקרוס, תטפל בה".
    try:
        # with ... open פותח את הקובץ וסוגר אותו לבד בסוף.
        # encoding="utf-8" חשוב כדי שהעברית תיקרא נכון.
        with open(path, encoding="utf-8") as f:
            data = json.load(f)   # הופך את הטקסט של JSON למבנה נתונים של Python
    except FileNotFoundError:
        print(f"לא מצאתי את הקובץ: {path}")
        sys.exit(1)   # יציאה מהסקריפט. 1 = "הסתיים עם שגיאה"
    except json.JSONDecodeError:
        print(f"הקובץ {path} אינו JSON תקין.")
        sys.exit(1)

    # קובץ ייצוא של היומן הוא מילון (dict) עם המפתח "tastings".
    # isinstance בודק מאיזה סוג הערך: dict = מילון, list = רשימה.
    if isinstance(data, dict):
        data = data.get("tastings", [])   # get מחזיר [] אם המפתח לא קיים

    if not isinstance(data, list):
        print("לא מצאתי רשימת טעימות בקובץ.")
        sys.exit(1)

    # "list comprehension": דרך קצרה לבנות רשימה חדשה מרשימה קיימת.
    # כאן: משאירים רק פריטים שהם מילון ויש להם שם.
    return [t for t in data if isinstance(t, dict) and t.get("name")]


# ---------- פונקציה: הציון של טעימה כמספר ----------
def score_of(tasting):
    # ביומן הציון נשמר כטקסט ("80"), ולפעמים הוא ריק (""). צריך מספר כדי לחשב.
    value = str(tasting.get("score", "")).strip()   # strip מוריד רווחים מהקצוות
    if value == "":
        return None   # None = "אין ערך", כמו תא ריק בטבלה
    try:
        return float(value)   # float = מספר שיכול להיות עם נקודה עשרונית
    except ValueError:
        return None   # הציון לא מספר – מתייחסים אליו כאילו אין ציון


# ---------- החלק הראשי ----------
def main():
    # מוודא שהעברית תודפס נכון גם כשהפלט מועבר לקובץ או לתוכנה אחרת.
    sys.stdout.reconfigure(encoding="utf-8")

    path = find_file()
    tastings = load_tastings(path)

    print()
    print("=== דוח יומן הוויסקי ===")
    print()

    # 1. מספר טעימות. len סופר כמה איברים יש ברשימה.
    print(f"מספר טעימות: {len(tastings)}")

    if not tastings:
        print("היומן ריק – אין מה לחשב.")
        return   # return בלי ערך = "סיים את הפונקציה כאן"

    # רק הטעימות שיש להן ציון (ממוצע של טעימות בלי ציון לא הגיוני).
    scored = [t for t in tastings if score_of(t) is not None]

    # 2. ממוצע ציונים = סכום הציונים חלקי כמה ציונים יש.
    if scored:
        total = sum(score_of(t) for t in scored)
        average = total / len(scored)
        # :.1f = להציג עם ספרה אחת אחרי הנקודה (למשל 84.3)
        print(f"ממוצע ציונים: {average:.1f}  (מתוך {len(scored)} טעימות עם ציון)")
    else:
        print("ממוצע ציונים: אין טעימות עם ציון")

    # 3. הטעימה הטובה ביותר.
    # max מוצא את הגדול ביותר. key אומר "לפי מה להשוות" – כאן לפי הציון.
    # lambda היא פונקציה קטנה בלי שם, שנכתבת בשורה אחת.
    if scored:
        best = max(scored, key=lambda t: score_of(t))
        place = best.get("distillery") or "מזקקה לא ידועה"   # or = "אם הראשון ריק, קח את השני"
        print(f"הטעימה הטובה ביותר: {best['name']} ({place}) – ציון {score_of(best):g}")
        # :g מציג 90 ולא 90.0, אבל משאיר 87.5 כמו שהוא

    # 4. ממוצע לכל אזור.
    # מילון (dict) הוא כמו מגירות עם שמות: לכל אזור – רשימת הציונים שלו.
    by_region = {}
    for t in scored:   # for = "לכל טעימה ברשימה, תעשה את מה שמתחת"
        region = (t.get("region") or "").strip() or "ללא אזור"
        # setdefault: אם אין עדיין מגירה לאזור הזה, צור מגירה ריקה. ואז הוסף לה את הציון.
        by_region.setdefault(region, []).append(score_of(t))

    print()
    print("ממוצע לפי אזור:")
    if not by_region:
        print("  אין טעימות עם ציון")

    # מיון האזורים מהממוצע הגבוה לנמוך. items() נותן זוגות של (שם אזור, רשימת ציונים).
    # reverse=True = מהגדול לקטן.
    rows = sorted(by_region.items(), key=lambda item: sum(item[1]) / len(item[1]), reverse=True)
    for region, scores in rows:
        avg = sum(scores) / len(scores)
        # "if ... else" בתוך שורה: בוחר בין שני טקסטים לפי תנאי
        count = "טעימה אחת" if len(scores) == 1 else f"{len(scores)} טעימות"
        print(f"  {region}: {avg:.1f}  ({count})")

    print()


# השורה הזו אומרת: "תריץ את main רק כשמפעילים את הקובץ הזה ישירות".
# (אם קובץ אחר יעשה import ל-report, הדוח לא יודפס מעצמו.)
if __name__ == "__main__":
    main()
