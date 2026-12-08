"""DMG pp. 267-268 (Firearms, Explosives, Alien Technology), typed from the page images because the scan's text layer is unreadable there
(rulebook.py build_all adds these three pages after Rest Variants). NOT proofread by a script: check them against the page images
(PDF pages 267 and 268 of reference/books/Dungeon Master's Guide.pdf) -- see CHECKLIST."""

D = "—"  # the book's dash for "no cost"


def typed_pages():
    firearms = [
        "If you want to model the swashbuckling style of The Three Musketeers and similar tales, you can introduce gunpowder weapons to your campaign that are associated with the Renaissance. Similarly, in a campaign where a spaceship has crashed or elements of modern-day Earth are present, futuristic or modern firearms might appear. The Firearms table provides examples of firearms from all three of those periods. The modern and futuristic items are priceless.",
        {"head": "Proficiency"},
        "It's up to you to decide whether a character has proficiency with a firearm. Characters in most D&D worlds wouldn't have such proficiency. During their downtime, characters can use the training rules in the Player's Handbook to acquire proficiency, assuming that they have enough ammunition to keep the weapons working while mastering their use.",
        {"head": "Properties"},
        "Firearms use special ammunition, and some of them have the burst fire or reload property.",
        "Ammunition. The ammunition of a firearm is destroyed upon use. Renaissance and modern firearms use bullets. Futuristic firearms are powered by a special type of ammunition called energy cells. An energy cell contains enough power for all the shots its firearm can make.",
        "Burst Fire. A weapon that has the burst fire property can make a normal single-target attack, or it can spray a 10-foot-cube area within normal range with shots. Each creature in the area must succeed on a DC 15 Dexterity saving throw or take the weapon's normal damage. This action uses ten pieces of ammunition.",
        "Reload. A limited number of shots can be made with a weapon that has the reload property. A character must then reload it using an action or a bonus action (the character's choice).",
        {"head": "Firearms"},
        {"table": [
            ["Renaissance Item", "Cost", "Damage", "Weight", "Properties"],
            ["Martial Ranged Weapons", "", "", "", ""],
            ["Pistol", "250 gp", "1d10 piercing", "3 lb.", "Ammunition (range 30/90), loading"],
            ["Musket", "500 gp", "1d12 piercing", "10 lb.", "Ammunition (range 40/120), loading, two-handed"],
            ["Ammunition", "", "", "", ""],
            ["Bullets (10)", "3 gp", D, "2 lb.", D],
        ]},
        {"table": [
            ["Modern Item", "Cost", "Damage", "Weight", "Properties"],
            ["Martial Ranged Weapons", "", "", "", ""],
            ["Pistol, automatic", D, "2d6 piercing", "3 lb.", "Ammunition (range 50/150), reload (15 shots)"],
            ["Revolver", D, "2d8 piercing", "3 lb.", "Ammunition (range 40/120), reload (6 shots)"],
            ["Rifle, hunting", D, "2d10 piercing", "8 lb.", "Ammunition (range 80/240), reload (5 shots), two-handed"],
            ["Rifle, automatic", D, "2d8 piercing", "8 lb.", "Ammunition (range 80/240), burst fire, reload (30 shots), two-handed"],
            ["Shotgun", D, "2d8 piercing", "7 lb.", "Ammunition (range 30/90), reload (2 shots), two-handed"],
            ["Ammunition", "", "", "", ""],
            ["Bullets (10)", D, D, "1 lb.", D],
        ]},
        {"table": [
            ["Futuristic Item", "Cost", "Damage", "Weight", "Properties"],
            ["Martial Ranged Weapons", "", "", "", ""],
            ["Laser pistol", D, "3d6 radiant", "2 lb.", "Ammunition (range 40/120), reload (50 shots)"],
            ["Antimatter rifle", D, "6d8 necrotic", "10 lb.", "Ammunition (range 120/360), reload (2 shots), two-handed"],
            ["Laser rifle", D, "3d8 radiant", "7 lb.", "Ammunition (range 100/300), reload (30 shots), two-handed"],
            ["Ammunition", "", "", "", ""],
            ["Energy cell", D, D, "5 oz.", D],
        ]},
    ]
    explosives = [
        "A campaign might include explosives from the Renaissance or the modern world (the latter are priceless), as presented in the Explosives table.",
        {"head": "Bomb"},
        "As an action, a character can light this bomb and throw it at a point up to 60 feet away. Each creature within 5 feet of that point must succeed on a DC 12 Dexterity saving throw or take 3d6 fire damage.",
        {"head": "Gunpowder"},
        "Gunpowder is chiefly used to propel a bullet out of the barrel of a pistol or rifle, or it is formed into a bomb. Gunpowder is sold in small wooden kegs and in water-resistant powder horns.",
        "Setting fire to a container full of gunpowder can cause it to explode, dealing fire damage to creatures within 10 feet of it (3d6 for a powder horn, 7d6 for a keg). A successful DC 12 Dexterity saving throw halves the damage. Setting fire to an ounce of gunpowder causes it to flare for 1 round, shedding bright light in a 30-foot radius and dim light for an additional 30 feet.",
        {"head": "Dynamite"},
        "As an action, a creature can light a stick of dynamite and throw it at a point up to 60 feet away. Each creature within 5 feet of that point must make a DC 12 Dexterity saving throw, taking 3d6 bludgeoning damage on a failed save, or half as much damage on a successful one.",
        "A character can bind sticks of dynamite together so they explode at the same time. Each additional stick increases the damage by 1d6 (to a maximum of 10d6) and the burst radius by 5 feet (to a maximum of 20 feet).",
        "Dynamite can be rigged with a longer fuse to explode after a set amount of time, usually 1 to 6 rounds. Roll initiative for the dynamite. After the set number of rounds goes by, the dynamite explodes on that initiative.",
        {"head": "Grenades"},
        "As an action, a character can throw a grenade at a point up to 60 feet away. With a grenade launcher, the character can propel the grenade up to 120 feet away.",
        "Each creature within 20 feet of an exploding fragmentation grenade must make a DC 15 Dexterity saving throw, taking 5d6 piercing damage on a failed save, or half as much damage on a successful one.",
        "One round after a smoke grenade lands, it emits a cloud of smoke that creates a heavily obscured area in a 20-foot radius. A moderate wind (at least 10 miles per hour) disperses the smoke in 4 rounds; a strong wind (20 or more miles per hour) disperses it in 1 round.",
        {"head": "Explosives"},
        {"table": [
            ["Renaissance Item", "Cost", "Weight"],
            ["Bomb", "150 gp", "1 lb."],
            ["Gunpowder, keg", "250 gp", "20 lb."],
            ["Gunpowder, powder horn", "35 gp", "2 lb."],
        ]},
        {"table": [
            ["Modern Item", "Cost", "Weight"],
            ["Dynamite (stick)", D, "1 lb."],
            ["Grenade, fragmentation", D, "1 lb."],
            ["Grenade, smoke", D, "2 lb."],
            ["Grenade launcher", D, "7 lb."],
        ]},
    ]
    alien = [
        "When adventurers find a piece of technology that isn't from their world or time period, the players might understand what the object is, but the characters rarely will. To simulate a character's ignorance about the technology, have the character make a series of Intelligence checks to figure it out.",
        "To determine how the technology works, a character must succeed on a number of Intelligence checks based on the complexity of the item: two successes for a simple item (such as a cigarette lighter, calculator, or revolver) and four successes for a complex item (such as a computer, chainsaw, or hovercraft). Then consult the Figuring Out Alien Technology table. Consider making the item break if a character fails four or more times before taking a long rest.",
        "A character who has seen an item used or has operated a similar item has advantage on Intelligence checks made to figure out its use.",
        {"head": "Figuring Out Alien Technology"},
        {"table": [
            ["Int. Check Total", "Result"],
            ["9 or lower", "One failure; one charge or use is wasted, if applicable; character has disadvantage on next check"],
            ["10–14", "One failure"],
            ["15–19", "One success"],
            ["20 or higher", "One success; character has advantage on next check"],
        ]},
    ]
    ch = "Optional Rules (DMG)"
    mk = lambda i, n, p, t: {"left": [], "id": i, "name": n, "chapter": ch, "under": None, "book": "DMG", "page": p, "text": t}
    return [mk("firearms", "Firearms", 267, firearms), mk("explosives", "Explosives", 267, explosives), mk("alien-technology", "Alien Technology", 268, alien)]


def add_typed(res):
    """The three pages go right after Rest Variants (their place in the book)."""
    out = {}
    for k, v in res.items():
        out[k] = v
        if k == "rest-variants":
            for p in typed_pages():
                out[p["id"]] = p
    return out
