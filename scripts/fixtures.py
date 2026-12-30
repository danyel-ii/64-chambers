from clarity_atlas.model import *

out = Path("shared/fixtures")


def dump(name, a):
    (out / (name + ".json")).write_text(json.dumps(a, ensure_ascii=False, indent=2))


for de in [False, True]:
    a = new(True)
    a["title"] = "Mein Jahr" if de else "A year in focus"
    a["focalAspiration"] = (
        "Ich lebe neugierig und mit Muße.\nGrüße 🌿"
        if de
        else "I live with curiosity and room to breathe.\n🌿"
    )
    for p, label, state, icon in zip(
        P,
        (
            "Garten Musik Familie Lesen Zuhause Handwerk Wege Schreiben"
            if de
            else "Garden Music Family Reading Home Craft Trails Writing"
        ).split(),
        (
            "Ich kenne meine Pflanzen|Ich höre aufmerksam zu|Wir sind einander nah|Ich verstehe neue Ideen|Ich habe Raum zum Denken|Ich arbeite mit ruhiger Hand|Ich kenne die Landschaft|Ich finde eigene Worte"
            if de
            else "I know my plants well|I listen closely|We feel connected|I understand new ideas|I have space to think|My hands work steadily|I know the landscape|I write in my own voice"
        ).split("|"),
        "Leaf Sun Users BookOpen House Shapes Sprout Palette".split(),
    ):
        d = a["domains"][p]
        d.update(label=label, aspiration=state + ".", icon=icon)
    if not de:
        dump("partial.en", a)
    for p, d in a["domains"].items():
        for q, x in d["actions"].items():
            x.update(
                statement=f"Test {p} · {q}\n"
                + ("Prüffeld ß" if de else "Fixture only"),
                confirmed=True,
                smart={k: f"{k} {p}/{q}" for k in SMART},
            )
    dump("complete.de" if de else "complete.en", a)
a["schemaVersion"] = 3
dump("invalid/future", a)
a["schemaVersion"] = 1
del a["domains"]["E"]
dump("invalid/missing", a)

for de in [False, True]:
    a = new()
    a["title"] = "Offenes Atelier" if de else "Open studio"
    a["focalAspiration"] = (
        "Ich zeige zwölf Gemälde in meiner ersten Einzelausstellung."
        if de
        else "I open my first solo exhibition with twelve paintings."
    )
    pr = a["practice"]
    pr["plan"]["target"] = "2027-10-15"
    pr["plan"]["why"] = (
        "Ich möchte meine Nachbarschaft mit neuen Augen sehen."
        if de
        else "I want to see my neighbourhood with fresh eyes."
    )
    labels = (
        "Werkreihe Farbe Atelier Zeit Rahmen Raum Publikum Finanzen"
        if de
        else "Body_of_work Colour Studio Time Framing Venue Audience Budget"
    ).split()
    for p, label, icon in zip(
        P, labels, "Shapes Palette House Sun BookOpen Leaf Users Wallet".split()
    ):
        a["domains"][p].update(label=label.replace("_", " "), icon=icon)
    d = a["domains"]["NW"]
    d["aspiration"] = (
        "Zwölf Bilder im Dialog" if de else "Twelve paintings in conversation"
    )
    x = d["actions"]["NW"]
    x.update(
        title="Freitagsstudie" if de else "Friday study",
        statement="Sechs Wochen lang schließe ich jeden Freitag eine kleine Studie ab."
        if de
        else "Finish one small study every Friday for six weeks.",
        confirmed=True,
    )
    x["smart"] = dict(
        zip(
            SMART,
            [
                "Eine Studie malen",
                "Eine pro Woche",
                "Freier Vormittag",
                "Farbideen für die Serie erproben",
                "Sechs Freitage",
            ]
            if de
            else [
                "Paint one study",
                "One per week",
                "Free mornings",
                "Explore colours for my series",
                "Six Fridays",
            ],
        )
    )
    pr["schedule"]["NW/NW"] = dict(mode="weekly", start="2027-01-01")
    pr["days"]["2027-01-01"] = dict(
        morning="Atelier" if de else "Studio",
        actual="",
        good="",
        again="",
        marks={"NW/NW": dict(statement=x["statement"], result="done")},
    )
    d["actions"]["E"]["statement"] = "Skizzen ordnen" if de else "Sort my sketches"
    dump("harada.de" if de else "harada.en", a)
