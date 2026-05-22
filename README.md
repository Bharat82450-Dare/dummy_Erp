# Campus Knowledge Agent ERP

A production-ready backend + admin panel that acts as the **single source of truth** for a campus AI chatbot.
The chatbot **never** touches Firestore directly — it only calls these REST APIs.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Project Structure](#project-structure)
3. [Firebase Project Setup](#firebase-project-setup)
4. [Running the Seed Script](#running-the-seed-script)
5. [Deploying Cloud Functions](#deploying-cloud-functions)
6. [Running the Admin Panel](#running-the-admin-panel)
7. [Complete API Reference](#complete-api-reference)
8. [Chatbot Integration Guide (Beginner)](#chatbot-integration-guide-beginner)
9. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

```
┌─────────────────────┐      HTTPS REST calls      ┌──────────────────────────┐
│   AI Chatbot        │ ─────────────────────────▶  │  Cloud Functions         │
│   (any platform)    │                              │  Express.js API          │
│                     │ ◀─────────────────────────  │  asia-south1             │
└─────────────────────┘      JSON responses          └──────────┬───────────────┘
                                                                │ Firebase Admin SDK
┌─────────────────────┐                              ┌──────────▼───────────────┐
│   ERP Admin Panel   │ ─── Firebase Auth ─────────▶ │  Firestore Database      │
│   React + Vite      │ ─── REST API calls ────────▶ │                          │
│   localhost:5173    │                              │  Collections:            │
└─────────────────────┘                              │  • users (1280 docs)     │
                                                     │  • timetable (384 docs)  │
                                                     │  • notices (12 docs)     │
                                                     │  • events (15 docs)      │
                                                     │  • faqs (25 docs)        │
                                                     │  • fee_structure (3 docs)│
                                                     └──────────────────────────┘
```

**Key principle:** The chatbot is completely decoupled from Firestore.
It only knows about the REST API URL. This means you can change your database
structure at any time without touching the chatbot code.

---

## Project Structure

```
campus-erp/
├── functions/                  ← Firebase Cloud Functions (the REST API)
│   └── src/
│       ├── middleware/
│       │   └── auth.js         ← JWT verification + role guard
│       ├── routes/
│       │   ├── timetable.js    ← GET /timetable, /timetable/week, PUT /timetable/:id
│       │   ├── notices.js      ← GET /notices, POST, PUT, DELETE
│       │   ├── events.js       ← GET /events, POST, PUT, DELETE
│       │   ├── faqs.js         ← GET /faqs, POST, PUT, DELETE
│       │   └── users.js        ← GET /users, GET /users/:uid, PATCH status
│       └── index.js            ← Express app entry point
│
├── erp-admin/                  ← React + Vite admin panel (localhost:5173)
│   └── src/
│       ├── context/
│       │   └── AuthContext.jsx ← Firebase Auth state + token management
│       ├── services/
│       │   └── api.js          ← All Axios API calls (single source)
│       ├── components/
│       │   ├── Sidebar.jsx
│       │   ├── ProtectedRoute.jsx
│       │   └── DataTable.jsx
│       └── pages/
│           ├── Login.jsx
│           ├── Dashboard.jsx   ← Stats: students, faculty, notices, events
│           ├── Students.jsx    ← Table with filters + pagination
│           ├── Timetable.jsx   ← Week view with slot editor
│           ├── Notices.jsx     ← Create / edit / toggle active
│           ├── Events.jsx      ← Upcoming events management
│           └── FAQs.jsx        ← FAQ list grouped by category
│
├── scripts/
│   └── seed.js                 ← Populates Firestore with dummy data
│
├── firestore.rules             ← Security rules
├── firebase.json               ← Firebase config (region: asia-south1)
└── .gitignore
```

---

## Firebase Project Setup

### Step 1 — Create a Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → name it (e.g. `campus-erp`) → Continue
3. Disable Google Analytics (optional) → **Create project**

### Step 2 — Enable Firestore

1. In the left sidebar: **Build → Firestore Database**
2. Click **Create database**
3. Choose **Production mode** → Select region **`asia-south1` (Mumbai)**
4. Click **Enable**

### Step 3 — Enable Authentication

1. In the left sidebar: **Build → Authentication**
2. Click **Get started**
3. Under **Sign-in providers** → Click **Email/Password** → Enable it → Save

### Step 4 — Create your admin account

1. Still in Authentication → **Users** tab
2. Click **Add user**
3. Enter your email and a password → **Add user**
4. Copy the **User UID** shown in the table (you'll need it in Step 5)

### Step 5 — Add your admin to Firestore

1. Go to **Firestore Database → + Start collection**
2. Collection ID: `users` → Next
3. Document ID: paste your **User UID** from Step 4
4. Add these fields exactly:

   | Field       | Type    | Value              |
   |-------------|---------|-------------------|
   | uid         | string  | `<your UID>`       |
   | name        | string  | `Admin`            |
   | email       | string  | `your@email.com`   |
   | role        | string  | `admin`            |
   | branch      | string  | `CS`               |
   | division    | string  | `A`                |
   | year        | number  | `0`                |
   | isActive    | boolean | `true`             |

5. Click **Save**

### Step 6 — Download the service account key

1. Click the **gear icon ⚙️** → **Project Settings**
2. Go to the **Service Accounts** tab
3. Click **Generate new private key** → **Generate Key**
4. A `.json` file downloads — move it to the **project root** (`S:\projects\dummy_Erp\`)
5. The seed script will auto-detect it (any file matching `*firebase-adminsdk*.json`)

### Step 7 — Configure the admin panel

```bash
cd erp-admin
cp .env.example .env
```

Open `.env` and fill in your Firebase config values.
Find them at: **Firebase Console → Project Settings → General → Your apps → SDK setup**

```env
VITE_API_BASE_URL=https://asia-south1-YOUR_PROJECT_ID.cloudfunctions.net/api
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123
```

---

## Running the Seed Script

The seed script populates Firestore with realistic dummy data:
- **1,280 students** across 4 years × 4 branches × 4 divisions × 4 sections
- **384 timetable documents** (every year/branch/division/day combination)
- **12 notices**, **15 events**, **3 fee structure docs**, **25 FAQs**

```bash
cd scripts
npm install
node seed.js
```

Expected output:
```
🔑 Using service account key: dummy-erp-firebase-adminsdk-xxx.json
🎓 Starting seed script...
📚 Seeding users…
  📦 Committing batch 1 of 3 (users)…
  📦 Committing batch 2 of 3 (users)…
  📦 Committing batch 3 of 3 (users)…
✅ Users seeded: 1280 documents
📅 Seeding timetable — 384 documents…
✅ Timetable seeded: 384 documents
📢 Seeding notices — 12 documents…
✅ Notices seeded: 12 documents
🎉 Seeding events — 15 documents…
✅ Events seeded: 15 documents
💰 Seeding fee structure — 3 documents…
✅ Fee structure seeded: 3 documents
❓ Seeding FAQs — 25 documents…
✅ FAQs seeded: 25 documents
🚀 All seed data pushed successfully!
```

> ⚠️ Running the seed script again will **overwrite** all seeded documents.

---

## Deploying Cloud Functions

```bash
# From project root
cd functions
npm install

# Deploy
firebase deploy --only functions
```

After deploy, your API is live at:
```
https://asia-south1-YOUR_PROJECT_ID.cloudfunctions.net/api
```

Update `VITE_API_BASE_URL` in `erp-admin/.env` with this URL, then rebuild the admin panel.

---

## Running the Admin Panel

```bash
cd erp-admin
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and sign in with the admin account you created in Firebase Authentication.

To build for production:
```bash
npm run build
firebase deploy --only hosting
```

---

## Complete API Reference

### Base URL
```
https://asia-south1-YOUR_PROJECT_ID.cloudfunctions.net/api
```

### Response format (all endpoints)
```json
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": "description of what went wrong" }
```

All timestamps are returned as **ISO 8601 strings** (e.g. `"2026-07-01T10:00:00.000Z"`).

---

### 🔓 Public Routes — No authentication required

These routes are intentionally public so the chatbot can call them without any login.

---

#### `GET /notices`

Returns all active notices. Optionally filter by branch, division, or year.
Notices with `null` targets are **always included** (they are college-wide).

**Query parameters:**

| Parameter  | Type   | Required | Description                            |
|------------|--------|----------|----------------------------------------|
| `branch`   | string | No       | `CS` \| `CIVIL` \| `EXTC` \| `MECH`   |
| `division` | string | No       | `A` \| `B` \| `C` \| `D`              |
| `year`     | number | No       | `1` \| `2` \| `3` \| `4`              |

**Example request:**
```
GET /notices?branch=CS
```

**Example response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "abc123",
      "title": "Mid-Semester Examination Timetable Released",
      "body": "The mid-semester examination timetable for all branches...",
      "targetBranch": null,
      "targetDivision": null,
      "targetYear": null,
      "category": "examination",
      "isActive": true,
      "publishedBy": "seed_admin",
      "publishedAt": "2026-07-01T10:00:00.000Z"
    },
    {
      "id": "def456",
      "title": "Attendance Shortage Warning — TY CS Division B",
      "body": "Students of TY Computer Engineering Division B...",
      "targetBranch": "CS",
      "targetDivision": "B",
      "targetYear": null,
      "category": "attendance",
      "isActive": true,
      "publishedAt": "2026-07-01T09:00:00.000Z"
    }
  ]
}
```

---

#### `GET /events`

Returns all upcoming events (date ≥ today). Optionally filter by branch.

**Query parameters:**

| Parameter | Type   | Required | Description          |
|-----------|--------|----------|----------------------|
| `branch`  | string | No       | Filter by branch     |

**Example request:**
```
GET /events
```

**Example response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "evt001",
      "name": "AI & Machine Learning Workshop",
      "description": "Hands-on workshop on Python, Scikit-learn, TensorFlow...",
      "date": "2026-07-05",
      "endDate": "2026-07-06",
      "time": "10:00",
      "venue": "CS Lab-2 & CS Lab-3",
      "targetBranch": "CS",
      "type": "workshop",
      "registrationLink": null,
      "createdAt": "2026-06-01T00:00:00.000Z"
    }
  ]
}
```

---

#### `GET /faqs`

Returns all active FAQs. Optionally search by keyword across question, answer, and keywords array.

**Query parameters:**

| Parameter | Type   | Required | Description                                      |
|-----------|--------|----------|--------------------------------------------------|
| `query`   | string | No       | Keyword to search (e.g. `attendance`, `fee`)     |

**Example request:**
```
GET /faqs?query=attendance
```

**Example response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "faq001",
      "question": "What is the minimum attendance required to appear in exams?",
      "answer": "Students must maintain a minimum of 75% attendance...",
      "category": "examination",
      "keywords": ["attendance", "minimum", "exam", "75", "detained"],
      "isActive": true,
      "createdAt": "2026-06-01T00:00:00.000Z"
    }
  ]
}
```

---

### 🔐 Protected Routes — Firebase JWT required

For protected routes, include this header with **every request**:
```
Authorization: Bearer <Firebase_ID_Token>
```

See the [Chatbot Integration Guide](#chatbot-integration-guide-beginner) below for how to get this token.

---

#### `GET /timetable`

Returns the timetable for a specific branch, division, and day.

> Document IDs are pre-built as `{year}_{branch}_{division}_{day}` so this is a **single document lookup** — extremely fast.

**Query parameters:**

| Parameter  | Type   | Required | Description                             |
|------------|--------|----------|-----------------------------------------|
| `year`     | string | Yes      | `FY` \| `SY` \| `TY` \| `LY`           |
| `branch`   | string | Yes      | `CS` \| `CIVIL` \| `EXTC` \| `MECH`    |
| `division` | string | Yes      | `A` \| `B` \| `C` \| `D`               |
| `day`      | string | Yes      | `Monday` through `Saturday`             |

**Example request:**
```
GET /timetable?year=TY&branch=CS&division=A&day=Monday
Authorization: Bearer eyJhbGci...
```

**Example response:**
```json
{
  "success": true,
  "data": {
    "id": "TY_CS_A_Monday",
    "year": "TY",
    "branch": "CS",
    "division": "A",
    "day": "Monday",
    "slots": [
      {
        "slotId": "1",
        "startTime": "08:00",
        "endTime": "09:00",
        "subject": "Operating Systems",
        "subjectCode": "CS301",
        "faculty": "Prof. A. Deshmukh",
        "room": "CR-201",
        "type": "lecture"
      },
      {
        "slotId": "L",
        "startTime": "12:00",
        "endTime": "13:00",
        "subject": "Lunch Break",
        "subjectCode": "",
        "faculty": "",
        "room": "",
        "type": "break"
      },
      {
        "slotId": "6",
        "startTime": "14:00",
        "endTime": "16:00",
        "subject": "Web Technologies Lab",
        "subjectCode": "CS306",
        "faculty": "Prof. M. Shinde",
        "room": "CS-Lab-2",
        "type": "lab"
      }
    ],
    "updatedAt": "2026-06-01T00:00:00.000Z"
  }
}
```

---

#### `GET /timetable/week`

Returns all 6 days at once for a branch + division.

**Query parameters:** `year`, `branch`, `division` (all required)

**Example request:**
```
GET /timetable/week?year=TY&branch=CS&division=A
Authorization: Bearer eyJhbGci...
```

**Example response:**
```json
{
  "success": true,
  "data": {
    "Monday":    { "id": "TY_CS_A_Monday",    "slots": [...] },
    "Tuesday":   { "id": "TY_CS_A_Tuesday",   "slots": [...] },
    "Wednesday": { "id": "TY_CS_A_Wednesday", "slots": [...] },
    "Thursday":  { "id": "TY_CS_A_Thursday",  "slots": [...] },
    "Friday":    { "id": "TY_CS_A_Friday",    "slots": [...] },
    "Saturday":  { "id": "TY_CS_A_Saturday",  "slots": [...] }
  }
}
```

---

#### `GET /users` *(admin only)*

Returns a paginated list of users with optional filters.

**Query parameters:**

| Parameter  | Description                          |
|------------|--------------------------------------|
| `role`     | `student` \| `faculty` \| `admin`   |
| `branch`   | `CS` \| `CIVIL` \| `EXTC` \| `MECH` |
| `division` | `A` \| `B` \| `C` \| `D`            |
| `year`     | `1` \| `2` \| `3` \| `4`            |
| `page`     | Page number (default: `1`, size: 20) |

#### `GET /users/:uid` *(admin or own profile)*
#### `PATCH /users/:uid/status` *(admin only)* — body: `{ "isActive": false }`

---

#### `POST /notices` *(faculty or admin)*

```json
{
  "title": "Important Notice",
  "body": "Full text of the notice...",
  "targetBranch": "CS",
  "targetDivision": null,
  "targetYear": 3
}
```
Set any target field to `null` to broadcast to everyone.

#### `PUT /notices/:id` *(faculty or admin)*
#### `DELETE /notices/:id` *(admin only)*

#### `POST /events` *(admin only)*
#### `PUT /events/:id` *(admin only)*
#### `DELETE /events/:id` *(admin only)*

#### `POST /faqs` *(admin only)*
#### `PUT /faqs/:id` *(admin only)*
#### `DELETE /faqs/:id` *(admin only)*

#### `PUT /timetable/:docId` *(admin only)*
```json
{ "slots": [ { "slotId": "1", "startTime": "08:00", "endTime": "09:00", "subject": "OS", "subjectCode": "CS301", "faculty": "Prof. X", "room": "CR-201", "type": "lecture" } ] }
```

---

## Chatbot Integration Guide (Beginner)

This section walks you through **exactly** how to call this API from a chatbot — step by step, with real code examples.

### What you need

| Item | Where to get it |
|------|-----------------|
| API Base URL | `https://asia-south1-YOUR_PROJECT_ID.cloudfunctions.net/api` |
| Firebase Project ID | Firebase Console → Project Settings → General |
| Firebase Web API Key | Firebase Console → Project Settings → General → `apiKey` |

---

### Step 1 — Understanding public vs protected routes

The API has two types of routes:

```
PUBLIC  (no login needed)  →  /notices, /events, /faqs
PROTECTED (login required) →  /timetable, /users
```

For a chatbot that only **reads** data, you only need:
- **Public routes** → call directly, no setup needed
- **Timetable** → needs a login token (see Step 3)

---

### Step 2 — Calling a public route (simplest case)

This works from any language, any platform, no authentication.

**Python example:**
```python
import requests

BASE_URL = "https://asia-south1-YOUR_PROJECT_ID.cloudfunctions.net/api"

# ── Get all notices ──────────────────────────────────────────────
response = requests.get(f"{BASE_URL}/notices")
data = response.json()

if data["success"]:
    for notice in data["data"]:
        print(notice["title"])
        print(notice["body"])
        print("---")

# ── Get notices for CS branch only ───────────────────────────────
response = requests.get(f"{BASE_URL}/notices", params={"branch": "CS"})

# ── Get FAQs matching a keyword ──────────────────────────────────
response = requests.get(f"{BASE_URL}/faqs", params={"query": "attendance"})
faqs = response.json()["data"]
if faqs:
    print(faqs[0]["answer"])

# ── Get all upcoming events ──────────────────────────────────────
response = requests.get(f"{BASE_URL}/events")
events = response.json()["data"]
for event in events:
    print(f"{event['name']} — {event['date']} at {event['venue']}")
```

**JavaScript / Node.js example:**
```javascript
const BASE_URL = 'https://asia-south1-YOUR_PROJECT_ID.cloudfunctions.net/api';

// Get all FAQs about fees
const res = await fetch(`${BASE_URL}/faqs?query=fee`);
const { data } = await res.json();
console.log(data[0].answer);
```

---

### Step 3 — Getting a Firebase ID Token (for timetable)

To call `/timetable`, the chatbot needs a **Firebase ID token**. This is a JWT that proves who is calling the API.

#### Option A — Sign in with email + password (easiest for a backend chatbot)

Create a dedicated chatbot user in Firebase Auth:
1. Firebase Console → Authentication → Add user
2. Email: `chatbot@campus.edu`, Password: (strong password)
3. Add a Firestore document in `users` collection:
   - Document ID: the chatbot user's UID
   - Fields: `role: "student"`, `branch: "CS"`, `division: "A"`, `year: "TY"`, `yearNumber: 3`, `isActive: true`

Then exchange email/password for a token using the **Firebase Auth REST API**:

```python
import requests

FIREBASE_API_KEY = "AIzaSy..."   # from your .env file

def get_firebase_token(email, password):
    url = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={FIREBASE_API_KEY}"
    payload = {
        "email": email,
        "password": password,
        "returnSecureToken": True
    }
    response = requests.post(url, json=payload)
    result = response.json()

    if "idToken" in result:
        return result["idToken"]   # use this as Bearer token
    else:
        raise Exception(f"Login failed: {result.get('error', {}).get('message')}")

# ── Use it ───────────────────────────────────────────────────────
token = get_firebase_token("chatbot@campus.edu", "your_password")

headers = {"Authorization": f"Bearer {token}"}
response = requests.get(
    f"{BASE_URL}/timetable",
    params={"year": "TY", "branch": "CS", "division": "A", "day": "Monday"},
    headers=headers
)

timetable = response.json()["data"]
for slot in timetable["slots"]:
    if slot["type"] != "break":
        print(f"{slot['startTime']} - {slot['subject']} | {slot['faculty']} | {slot['room']}")
```

> **Token expiry:** Firebase ID tokens expire after **1 hour**. Call the sign-in endpoint again to get a fresh token when you get a `401` response.

**JavaScript / Node.js example:**
```javascript
const BASE_URL = 'https://asia-south1-YOUR_PROJECT_ID.cloudfunctions.net/api';
const FIREBASE_API_KEY = 'AIzaSy...';

async function getToken(email, password) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = await res.json();
  return data.idToken;
}

async function getTimetable(token, year, branch, division, day) {
  const url = new URL(`${BASE_URL}/timetable`);
  url.searchParams.set('year', year);
  url.searchParams.set('branch', branch);
  url.searchParams.set('division', division);
  url.searchParams.set('day', day);

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}

// Usage
const token = await getToken('chatbot@campus.edu', 'password');
const result = await getTimetable(token, 'TY', 'CS', 'A', 'Monday');
console.log(result.data.slots);
```

---

### Step 4 — Real chatbot query examples

Here are complete examples matching common student questions to API calls:

---

#### "What is my timetable for today?"

```python
from datetime import datetime

# Map Python weekday number to day name
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
today = DAYS[datetime.today().weekday()]  # e.g. "Monday"

# Get student's details from context (year, branch, division)
student_year = "TY"
student_branch = "CS"
student_division = "A"

token = get_firebase_token("chatbot@campus.edu", "password")

response = requests.get(
    f"{BASE_URL}/timetable",
    params={"year": student_year, "branch": student_branch,
            "division": student_division, "day": today},
    headers={"Authorization": f"Bearer {token}"}
)

slots = response.json()["data"]["slots"]

# Format for chatbot reply
reply = f"📅 Your timetable for {today}:\n\n"
for slot in slots:
    if slot["type"] == "break":
        reply += f"🍽️  {slot['startTime']} — Lunch Break\n"
    elif slot["type"] == "lab":
        reply += f"🔬 {slot['startTime']}–{slot['endTime']} | {slot['subject']} | {slot['room']}\n"
    else:
        reply += f"📖 {slot['startTime']} | {slot['subject']} | {slot['faculty']} | {slot['room']}\n"

print(reply)
```

---

#### "Are there any notices for me?"

```python
# Pass student's branch and year
response = requests.get(
    f"{BASE_URL}/notices",
    params={"branch": "CS", "year": 3}
)
notices = response.json()["data"]

if not notices:
    reply = "No active notices for you right now."
else:
    reply = f"📢 You have {len(notices)} notice(s):\n\n"
    for n in notices[:3]:   # show top 3
        reply += f"• {n['title']}\n  {n['body'][:100]}...\n\n"
```

---

#### "What events are coming up?"

```python
response = requests.get(f"{BASE_URL}/events")
events = response.json()["data"]

if not events:
    reply = "No upcoming events at the moment."
else:
    reply = "🎯 Upcoming events:\n\n"
    for ev in events[:5]:
        reply += f"• {ev['name']}\n"
        reply += f"  📅 {ev['date']}  📍 {ev['venue']}\n\n"
```

---

#### "What is the fee for B.Tech?"

```python
# FAQs contain fee info — search by keyword
response = requests.get(f"{BASE_URL}/faqs", params={"query": "tuition fee btech"})
faqs = response.json()["data"]

if faqs:
    reply = faqs[0]["answer"]  # return the best matching answer
else:
    reply = "Sorry, I couldn't find fee information."
```

---

#### "What is the minimum attendance?"

```python
response = requests.get(f"{BASE_URL}/faqs", params={"query": "attendance"})
faqs = response.json()["data"]

reply = faqs[0]["answer"] if faqs else "No information found."
```

---

### Step 5 — Handling token expiry gracefully

Firebase tokens expire after 1 hour. Here is a simple wrapper that auto-refreshes:

```python
import time

class CampusERPClient:
    def __init__(self, base_url, firebase_api_key, email, password):
        self.base_url = base_url
        self.api_key = firebase_api_key
        self.email = email
        self.password = password
        self.token = None
        self.token_expiry = 0

    def _refresh_token(self):
        url = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={self.api_key}"
        r = requests.post(url, json={
            "email": self.email,
            "password": self.password,
            "returnSecureToken": True
        })
        result = r.json()
        self.token = result["idToken"]
        self.token_expiry = time.time() + 3500   # refresh 100s before actual expiry

    def _headers(self):
        if not self.token or time.time() > self.token_expiry:
            self._refresh_token()
        return {"Authorization": f"Bearer {self.token}"}

    def get_notices(self, branch=None, year=None):
        params = {}
        if branch: params["branch"] = branch
        if year:   params["year"] = year
        r = requests.get(f"{self.base_url}/notices", params=params)
        return r.json()["data"]

    def get_events(self, branch=None):
        params = {"branch": branch} if branch else {}
        r = requests.get(f"{self.base_url}/events", params=params)
        return r.json()["data"]

    def get_faqs(self, query=None):
        params = {"query": query} if query else {}
        r = requests.get(f"{self.base_url}/faqs", params=params)
        return r.json()["data"]

    def get_timetable(self, year, branch, division, day):
        r = requests.get(
            f"{self.base_url}/timetable",
            params={"year": year, "branch": branch, "division": division, "day": day},
            headers=self._headers()
        )
        return r.json()["data"]

    def get_week(self, year, branch, division):
        r = requests.get(
            f"{self.base_url}/timetable/week",
            params={"year": year, "branch": branch, "division": division},
            headers=self._headers()
        )
        return r.json()["data"]


# ── Usage ─────────────────────────────────────────────────────────
client = CampusERPClient(
    base_url="https://asia-south1-YOUR_PROJECT_ID.cloudfunctions.net/api",
    firebase_api_key="AIzaSy...",
    email="chatbot@campus.edu",
    password="your_password"
)

# These auto-refresh the token when needed
notices   = client.get_notices(branch="CS")
events    = client.get_events()
faqs      = client.get_faqs(query="attendance")
timetable = client.get_timetable("TY", "CS", "A", "Monday")
week      = client.get_week("TY", "CS", "A")
```

---

### Step 6 — Quick reference card

```
QUESTION TYPE              →  API CALL
────────────────────────────────────────────────────────────────────
"My timetable today"       →  GET /timetable?year=TY&branch=CS&division=A&day=Monday  🔐
"My weekly timetable"      →  GET /timetable/week?year=TY&branch=CS&division=A        🔐
"Any notices for me?"      →  GET /notices?branch=CS&year=3                           🔓
"Upcoming events?"         →  GET /events                                             🔓
"Events for CS branch?"    →  GET /events?branch=CS                                   🔓
"What is the fee?"         →  GET /faqs?query=fee                                     🔓
"Minimum attendance?"      →  GET /faqs?query=attendance                              🔓
"How to apply leave?"      →  GET /faqs?query=leave                                   🔓
"Library timings?"         →  GET /faqs?query=library                                 🔓
"Scholarship available?"   →  GET /faqs?query=scholarship                             🔓
"Exam schedule?"           →  GET /notices?branch=CS  (check category=examination)    🔓

🔓 = no token needed    🔐 = needs Bearer token
```

---

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `401 Unauthorized` | Token missing or expired | Re-call the sign-in endpoint to get a new token |
| `403 Forbidden` | Valid token but no Firestore user doc | Add a document in `users` collection with the user's UID |
| Stats show `—` on dashboard | API calls failing due to missing Firestore indexes | Already fixed — all routes now sort in JS, no indexes required |
| Timetable returns 404 | Wrong year/branch/division/day combination | Check that the doc `TY_CS_A_Monday` exists in Firestore |
| FAQs / Notices empty | Data not seeded | Run `node scripts/seed.js` |
| `functions.region is not a function` | Using Firebase Functions v4+ with old v1 API | Fixed — using `onRequest({ region: 'asia-south1' }, app)` |
| `Cannot find module serviceAccountKey.json` | Key file missing or wrong name | Place the downloaded `.json` in the project root — any file matching `*firebase-adminsdk*.json` is auto-detected |
