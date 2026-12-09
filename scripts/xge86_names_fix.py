"""Hand fixes for the Appendix B name lists read by xge86_names.py (the OCR missed or misread a row), checked on the page images and the text copy.
SET: {list key: {row (1-based): name}}; FULL: {list key: [50 names]} for a list whose rows were lost."""
SET = {
    "GNOMEFEMALE": {27: "Oda"},
    "HALFORCMALE": {31: "Odorr", 49: "Yurk"},
    "TIEFLINGVIRTUE": {2: "Art"},
    "ELFCHILD": {13: "Eli", 46: "Traki", 49: "Wil"},
    "GNOMEMALE": {2: "Alvyn", 6: "Boddynock", 15: "Eldon"},
    "HALFLINGFEMALE": {23: "Lidda"},
    "TIEFLINGMALE": {20: "Iados"},
    "ARABICMALE": {35: "Nadir", 38: "Qadir"},
    "CHINESEMALE": {36: "Qiu"},
    "EGYPTIANMALE": {16: "Idu"},
    "ENGLISHFEMALE": {30: "Ida"},
    "ENGLISHMALE": {18: "Godfrey", 32: "Odo"},
    "GERMANFEMALE": {2: "Affra"},
    "GERMANMALE": {36: "Ott"},
    "NIGERCONGOFEMALE": {32: "Ndidi"},
    "NIGERCONGOMALE": {50: "Zuri"},
    "NORSEFEMALE": {2: "Arnbjorg"},
    "NORSEMALE": {33: "Liufr", 35: "Oddr"},
    "ROMANFEMALE": {2: "Aemilia"},
    "SPANISHFEMALE": {38: "Nilda"},
}
FULL = {
    "DRAGONBORNCLAN": """Akambherylliax Argenthrixus Baharoosh Beryntolthropal Bhenkumbyrznaax Caavylteradyn Chumbyxirinnish Clethtinthiallor Daardendrian Delmirev Dhyrktelonis Ebynichtomonis Esstyrlynn Fharngnarthnost Ghaallixirn Grrrmmballhyst Gygazzylyshrift Hashphronyxadyn Hshhsstoroth Imbixtellrhyst Jerynomonis Jharthraxyn Kerrhylon Kimbatuul Lhamboldennish Linxakasendalor Mohradyllion Mystan Nemmonis Norixius Ophinshtalajiir Orexijandilin Pfaphnyrennish Phrahdrandon Pyraxtallinost Qyxpahrgh Raghthroknaar Shestendeliath Skaarzborroosh Sumnarghthrysh Tiammanthyllish Turnuroth Umbyrphrael Vangdondalor Verthisathurgiesh Wivvyrholdalphiax Wystongjiir Xephyrbahnor Yarjerit Zzzxaaxthroth""".split(),
    "DWARFFEMALE": """Anbera Artin Audhild Balifra Barbena Bardryn Bolhild Dagnal Dariff Delre Diesa Eldeth Eridred Falkrunn Fallthra Finellen Gillydd Gunnloda Gurdis Helgret Helja Hlin Ilde Jarana Kathra Kilia Kristryd Liftrasa Marastyr Mardred Morana Nalaed Nora Nurkara Oriff Ovina Riswynn Sannl Therlin Thodris Torbera Tordrid Torgga Urshar Valida Vistra Vonana Werydd Whurdred Yurgunn""".split(),
}
INSERT = {  # list key: [(after this name, the name that was lost)]
    "MESOAMERICANMALE": [("Huemac", "Huitzilihuitl")],
    "SPANISHMALE": [("Domingo", "Enrique")],
}
APPEND = {"TIEFLINGMALE": ["Zephan"], "CELTICMALE": ["Turi"], "FRENCHFEMALE": ["Ysabel"], "SLAVICMALE": ["Zbignev"]}
RENAME = {"POLYNESIANMALE": {"Kana'l": "Kana'i"}, "GREEKFEMALE": {"Klytie": "Klytié"}, "FRENCHFEMALE": {"Amee": "Amée"}, "MESOAMERICANMALE": {"Cuauhtemoc": "Cuauhtémoc"}}


def fixed(key, names):
    if key in FULL:
        return list(FULL[key])
    out = list(names)
    for row, nm in SET.get(key, {}).items():
        out[row - 1] = nm
    for after, nm in INSERT.get(key, []):
        out.insert(out.index(after) + 1, nm)
    out.extend(APPEND.get(key, []))
    return [RENAME.get(key, {}).get(n, n) for n in out]
