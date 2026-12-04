from functools import wraps
from flask import Flask, render_template, request, redirect, url_for, session, flash, abort
import mysql.connector
from collections import deque
from db import run_query, run_change
from mailer import send_email, chairperson_email

app = Flask(__name__)
app.secret_key = "aicp-secret-key-change-me"   # needed for login and flash messages


# ---------- DSA: our own sort ----------

def my_sort_descending(items):
    """SELECTION SORT. Rows look like (name, total, ...). Biggest total goes first.
    Idea: repeat 'find the biggest of what is left and put it next'."""
    items = list(items)                          # copy, don't touch the original
    n = len(items)
    for i in range(n):                           # the position we are filling
        biggest = i                              # assume position i holds the biggest
        for j in range(i + 1, n):                # look at everything after it
            if items[j][1] > items[biggest][1]:  # [1] is the total
                biggest = j                      # found a bigger one, remember where
        items[i], items[biggest] = items[biggest], items[i]   # swap it into place
    return items


# ---------- LOGIN: three kinds of user ----------
#   member       -> any society member (roll number + password)
#   faculty      -> President, Vice President and Directors (roll number + password)
#   chairperson  -> has his own account (username + password)

# who counts as faculty (decided by the member's role, so new directors work automatically)
FACULTY_CONDITION = "(role.role_name IN ('President', 'Vice President') OR LEFT(role.role_name, 9) = 'Director ')"

LOGIN_PAGES = {
    "member":      {"title": "Member login",      "field": "Roll number", "hint": "e.g. 25F-BSAI-105",
                    "note": "For all society members."},
    "faculty":     {"title": "Faculty login",     "field": "Roll number", "hint": "Your roll number",
                    "note": "President, Vice President and Directors."},
    "chairperson": {"title": "Chairperson login", "field": "Username",    "hint": "chairperson",
                    "note": "Final approval authority."},
}


@app.context_processor
def inject_user():
    """Makes `current_user` available in every template (None when nobody is logged in)."""
    return {"current_user": session.get("user")}


@app.before_request
def require_login():
    """Every page except the login pages needs a login."""
    if request.endpoint in (None, "static", "login", "landing", "register"):
        return
    if "user" not in session:
        flash("Please log in first.", "error")
        return redirect(url_for("login"))


def role_required(*allowed):
    """Put this above a route to limit it to some kinds of user, e.g. @role_required("faculty")."""
    def decorator(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            user = session.get("user")
            if not user:
                flash("Please log in first.", "error")
                return redirect(url_for("login"))
            if user["type"] not in allowed:
                flash("You do not have access to that page.", "error")
                return redirect(url_for("home"))
            return view(*args, **kwargs)
        return wrapper
    return decorator


def member_id(user):
    """roll number of a logged-in member/faculty; the chairperson is not in the member table, so None."""
    return None if user["type"] == "chairperson" else user["id"]


def dashboard_url(tab="overview"):
    if session["user"]["type"] == "chairperson":
        return url_for("chairperson_dashboard", tab=tab)
    return url_for("faculty_dashboard", tab=tab)


def try_change(sql, params):
    """Run an INSERT/UPDATE. Flash a friendly error and return False if it fails."""
    try:
        run_change(sql, params)
        return True
    except mysql.connector.Error as e:
        if e.errno == 1062:
            flash("That record already exists.", "error")
        elif e.errno == 1452:
            flash("That member, event or role does not exist.", "error")
        else:
            flash(f"Could not save: {e.msg}", "error")
        return False


def save(sql, params, ok_message, tab):
    """Run an INSERT/UPDATE, show a message, and go back to the dashboard tab."""
    if try_change(sql, params):
        flash(ok_message, "success")
    return redirect(dashboard_url(tab))


def pending_requests(status):
    """Volunteer requests with the given status, oldest first.
    Faculty look at 'pending' ones, the chairperson looks at 'referred' ones."""
    return run_query("""
        SELECT volunteer.roll_no, member.name, event.title, volunteer.task, volunteer.event_id,
               referrer.name
        FROM volunteer
        JOIN member ON volunteer.roll_no = member.roll_no
        JOIN event ON volunteer.event_id = event.event_id
        LEFT JOIN member AS referrer ON volunteer.referred_by = referrer.roll_no
        WHERE volunteer.status = %s
        ORDER BY volunteer.registered_at
    """, (status,))


# ---------- LOGIN / LOGOUT ----------

@app.route("/login", methods=["GET", "POST"])
@app.route("/login/<role>", methods=["GET", "POST"])
def login(role="member"):
    if role not in LOGIN_PAGES:
        abort(404)

    if request.method == "POST":
        ident = request.form["ident"].strip()
        password = request.form["password"]
        user = None

        if role == "chairperson":
            # the password is scrambled (hashed) the same way it was stored, then compared
            rows = run_query(
                "SELECT username, name FROM chairperson_account "
                "WHERE username = %s AND password_hash = SHA2(%s, 256)", (ident, password))
            if rows:
                user = {"id": rows[0][0], "name": rows[0][1], "type": "chairperson",
                        "label": "Chairperson"}
        else:
            sql = """SELECT member.roll_no, member.name, role.role_name
                     FROM member JOIN role ON member.role_id = role.role_id
                     WHERE member.roll_no = %s AND member.password_hash = SHA2(%s, 256)"""
            if role == "faculty":
                sql += " AND " + FACULTY_CONDITION      # members who are not faculty are refused here
            rows = run_query(sql, (ident, password))
            if rows:
                user = {"id": rows[0][0], "name": rows[0][1], "type": role, "label": rows[0][2]}

        if user:
            session.clear()
            session["user"] = user
            flash(f"Welcome, {user['name']}.", "success")
            if user["type"] == "faculty":
                return redirect(url_for("faculty_dashboard"))
            if user["type"] == "chairperson":
                return redirect(url_for("chairperson_dashboard"))
            return redirect(url_for("home"))

        if role == "faculty":
            flash("Wrong roll number or password, or this account is not faculty.", "error")
        elif role == "member" and run_query(
                "SELECT COUNT(*) FROM join_request WHERE roll_no = %s AND status = 'pending'",
                (ident.upper(),))[0][0]:
            flash("Your membership request is still waiting for approval. "
                  "You can log in once it has been approved.", "error")
        else:
            flash("Wrong login details.", "error")

    return render_template("login.html", role=role, info=LOGIN_PAGES[role], pages=LOGIN_PAGES)


@app.route("/logout")
def logout():
    session.clear()
    flash("You have been logged out.", "success")
    return redirect(url_for("landing"))


# ---------- LANDING PAGE (public, the first page of the website) ----------

@app.route("/")
def landing():
    stats = {
        "members": run_query("SELECT COUNT(*) FROM member")[0][0],
        "events": run_query(
            "SELECT COUNT(*) FROM event WHERE event_date > NOW() AND status = 'approved'")[0][0],
        "departments": run_query("SELECT COUNT(*) FROM department")[0][0],
    }
    return render_template("landing.html", stats=stats)


# ---------- REGISTRATION (public: students who want to join the society) ----------

@app.route("/register", methods=["GET", "POST"])
def register():
    if "user" in session:
        return redirect(url_for("home"))
    departments = run_query("SELECT department_id, name FROM department ORDER BY department_id")

    if request.method == "POST":
        f = request.form
        roll_no = f.get("roll_no", "").strip().upper()
        name = f.get("name", "").strip()
        email = f.get("email", "").strip()
        phone = f.get("phone", "").strip()
        batch = f.get("batch", "").strip()
        program = f.get("program", "").strip()
        interests = f.get("interests", "").strip()
        contribution = f.get("contribution", "").strip()
        department_id = f.get("department_id") or None
        password = f.get("password", "")

        error = None
        if not all([roll_no, name, email, batch, program, interests, contribution, password]):
            error = "Please fill in all the required fields."
        elif "@" not in email or "." not in email.split("@")[-1]:
            error = "Please enter a valid email address."
        elif len(roll_no) > 20 or len(name) > 100 or len(email) > 100 or len(batch) > 20 \
                or len(program) > 60 or len(interests) > 255 or len(contribution) > 1500:
            error = "One of the fields is too long."
        elif len(phone) > 15:
            error = "The phone number is too long."
        elif len(password) < 6:
            error = "The password must be at least 6 characters."
        elif password != f.get("confirm", ""):
            error = "The two passwords do not match."
        elif run_query("SELECT COUNT(*) FROM member WHERE roll_no = %s OR email = %s",
                       (roll_no, email))[0][0]:
            error = "A member with this roll number or email already exists. Try logging in instead."
        elif run_query("""SELECT COUNT(*) FROM join_request
                          WHERE status = 'pending' AND (roll_no = %s OR email = %s)""",
                       (roll_no, email))[0][0]:
            error = "You already have a request waiting for approval."

        if error:
            flash(error, "error")
        elif try_change("""INSERT INTO join_request
                              (roll_no, name, email, phone, batch, program, department_id,
                               interests, contribution, password_hash)
                           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, SHA2(%s, 256))""",
                         (roll_no, name, email, phone or None, batch, program, department_id,
                          interests, contribution, password)):
            flash("Request sent! A faculty member or the chairperson will review it. "
                  "You can log in once it is approved.", "success")
            return redirect(url_for("login"))
        return render_template("register.html", departments=departments, form=f)

    return render_template("register.html", departments=departments, form={})


# ---------- HOME (for logged-in users) ----------

@app.route("/home")
def home():
    stats = {
        "members": run_query("SELECT COUNT(*) FROM member")[0][0],
        "events": run_query(
            "SELECT COUNT(*) FROM event WHERE event_date > NOW() AND status = 'approved'")[0][0],
        "departments": run_query("SELECT COUNT(*) FROM department")[0][0],
    }
    announcements = run_query("""
        SELECT announcement.title, announcement.message, announcement.posted_at,
               COALESCE(member.name, 'Chairperson')
        FROM announcement LEFT JOIN member ON announcement.posted_by = member.roll_no
        ORDER BY announcement.posted_at DESC
    """)
    return render_template("home.html", stats=stats, announcements=announcements)


# ---------- MEMBERS ----------

@app.route("/members")
def members():
    dept = request.args.get("dept", "All")      # values typed in the page's form
    text = request.args.get("q", "").strip()
    roll = request.args.get("roll", "").strip()

    rows = run_query("""
        SELECT member.roll_no, member.name, role.role_name, department.name
        FROM member
        JOIN role ON member.role_id = role.role_id
        LEFT JOIN department ON role.department_id = department.department_id
        ORDER BY department.department_id, member.name
    """)
    departments = [r[0] for r in run_query("SELECT name FROM department ORDER BY department_id")]

    # LINEAR SEARCH: check every member one by one
    found = []
    for roll_no, name, role_name, dept_name in rows:
        if dept != "All" and dept_name != dept:
            continue                              # wrong department, skip
        if text and text.lower() not in name.lower():
            continue                              # name doesn't match, skip
        found.append((roll_no, name, role_name, dept_name))

    # DICTIONARY LOOKUP: roll number -> member, found instantly
    lookup = None
    if roll:
        directory = {r[0]: r for r in rows}       # build the dictionary once
        lookup = directory.get(roll)              # None if the roll number doesn't exist

    return render_template("members.html", members=found, departments=departments,
                           dept=dept, q=text, roll=roll, lookup=lookup)


# ---------- MEMBER PROFILE ----------

@app.route("/profile/<roll_no>")
def profile(roll_no):
    info = run_query("""
        SELECT member.name, role.role_name, department.name,
               member.join_date, member.email, member.roll_no
        FROM member
        JOIN role ON member.role_id = role.role_id
        LEFT JOIN department ON role.department_id = department.department_id
        WHERE member.roll_no = %s
    """, (roll_no,))
    if not info:
        abort(404)

    attendance = run_query("""
        SELECT event.title, event.event_date, attendance.status
        FROM attendance JOIN event ON attendance.event_id = event.event_id
        WHERE attendance.roll_no = %s ORDER BY event.event_date DESC
    """, (roll_no,))
    ratings = run_query("""
        SELECT event.title, rating.score, rating.comment
        FROM rating JOIN event ON rating.event_id = event.event_id
        WHERE rating.roll_no = %s
    """, (roll_no,))
    achievements = run_query(
        "SELECT title, achieved_on FROM achievement WHERE roll_no = %s ORDER BY achieved_on DESC",
        (roll_no,))
    certifications = run_query(
        "SELECT title, issued_by, issued_on FROM certification WHERE roll_no = %s ORDER BY issued_on DESC",
        (roll_no,))
    score_row = run_query(
        "SELECT ROUND(AVG(score), 1), SUM(score) FROM rating WHERE roll_no = %s", (roll_no,))[0]

    attended = sum(1 for row in attendance if row[2] in ("present", "late"))
    stats = {
        "attended": f"{attended} / {len(attendance)}",
        "average": score_row[0],
        "points": score_row[1] if score_row[1] is not None else 0,
    }
    return render_template("profile.html", info=info[0], attendance=attendance, ratings=ratings,
                           achievements=achievements, certifications=certifications, stats=stats)


# ---------- DEPARTMENTS ----------

@app.route("/departments")
def departments():
    rows = run_query("""
        SELECT department.department_id, department.name, department.description,
               COUNT(member.roll_no)
        FROM department
        LEFT JOIN role ON role.department_id = department.department_id
        LEFT JOIN member ON member.role_id = role.role_id
        GROUP BY department.department_id, department.name, department.description
        ORDER BY department.department_id
    """)
    return render_template("departments.html", departments=rows)


@app.route("/departments/<int:dept_id>")
def department_detail(dept_id):
    info = run_query(
        "SELECT department_id, name, description FROM department WHERE department_id = %s",
        (dept_id,))
    if not info:
        abort(404)
    roles = run_query("""
        SELECT role.role_name, COUNT(member.roll_no)
        FROM role LEFT JOIN member ON member.role_id = role.role_id
        WHERE role.department_id = %s
        GROUP BY role.role_id, role.role_name
        ORDER BY role.role_id
    """, (dept_id,))
    people = run_query("""
        SELECT member.name, role.role_name, member.roll_no
        FROM member JOIN role ON member.role_id = role.role_id
        WHERE role.department_id = %s
        ORDER BY role.role_id, member.name
    """, (dept_id,))
    return render_template("department_detail.html", dept=info[0], roles=roles, people=people)


# ---------- EVENTS (only chairperson-approved events are shown) ----------

@app.route("/events")
def events():
    upcoming = run_query("""
        SELECT event.title, event.description, event.event_date, event.venue,
               event.fee, department.name
        FROM event LEFT JOIN department ON event.department_id = department.department_id
        WHERE event.event_date > NOW() AND event.status = 'approved' ORDER BY event.event_date
    """)
    past = run_query("""
        SELECT event.title, event.description, event.event_date, event.venue,
               event.fee, department.name
        FROM event LEFT JOIN department ON event.department_id = department.department_id
        WHERE event.event_date <= NOW() AND event.status = 'approved' ORDER BY event.event_date DESC
    """)
    return render_template("events.html", upcoming=upcoming, past=past)


# ---------- VOLUNTEER SIGNUP (members only) ----------

@app.route("/volunteer", methods=["GET", "POST"])
@role_required("member")
def volunteer():
    roll_no = session["user"]["id"]                    # no more "who are you?" - we know who is logged in

    if request.method == "POST":                       # the form was submitted
        event_id = request.form["event_id"]
        task = request.form["task"].strip()
        open_event = run_query(
            "SELECT COUNT(*) FROM event WHERE event_id = %s AND status = 'approved' AND event_date > NOW()",
            (event_id,))[0][0]
        if not open_event:
            flash("That event is not open for volunteers.", "error")
        elif not task:
            flash("Please say how you would like to help.", "error")
        else:
            try:
                run_change(
                    "INSERT INTO volunteer (roll_no, event_id, task) VALUES (%s, %s, %s)",
                    (roll_no, event_id, task))
                flash("Request sent! A faculty member will review it.", "success")
            except mysql.connector.Error as e:
                if e.errno == 1062:                    # 1062 = duplicate entry
                    flash("You have already registered for this event.", "error")
                else:
                    flash(f"Could not register: {e.msg}", "error")
        return redirect(url_for("volunteer"))

    upcoming = run_query("""SELECT event_id, title, event_date FROM event
                            WHERE event_date > NOW() AND status = 'approved' ORDER BY event_date""")
    my_requests = run_query("""
        SELECT event.title, volunteer.task, volunteer.status, volunteer.registered_at
        FROM volunteer JOIN event ON volunteer.event_id = event.event_id
        WHERE volunteer.roll_no = %s ORDER BY volunteer.registered_at DESC
    """, (roll_no,))
    return render_template("volunteer.html", events=upcoming, my_requests=my_requests)


# ---------- TOP CONTRIBUTORS ----------

@app.route("/top")
def top():
    # 1. MySQL adds up each member's scores (no sorting here)
    rows = run_query("""
        SELECT member.name, SUM(rating.score), COUNT(*), ROUND(AVG(rating.score), 1)
        FROM rating JOIN member ON rating.roll_no = member.roll_no
        GROUP BY member.roll_no, member.name
    """)
    # 2. OUR OWN sort puts the biggest total first
    ranked = my_sort_descending(rows)
    # 3. keep the first 10
    leaders = ranked[:10]
    best = leaders[0][1] if leaders else 1       # the top total, used for the bars
    return render_template("top.html", leaders=leaders, best=best)


# ---------- DASHBOARDS (faculty and chairperson share one page, with different tabs) ----------

TABS = {
    "faculty":     ["overview", "queue", "join_requests", "event", "announce", "attendance",
                    "rating", "records", "member"],
    "chairperson": ["overview", "queue", "join_requests", "event_approval", "event", "announce",
                    "attendance", "rating", "records", "member", "emails"],
}


def build_dashboard(kind):
    user = session["user"]
    tab = request.args.get("tab", "overview")
    if tab not in TABS[kind]:
        tab = "overview"

    # faculty look at brand-new requests, the chairperson looks at the ones faculty referred
    queue_status = "referred" if kind == "chairperson" else "pending"

    stats = {
        "members": run_query("SELECT COUNT(*) FROM member")[0][0],
        "events": run_query(
            "SELECT COUNT(*) FROM event WHERE event_date > NOW() AND status = 'approved'")[0][0],
        "queue": run_query("SELECT COUNT(*) FROM volunteer WHERE status = %s", (queue_status,))[0][0],
        "pending_events": run_query("SELECT COUNT(*) FROM event WHERE status = 'pending'")[0][0],
        "join": run_query("SELECT COUNT(*) FROM join_request WHERE status = 'pending'")[0][0],
    }
    dept_counts = run_query("""
        SELECT department.name, COUNT(member.roll_no)
        FROM department
        LEFT JOIN role ON role.department_id = department.department_id
        LEFT JOIN member ON member.role_id = role.role_id
        GROUP BY department.department_id, department.name
        ORDER BY department.department_id
    """)
    max_dept = max([c for _, c in dept_counts], default=1) or 1
    attendance_summary = run_query("""
        SELECT event.title, attendance.status, COUNT(*)
        FROM attendance JOIN event ON attendance.event_id = event.event_id
        GROUP BY event.title, attendance.status ORDER BY event.title
    """)
    events_all = run_query(
        "SELECT event_id, title, fee FROM event WHERE status = 'approved' ORDER BY event_date DESC")
    members_all = run_query("SELECT roll_no, name FROM member ORDER BY name")
    departments_all = run_query("SELECT department_id, name FROM department ORDER BY department_id")
    roles_all = run_query("""
        SELECT role.role_id, role.role_name, department.name
        FROM role LEFT JOIN department ON role.department_id = department.department_id
        ORDER BY role.role_id
    """)

    # DSA: a QUEUE. The oldest request is at the front (first in, first out)
    queue = deque(pending_requests(queue_status))
    front = queue[0] if queue else None          # look at the front without removing it
    waiting = list(queue)[1:]                    # everyone behind the front

    my_events, pending_events, emails = [], [], []
    if kind == "faculty":
        my_events = run_query(
            "SELECT title, event_date, status FROM event WHERE created_by = %s ORDER BY event_date DESC",
            (user["id"],))
    else:
        pending_events = run_query("""
            SELECT event.event_id, event.title, event.description, event.event_date, event.venue,
                   event.fee, department.name, member.name
            FROM event
            LEFT JOIN department ON event.department_id = department.department_id
            LEFT JOIN member ON event.created_by = member.roll_no
            WHERE event.status = 'pending' ORDER BY event.event_date
        """)
        emails = run_query("""SELECT to_addr, subject, body, delivered, sent_at
                              FROM email_log ORDER BY sent_at DESC, email_id DESC LIMIT 20""")

    # new students asking to join (both faculty and the chairperson can decide these)
    join_requests = run_query("""
        SELECT join_request.request_id, join_request.roll_no, join_request.name, join_request.email,
               join_request.phone, join_request.batch, join_request.program, department.name,
               join_request.department_id, join_request.interests, join_request.contribution,
               join_request.requested_at
        FROM join_request LEFT JOIN department ON join_request.department_id = department.department_id
        WHERE join_request.status = 'pending' ORDER BY join_request.requested_at
    """)
    join_history = run_query("""
        SELECT name, roll_no, status, reviewed_by, reviewed_at FROM join_request
        WHERE status <> 'pending' ORDER BY reviewed_at DESC LIMIT 10
    """)
    # the usual starting role for each department, preselected when approving
    team_roles = dict(run_query("""SELECT department_id, MIN(role_id) FROM role
                                   WHERE role_name = 'Team Member' GROUP BY department_id"""))

    return render_template("dashboard.html", kind=kind, tab=tab, stats=stats, dept_counts=dept_counts,
                           join_requests=join_requests, join_history=join_history, team_roles=team_roles,
                           max_dept=max_dept, attendance_summary=attendance_summary,
                           events_all=events_all, members_all=members_all,
                           departments_all=departments_all, roles_all=roles_all,
                           front=front, waiting=waiting, my_events=my_events,
                           pending_events=pending_events, emails=emails)


@app.route("/faculty")
@role_required("faculty")
def faculty_dashboard():
    return build_dashboard("faculty")


@app.route("/chairperson")
@role_required("chairperson")
def chairperson_dashboard():
    return build_dashboard("chairperson")


# ---------- ACTIONS USED BY BOTH FACULTY AND CHAIRPERSON ----------

@app.route("/staff/announce", methods=["POST"])
@role_required("faculty", "chairperson")
def staff_announce():
    return save("INSERT INTO announcement (title, message, posted_by) VALUES (%s, %s, %s)",
                (request.form["title"].strip(), request.form["message"].strip(),
                 member_id(session["user"])),
                "Announcement posted.", "announce")


@app.route("/staff/event", methods=["POST"])
@role_required("faculty", "chairperson")
def staff_event():
    user = session["user"]
    title = request.form["title"].strip()
    description = request.form["description"].strip()
    venue = request.form["venue"].strip()
    fee = request.form.get("fee") or 0
    when = request.form["when"].replace("T", " ") + ":00"      # '2026-11-20T14:00' -> MySQL format

    # the chairperson's events are approved straight away, faculty events wait for him
    status = "approved" if user["type"] == "chairperson" else "pending"

    ok = try_change("""INSERT INTO event (title, description, event_date, venue, fee,
                                          department_id, status, created_by)
                       VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
                    (title, description, when, venue, fee,
                     request.form.get("department_id") or None, status, member_id(user)))
    if not ok:
        return redirect(dashboard_url("event"))

    if status == "approved":
        flash("Event added.", "success")
    else:
        to_addr = chairperson_email()
        body = (f"Dear Chairperson,\n\n"
                f"{user['name']} ({user['label']}) has requested a new society event.\n\n"
                f"Title: {title}\nDescription: {description or '-'}\n"
                f"Date and time: {when}\nVenue: {venue or '-'}\n"
                f"Fee: Rs {float(fee):,.0f}\n\n"
                f"Please log in to the portal (Chairperson > Event requests) to approve or reject it.\n\n"
                f"AICP Society Portal")
        delivered = send_email(to_addr, f"Event approval request: {title}", body)
        if delivered:
            flash(f"Event request emailed to {to_addr}. It will appear once the chairperson approves it.",
                  "success")
        else:
            flash(f"Event request sent to the chairperson ({to_addr}) and saved in the email log. "
                  "It will appear once he approves it.", "success")
    return redirect(dashboard_url("event"))


@app.route("/staff/attendance", methods=["POST"])
@role_required("faculty", "chairperson")
def staff_attendance():
    # ON DUPLICATE KEY UPDATE: marking the same person again simply corrects the status
    return save("""INSERT INTO attendance (roll_no, event_id, status) VALUES (%s, %s, %s)
                   ON DUPLICATE KEY UPDATE status = VALUES(status)""",
                (request.form["roll_no"], request.form["event_id"], request.form["status"]),
                "Attendance saved.", "attendance")


@app.route("/staff/rating", methods=["POST"])
@role_required("faculty", "chairperson")
def staff_rating():
    return save("""INSERT INTO rating (roll_no, event_id, score, comment) VALUES (%s, %s, %s, %s)
                   ON DUPLICATE KEY UPDATE score = VALUES(score), comment = VALUES(comment)""",
                (request.form["roll_no"], request.form["event_id"], request.form["score"],
                 request.form.get("comment", "").strip() or None),
                "Rating saved.", "rating")


@app.route("/staff/record", methods=["POST"])
@role_required("faculty", "chairperson")
def staff_record():
    kind = request.form["kind"]
    when = request.form.get("date") or None
    if kind == "achievement":
        return save("INSERT INTO achievement (roll_no, title, achieved_on) VALUES (%s, %s, %s)",
                    (request.form["roll_no"], request.form["title"].strip(), when),
                    "Achievement saved.", "records")
    return save("INSERT INTO certification (roll_no, title, issued_by, issued_on) VALUES (%s, %s, %s, %s)",
                (request.form["roll_no"], request.form["title"].strip(),
                 request.form.get("issued_by", "").strip() or None, when),
                "Certification saved.", "records")


@app.route("/staff/member", methods=["POST"])
@role_required("faculty", "chairperson")
def staff_member():
    password = request.form["password"]
    if len(password) < 6:
        flash("The password must be at least 6 characters.", "error")
        return redirect(dashboard_url("member"))
    return save("""INSERT INTO member (roll_no, name, email, phone, join_date, role_id, password_hash)
                   VALUES (%s, %s, %s, %s, CURDATE(), %s, SHA2(%s, 256))""",
                (request.form["roll_no"].strip(), request.form["name"].strip(),
                 request.form.get("email", "").strip() or None,
                 request.form.get("phone", "").strip() or None,
                 request.form["role_id"], password),
                "Member added.", "member")


# ---------- VOLUNTEER QUEUE (faculty: refer or ignore, chairperson: approve or reject) ----------

@app.route("/staff/queue", methods=["POST"])
@role_required("faculty", "chairperson")
def staff_queue():
    user = session["user"]
    action = request.form["action"]

    if user["type"] == "faculty":
        from_status = "pending"
        outcomes = {"refer": "referred", "ignore": "ignored"}      # faculty can NOT approve
    else:
        from_status = "referred"
        outcomes = {"approve": "approved", "reject": "rejected"}   # only the chairperson can

    if action not in outcomes:
        flash("That action is not allowed.", "error")
        return redirect(dashboard_url("queue"))

    queue = deque(pending_requests(from_status))   # line up everyone waiting, oldest first
    if not queue:
        flash("No pending requests.", "error")
        return redirect(dashboard_url("queue"))

    # make sure the person on screen is still the one at the front (someone else may have acted)
    front = queue[0]
    if front[0] != request.form.get("roll_no") or str(front[4]) != request.form.get("event_id"):
        flash("The queue just changed. Please check the latest request and try again.", "error")
        return redirect(dashboard_url("queue"))

    roll_no, name, title, task, event_id, _ = queue.popleft()      # take the FRONT person out
    new_status = outcomes[action]
    if new_status == "referred":
        run_change("""UPDATE volunteer SET status = %s, referred_by = %s
                      WHERE roll_no = %s AND event_id = %s AND status = %s""",
                   (new_status, user["id"], roll_no, event_id, from_status))
        flash(f"{name}'s request for {title} was referred to the chairperson.", "success")
    else:
        run_change("UPDATE volunteer SET status = %s WHERE roll_no = %s AND event_id = %s AND status = %s",
                   (new_status, roll_no, event_id, from_status))
        flash(f"{name}'s request for {title} was {new_status}.", "success")
    return redirect(dashboard_url("queue"))


# ---------- CHAIRPERSON ONLY: approve or reject events ----------

@app.route("/chairperson/event/<int:event_id>", methods=["POST"])
@role_required("chairperson")
def chairperson_event(event_id):
    new_status = {"approve": "approved", "reject": "rejected"}.get(request.form.get("action"))
    if not new_status:
        flash("That action is not allowed.", "error")
    else:
        run_change("UPDATE event SET status = %s WHERE event_id = %s AND status = 'pending'",
                   (new_status, event_id))
        flash(f"Event {new_status}.", "success")
    return redirect(url_for("chairperson_dashboard", tab="event_approval"))


# ---------- JOIN REQUESTS (faculty AND chairperson can approve or reject) ----------

@app.route("/staff/join/<int:request_id>", methods=["POST"])
@role_required("faculty", "chairperson")
def staff_join(request_id):
    user = session["user"]
    action = request.form.get("action")
    rows = run_query("SELECT name, status FROM join_request WHERE request_id = %s", (request_id,))
    if not rows or rows[0][1] != "pending":
        flash("That request has already been handled.", "error")
        return redirect(dashboard_url("join_requests"))
    name = rows[0][0]
    reviewer = f"{user['name']} ({user['label']})"

    if action == "approve":
        role_id = request.form.get("role_id")
        if not role_id:
            flash("Please choose a role for the new member first.", "error")
            return redirect(dashboard_url("join_requests"))
        # copy the student's details (and the password they chose) into the member table
        created = try_change("""
            INSERT INTO member (roll_no, name, email, phone, join_date, role_id, password_hash)
            SELECT roll_no, name, email, phone, CURDATE(), %s, password_hash
            FROM join_request WHERE request_id = %s AND status = 'pending'""",
            (role_id, request_id))
        if created:
            run_change("""UPDATE join_request SET status = 'approved', reviewed_by = %s, reviewed_at = NOW()
                          WHERE request_id = %s""", (reviewer, request_id))
            flash(f"{name} is now a member and can log in.", "success")
    elif action == "reject":
        run_change("""UPDATE join_request SET status = 'rejected', reviewed_by = %s, reviewed_at = NOW()
                      WHERE request_id = %s""", (reviewer, request_id))
        flash(f"{name}'s request was declined.", "success")
    else:
        flash("That action is not allowed.", "error")
    return redirect(dashboard_url("join_requests"))


# ---- NEW ROUTES GO ABOVE THIS LINE ----

if __name__ == "__main__":
    app.run(debug=True)
