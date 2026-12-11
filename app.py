import sqlite3
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)
DB_NAME = "gastrobook.db"


def get_db_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS moods (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            slug TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            emoji TEXT NOT NULL,
            tagline TEXT NOT NULL,
            is_active INTEGER NOT NULL DEFAULT 1
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS resources (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_title TEXT NOT NULL,
            author TEXT NOT NULL,
            region TEXT NOT NULL,
            category TEXT NOT NULL,
            mood_slug TEXT NOT NULL,
            restaurant TEXT NOT NULL,
            cuisine TEXT NOT NULL,
            rating REAL NOT NULL,
            budget TEXT NOT NULL,
            image_emoji TEXT NOT NULL,
            signature_dish TEXT NOT NULL,
            description TEXT NOT NULL
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS menus (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            resource_id INTEGER NOT NULL,
            dish_name TEXT NOT NULL,
            course_type TEXT NOT NULL,
            price_info TEXT NOT NULL,
            notes TEXT NOT NULL,
            FOREIGN KEY (resource_id) REFERENCES resources (id) ON DELETE CASCADE
        )
    """)

    cursor.execute("SELECT COUNT(*) FROM moods")
    if cursor.fetchone()[0] == 0:
        default_moods = [
            ("nostalgia", "Milliy sog‘inch", "🥹", "An'anaviy ta'mlar"),
            ("adventure", "Sarguzasht", "🤩", "Yangi oshxonalar"),
            ("romantic", "Romantik", "🥰", "Fine Dining"),
            ("focus", "Biznes va ilm", "🤓", "Menejment sirlari"),
            ("energy", "Quvvat", "⚡", "To'yimli taomlar"),
            ("relax", "Sokin hordiq", "😌", "Choyxona va shirinlik"),
        ]
        cursor.executemany(
            "INSERT INTO moods (slug, name, emoji, tagline) VALUES (?, ?, ?, ?)",
            default_moods,
        )

    cursor.execute("SELECT COUNT(*) FROM resources")
    if cursor.fetchone()[0] == 0:
        sample_data = [
            (
                "O'zbek Milliy Taomlari va Qadimiy Mehmondo'stlik",
                "Karim Mahmudov",
                "O'zbekiston",
                "milliy_tarix",
                "nostalgia",
                "Besh Qozon (Toshkent)",
                "O'zbek milliy oshxonasi",
                4.9,
                "hamyonbop",
                "🍲",
                "To'y oshi va qazi",
                "O'zbekistonning har bir viloyatiga xos palov turlari, tandir taomlari va ularni eng zo'r tayyorlaydigan afsonaviy markazlar ensiklopediyasi.",
            ),
            (
                "Samarqand Gastronomik Xaritasi: Registon Ta'mlari",
                "Aziza Karimova",
                "O'zbekiston",
                "sayohat_gid",
                "adventure",
                "Platan & Samarqand Osh Markazi",
                "Samarqand oshxonasi",
                4.8,
                "ortacha",
                "🕌",
                "Samarqand zig'ir oshi va noni",
                "Sayyohlar va mahalliy mehmonlar uchun Samarqandning tarixiy restoranlari, nonvoyxonalari va shirinkorlik maskanlari qo'llanmasi.",
            ),
            (
                "Michelin Yulduzlari Sari: Dunyoning Top 50 Restorani",
                "Jean-Luc Moreau",
                "Dunyo",
                "fine_dining",
                "romantic",
                "Osteria Francescana (Italiya)",
                "Yevropa Fine Dining",
                5.0,
                "premium",
                "🥂",
                "Besh xil pishloqli tortellini",
                "Jahon gastronomiyasini o'zgartirgan bosh oshpazlar, romantik muhit va Michelin yulduzli restoranlarning maxfiy retseptlari.",
            ),
            (
                "Restoran Biznesi va Zamonaviy Menejment Sirlari",
                "Danny Meyer",
                "Dunyo",
                "biznes",
                "focus",
                "Union Square Cafe (Nyu-York)",
                "Amerika & Fusion",
                4.9,
                "ortacha",
                "💼",
                "Trüfelli burger va qahva",
                "Noldan restoran ochish, mijozlarga xizmat ko'rsatish madaniyati va menyu muhandisligi bo'yicha amaliy qo'llanma.",
            ),
            (
                "Ipak Yo'li Ta'mlari: Xiva va Xorazm Oshxonasi",
                "Rustam Jabborov",
                "O'zbekiston",
                "milliy_tarix",
                "energy",
                "Terrassa Cafe (Xiva)",
                "Xorazm milliy taomlari",
                4.8,
                "hamyonbop",
                "🥟",
                "Tuxum barak va shivit oshi",
                "Xiva ichki qal'asidagi qadimiy taomlar tarixi, quvvat beruvchi taomlar va eng sara restoranlar sharhi.",
            ),
            (
                "Tokio Ko'cha Taomlari va Yapon Restoran Madaniyati",
                "Kenji Sato",
                "Dunyo",
                "sayohat_gid",
                "adventure",
                "Sukiyabashi Jiro (Tokio)",
                "Yapon oshxonasi",
                4.9,
                "premium",
                "🍣",
                "Omakase sushi to'plami",
                "Tokio, Seul va Bangkokning eng mashhur restoranlari hamda ko'cha taomlari madaniyati haqida illustratsiyali kitob.",
            ),
            (
                "Buxoro Shirinliklari va Choyxona Madaniyati",
                "Dilshod Toshpo'latov",
                "O'zbekiston",
                "milliy_tarix",
                "relax",
                "Labi Hovuz Choyxonasi (Buxoro)",
                "Buxoro oshxonasi",
                4.7,
                "hamyonbop",
                "🫖",
                "Buxorocha somsa va ko'k choy",
                "Sokin muhitda hordiq chiqarish, sharqona shirinliklar va qadimiy choyxona an'analari haqida badiiy-gastronomik kitob.",
            ),
            (
                "Parij Qandolatchiligi va Fransuz Restoran San'ati",
                "Claire Dubois",
                "Dunyo",
                "fine_dining",
                "romantic",
                "Le Jules Verne (Parij)",
                "Fransuz oshxonasi",
                4.9,
                "premium",
                "🥐",
                "Kruassan va Creme Brulee",
                "Eyfel minorasi bag'ridagi restoranlar, fransuz qandolatchilik sirlari va estetik taom tortish san'ati.",
            ),
        ]
        cursor.executemany(
            """
            INSERT INTO resources (
                book_title, author, region, category, mood_slug,
                restaurant, cuisine, rating, budget, image_emoji,
                signature_dish, description
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            sample_data,
        )

    cursor.execute("SELECT COUNT(*) FROM menus")
    if cursor.fetchone()[0] == 0:
        res_rows = cursor.execute("SELECT id, restaurant, signature_dish FROM resources ORDER BY id").fetchall()
        sample_menus = []
        for idx, r in enumerate(res_rows):
            rid = r["id"]
            sample_menus.append((
                rid,
                r["signature_dish"],
                "Asosiy taom",
                "Kitob sharhidagi tavsiya",
                f"{r['restaurant']} menyusidagi eng mashhur taom.",
            ))
            if idx % 2 == 0:
                sample_menus.append((
                    rid,
                    "Milliy / Mavsumiy ichimlik va salat",
                    "Qo'shimcha",
                    "O'rtacha / hamyonbop",
                    "Asosiy taomga mos keluvchi qo'shimcha pozitsiya.",
                ))
            else:
                sample_menus.append((
                    rid,
                    "Shirinlik yoki maxsus degustatsiya",
                    "Desert",
                    "Tavsiya etilgan",
                    "Kitobda alohida tahlil qilingan maxsus taom.",
                ))
        cursor.executemany(
            """
            INSERT INTO menus (resource_id, dish_name, course_type, price_info, notes)
            VALUES (?, ?, ?, ?, ?)
            """,
            sample_menus,
        )

    conn.commit()
    conn.close()


def attach_menus_and_moods(conn, items):
    mood_rows = conn.execute("SELECT * FROM moods ORDER BY id ASC").fetchall()
    mood_map = {m["slug"]: dict(m) for m in mood_rows}

    menu_rows = conn.execute("SELECT * FROM menus ORDER BY id ASC").fetchall()
    menus_by_res = {}
    for m in menu_rows:
        menus_by_res.setdefault(m["resource_id"], []).append(dict(m))

    enriched = []
    for item in items:
        d = dict(item)
        m_info = mood_map.get(d["mood_slug"])
        d["mood_name"] = m_info["name"] if m_info else d["mood_slug"]
        d["mood_emoji"] = m_info["emoji"] if m_info else "😊"
        d["menus"] = menus_by_res.get(d["id"], [])
        enriched.append(d)
    return enriched


def is_editor(role_val):
    return (role_val or "").strip().lower() == "editor"


@app.route("/")
def index():
    return render_template("index.html")


# --- EMOTSIYALAR CRUD ---
@app.route("/api/moods", methods=["GET"])
def get_moods():
    conn = get_db_connection()
    rows = conn.execute("SELECT * FROM moods ORDER BY id ASC").fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route("/api/moods", methods=["POST"])
def create_mood():
    data = request.get_json(silent=True) or {}
    if not is_editor(data.get("role")):
        return jsonify({"error": "Faqat Muharrir / Admin emotsiya qo'sha oladi."}), 403

    name = (data.get("name") or "").strip()
    emoji = (data.get("emoji") or "😊").strip() or "😊"
    tagline = (data.get("tagline") or "Maxsus kayfiyat").strip()
    raw_slug = (data.get("slug") or "").strip().lower()
    if not raw_slug:
        cleaned = "".join(ch if ch.isalnum() else "_" for ch in name.lower()).strip("_")
        raw_slug = cleaned or f"mood_{os_random_suffix()}"

    if not name:
        return jsonify({"error": "Emotsiya nomini kiriting."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO moods (slug, name, emoji, tagline, is_active) VALUES (?, ?, ?, ?, 1)",
            (raw_slug, name, emoji, tagline),
        )
        conn.commit()
        created = dict(conn.execute("SELECT * FROM moods WHERE id = ?", (cursor.lastrowid,)).fetchone())
        conn.close()
        return jsonify({"message": "Yangi emotsiya qo'shildi.", "mood": created}), 201
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": "Bunday kalit (slug) bilan emotsiya allaqachon mavjud."}), 400


@app.route("/api/moods/<int:mood_id>", methods=["PUT"])
def update_mood(mood_id):
    data = request.get_json(silent=True) or {}
    if not is_editor(data.get("role")):
        return jsonify({"error": "Faqat Muharrir / Admin emotsiyani tahrirlay oladi."}), 403

    name = (data.get("name") or "").strip()
    emoji = (data.get("emoji") or "😊").strip() or "😊"
    tagline = (data.get("tagline") or "Maxsus kayfiyat").strip()
    is_active = 1 if data.get("is_active", 1) else 0

    if not name:
        return jsonify({"error": "Emotsiya nomi bo'sh bo'lmasligi kerak."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "UPDATE moods SET name = ?, emoji = ?, tagline = ?, is_active = ? WHERE id = ?",
        (name, emoji, tagline, is_active, mood_id),
    )
    conn.commit()
    updated_row = conn.execute("SELECT * FROM moods WHERE id = ?", (mood_id,)).fetchone()
    conn.close()

    if not updated_row:
        return jsonify({"error": "Emotsiya topilmadi."}), 404

    return jsonify({"message": "Emotsiya yangilandi.", "mood": dict(updated_row)})


@app.route("/api/moods/<int:mood_id>", methods=["DELETE"])
def delete_mood(mood_id):
    role = request.args.get("role", "user")
    if not is_editor(role):
        return jsonify({"error": "Faqat Muharrir / Admin emotsiyani o'chira oladi."}), 403

    conn = get_db_connection()
    mood_row = conn.execute("SELECT * FROM moods WHERE id = ?", (mood_id,)).fetchone()
    if not mood_row:
        conn.close()
        return jsonify({"error": "Emotsiya topilmadi."}), 404

    fallback_row = conn.execute("SELECT slug FROM moods WHERE id != ? ORDER BY id ASC LIMIT 1", (mood_id,)).fetchone()
    fallback_slug = fallback_row["slug"] if fallback_row else "nostalgia"
    conn.execute("UPDATE resources SET mood_slug = ? WHERE mood_slug = ?", (fallback_slug, mood_row["slug"]))
    conn.execute("DELETE FROM moods WHERE id = ?", (mood_id,))
    conn.commit()
    conn.close()

    return jsonify({"message": "Emotsiya o'chirildi.", "id": mood_id})


# --- TAVSIYA VA KITOBLAR (DOIM NATIJA CHIQADIGAN ALGORITM) ---
@app.route("/api/recommend", methods=["POST"])
def recommend():
    data = request.get_json(silent=True) or {}
    region = data.get("region", "all")
    category = data.get("category", "all")
    budget = data.get("budget", "all")
    mood = data.get("mood", "all")
    query = (data.get("query") or "").strip().lower()

    conn = get_db_connection()
    rows = conn.execute("SELECT * FROM resources ORDER BY id DESC").fetchall()
    enriched_all = attach_menus_and_moods(conn, rows)
    conn.close()

    if not enriched_all:
        return jsonify({"items": [], "fallback": False})

    scored = []
    exact_matches = 0

    for item in enriched_all:
        score = 55
        matched_filters = 0
        active_filters = 0

        if mood != "all":
            active_filters += 1
            if item["mood_slug"] == mood:
                score += 22
                matched_filters += 1
            else:
                score -= 6

        if region != "all":
            active_filters += 1
            if item["region"] == region:
                score += 12
                matched_filters += 1
            else:
                score -= 4

        if category != "all":
            active_filters += 1
            if item["category"] == category:
                score += 12
                matched_filters += 1
            else:
                score -= 4

        if budget != "all":
            active_filters += 1
            if item["budget"] == budget:
                score += 8
                matched_filters += 1
            else:
                score -= 3

        if query:
            active_filters += 1
            menu_text = " ".join(m["dish_name"] + " " + m["notes"] for m in item["menus"])
            searchable = " ".join([
                item["book_title"],
                item["author"],
                item["restaurant"],
                item["cuisine"],
                item["signature_dish"],
                item["description"],
                item["mood_name"],
                menu_text,
            ]).lower()
            if query in searchable:
                score += 15
                matched_filters += 1
            else:
                score -= 5

        if active_filters > 0 and matched_filters == active_filters:
            exact_matches += 1

        score += int(round((item["rating"] - 4.0) * 5))
        item["match_score"] = max(45, min(99, score))
        scored.append(item)

    scored.sort(key=lambda x: (-x["match_score"], -x["rating"], -x["id"]))

    # Har qanday holatda (jumladan yangi emotsiya yoki qattiq filtrda ham) kamida 3 ta kitob chiqadi
    used_fallback = False
    if active_filters > 0 and exact_matches == 0:
        used_fallback = True
        final_items = scored[:4]
    else:
        final_items = scored

    return jsonify({"items": final_items, "fallback": used_fallback})


# --- KITOB / RESTORAN CRUD ---
@app.route("/api/resources", methods=["POST"])
def add_resource():
    data = request.get_json(silent=True) or {}
    if not is_editor(data.get("role")):
        return jsonify({"error": "Faqat Muharrir / Admin yangi kitob va restoran qo'sha oladi."}), 403

    required = [
        "book_title",
        "author",
        "region",
        "category",
        "mood_slug",
        "restaurant",
        "cuisine",
        "budget",
        "signature_dish",
        "description",
    ]
    for field in required:
        if not str(data.get(field, "")).strip():
            return jsonify({"error": f"'{field}' maydonini to'ldiring."}), 400

    try:
        rating = float(data.get("rating", 4.8))
        rating = max(1.0, min(5.0, rating))
    except (ValueError, TypeError):
        rating = 4.8

    emoji = (data.get("image_emoji") or "🍽️").strip() or "🍽️"

    conn = get_db_connection()
    mood_exists = conn.execute("SELECT slug FROM moods WHERE slug = ?", (data["mood_slug"].strip(),)).fetchone()
    if not mood_exists:
        first_mood = conn.execute("SELECT slug FROM moods ORDER BY id ASC LIMIT 1").fetchone()
        mood_slug = first_mood["slug"] if first_mood else "nostalgia"
    else:
        mood_slug = mood_exists["slug"]

    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO resources (
            book_title, author, region, category, mood_slug,
            restaurant, cuisine, rating, budget, image_emoji,
            signature_dish, description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            data["book_title"].strip(),
            data["author"].strip(),
            data["region"].strip(),
            data["category"].strip(),
            mood_slug,
            data["restaurant"].strip(),
            data["cuisine"].strip(),
            round(rating, 1),
            data["budget"].strip(),
            emoji,
            data["signature_dish"].strip(),
            data["description"].strip(),
        ),
    )
    new_id = cursor.lastrowid
    cursor.execute(
        """
        INSERT INTO menus (resource_id, dish_name, course_type, price_info, notes)
        VALUES (?, ?, 'Asosiy taom', 'Kitob tavsiyasi', 'Asosiy tavsiya etilgan taom')
        """,
        (new_id, data["signature_dish"].strip()),
    )
    conn.commit()
    created_row = conn.execute("SELECT * FROM resources WHERE id = ?", (new_id,)).fetchone()
    enriched = attach_menus_and_moods(conn, [created_row])[0]
    conn.close()

    return jsonify({"message": "Yangi kitob va restoran bazaga qo'shildi.", "item": enriched}), 201


@app.route("/api/resources/<int:resource_id>", methods=["PUT"])
def update_resource(resource_id):
    data = request.get_json(silent=True) or {}
    if not is_editor(data.get("role")):
        return jsonify({"error": "Faqat Muharrir / Admin tahrirlay oladi."}), 403

    try:
        rating = float(data.get("rating", 4.8))
        rating = max(1.0, min(5.0, rating))
    except (ValueError, TypeError):
        rating = 4.8

    conn = get_db_connection()
    existing = conn.execute("SELECT * FROM resources WHERE id = ?", (resource_id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({"error": "Kitob topilmadi."}), 404

    book_title = (data.get("book_title") or existing["book_title"]).strip()
    author = (data.get("author") or existing["author"]).strip()
    region = (data.get("region") or existing["region"]).strip()
    category = (data.get("category") or existing["category"]).strip()
    mood_slug = (data.get("mood_slug") or existing["mood_slug"]).strip()
    restaurant = (data.get("restaurant") or existing["restaurant"]).strip()
    cuisine = (data.get("cuisine") or existing["cuisine"]).strip()
    budget = (data.get("budget") or existing["budget"]).strip()
    image_emoji = (data.get("image_emoji") or existing["image_emoji"]).strip()
    signature_dish = (data.get("signature_dish") or existing["signature_dish"]).strip()
    description = (data.get("description") or existing["description"]).strip()

    conn.execute(
        """
        UPDATE resources
        SET book_title = ?, author = ?, region = ?, category = ?, mood_slug = ?,
            restaurant = ?, cuisine = ?, rating = ?, budget = ?, image_emoji = ?,
            signature_dish = ?, description = ?
        WHERE id = ?
        """,
        (
            book_title, author, region, category, mood_slug,
            restaurant, cuisine, round(rating, 1), budget, image_emoji,
            signature_dish, description, resource_id,
        ),
    )
    conn.commit()
    updated_row = conn.execute("SELECT * FROM resources WHERE id = ?", (resource_id,)).fetchone()
    enriched = attach_menus_and_moods(conn, [updated_row])[0]
    conn.close()

    return jsonify({"message": "Kitob ma'lumotlari yangilandi.", "item": enriched})


@app.route("/api/resources/<int:resource_id>", methods=["DELETE"])
def delete_resource(resource_id):
    role = request.args.get("role", "user")
    if not is_editor(role):
        return jsonify({"error": "Faqat Muharrir / Admin o'chira oladi."}), 403

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM resources WHERE id = ?", (resource_id,))
    conn.commit()
    deleted = cursor.rowcount
    conn.close()

    if deleted == 0:
        return jsonify({"error": "Manba topilmadi."}), 404

    return jsonify({"message": "Manba o'chirildi.", "id": resource_id})


# --- MENYULAR CRUD ---
@app.route("/api/menus", methods=["POST"])
def create_menu_item():
    data = request.get_json(silent=True) or {}
    if not is_editor(data.get("role")):
        return jsonify({"error": "Faqat Muharrir / Admin menyu qo'sha oladi."}), 403

    try:
        resource_id = int(data.get("resource_id"))
    except (ValueError, TypeError):
        return jsonify({"error": "Kitob/restoran tanlanmagan."}), 400

    dish_name = (data.get("dish_name") or "").strip()
    course_type = (data.get("course_type") or "Asosiy taom").strip()
    price_info = (data.get("price_info") or "Kelishilgan / Menyuda").strip()
    notes = (data.get("notes") or "").strip()

    if not dish_name:
        return jsonify({"error": "Taom nomini kiriting."}), 400

    conn = get_db_connection()
    res_row = conn.execute("SELECT id FROM resources WHERE id = ?", (resource_id,)).fetchone()
    if not res_row:
        conn.close()
        return jsonify({"error": "Tanlangan kitob bazada topilmadi."}), 404

    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO menus (resource_id, dish_name, course_type, price_info, notes) VALUES (?, ?, ?, ?, ?)",
        (resource_id, dish_name, course_type, price_info, notes),
    )
    conn.commit()
    created = dict(conn.execute("SELECT * FROM menus WHERE id = ?", (cursor.lastrowid,)).fetchone())
    conn.close()

    return jsonify({"message": "Menyu bandi qo'shildi.", "menu": created}), 201


@app.route("/api/menus/<int:menu_id>", methods=["PUT"])
def update_menu_item(menu_id):
    data = request.get_json(silent=True) or {}
    if not is_editor(data.get("role")):
        return jsonify({"error": "Faqat Muharrir / Admin menyuni tahrirlay oladi."}), 403

    conn = get_db_connection()
    existing = conn.execute("SELECT * FROM menus WHERE id = ?", (menu_id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({"error": "Menyu bandi topilmadi."}), 404

    dish_name = (data.get("dish_name") or existing["dish_name"]).strip()
    course_type = (data.get("course_type") or existing["course_type"]).strip()
    price_info = (data.get("price_info") or existing["price_info"]).strip()
    notes = (data.get("notes") if "notes" in data else existing["notes"]).strip()

    if not dish_name:
        conn.close()
        return jsonify({"error": "Taom nomi bo'sh bo'lmasligi kerak."}), 400

    conn.execute(
        "UPDATE menus SET dish_name = ?, course_type = ?, price_info = ?, notes = ? WHERE id = ?",
        (dish_name, course_type, price_info, notes, menu_id),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM menus WHERE id = ?", (menu_id,)).fetchone())
    conn.close()

    return jsonify({"message": "Menyu bandi yangilandi.", "menu": updated})


@app.route("/api/menus/<int:menu_id>", methods=["DELETE"])
def delete_menu_item(menu_id):
    role = request.args.get("role", "user")
    if not is_editor(role):
        return jsonify({"error": "Faqat Muharrir / Admin menyuni o'chira oladi."}), 403

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM menus WHERE id = ?", (menu_id,))
    conn.commit()
    deleted = cursor.rowcount
    conn.close()

    if deleted == 0:
        return jsonify({"error": "Menyu bandi topilmadi."}), 404

    return jsonify({"message": "Menyu bandi o'chirildi.", "id": menu_id})


# --- STATISTIKA ---
@app.route("/api/stats", methods=["GET"])
def stats():
    conn = get_db_connection()
    total = conn.execute("SELECT COUNT(*) FROM resources").fetchone()[0]
    uz_count = conn.execute("SELECT COUNT(*) FROM resources WHERE region = 'O''zbekiston'").fetchone()[0]
    world_count = conn.execute("SELECT COUNT(*) FROM resources WHERE region = 'Dunyo'").fetchone()[0]
    menus_count = conn.execute("SELECT COUNT(*) FROM menus").fetchone()[0]
    moods_count = conn.execute("SELECT COUNT(*) FROM moods").fetchone()[0]
    avg_rating = conn.execute("SELECT ROUND(AVG(rating), 2) FROM resources").fetchone()[0] or 0
    conn.close()

    return jsonify({
        "total": total,
        "uzbekistan": uz_count,
        "world": world_count,
        "menus": menus_count,
        "moods": moods_count,
        "avg_rating": avg_rating,
    })


def os_random_suffix():
    import random
    return random.randint(100, 999)


init_db()

if __name__ == "__main__":
    app.run(debug=True, port=5001)