# 🏠 Face-Authenticated Geolocation Verification Hostel Attendance System

![Version](https://img.shields.io/badge/version-v1.0-blue.svg)
![Backend](https://img.shields.io/badge/Backend-Spring%20Boot%20%7C%20JWT-green.svg)
![Database](https://img.shields.io/badge/Database-MySQL%208-orange.svg)
![AI Service](https://img.shields.io/badge/Face%20Auth-Python%20%7C%20Flask-yellow.svg)
![Frontend](https://img.shields.io/badge/Frontend-React%20%7C%20Vite-61DAFB.svg)

A full-stack, security-first **hostel attendance system** that combines **real-time Face Authentication**, **Geolocation Verification**, and **Role-Based Access Control (Admin, Warden, Student)** to eliminate proxy attendance.

---

## 🎯 The Problem & Our Solution

Traditional hostel attendance relies on manual registers, roll calls, or simple check-in forms that are slow, error-prone, and easy to bypass.

**Our Solution:**
Students can now mark their attendance **directly from their own phone**—no queues, no paper registers—while the system strictly verifies:
1. **Who is marking it** (Face Authentication powered by Python/Flask).
2. **Where they are marking it** (Geolocation verification against the hostel's coordinates).
3. **When they are marking it** (Active session window controlled by the Warden).

---

## ✨ Key Features (v1)

- **Role-Based Dashboards:** Dedicated flows for **Admin**, **Warden**, and **Student** protected by JWT authentication.
- **Student Activation Pipeline:** Structured onboarding flow:  
  `PENDING` → `PROFILE_PENDING` → `FACE_PENDING` → `FACE_APPROVAL_PENDING` → `ACTIVE`
- **Face Approval System:** Students submit face data; Wardens review and approve faces before attendance marking is enabled.
- **Geolocation-Verified Attendance:** Attendance logs capture confidence score, latitude/longitude, and IP address inside time-bound attendance sessions.
- **Absentee Management:** Wardens can view active sessions, marked logs, and absentees per hostel.
- **Zero-Hassle Demo Setup:** Includes `schema.sql` and `dummy_data.sql` with pre-hashed BCrypt demo accounts for instant testing.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend API** | Java, Spring Boot, Spring Security, JWT, BCrypt |
| **Database** | MySQL 8 |
| **Face Verification Service** | Python, Flask |
| **Frontend** | React, Vite, CSS |

---

## 📁 Project Structure

```text
hostel-attendence/
├── backend/                  # Spring Boot REST API & JWT security
├── database/
│   ├── schema.sql            # Full database schema (no data)
│   └── dummy_data.sql        # Sample hostels, rooms, programmes, users & logs
├── fr-service/               # Python (Flask) face verification microservice
├── frontend/                 # React (Vite) web application
└── README.md
```

---

## 🚀 How to Run Locally (v1 Setup Guide)

Follow these steps in order to run the entire project on your laptop:

### Step 1: Database Setup (MySQL)
1. Open **MySQL Workbench**.
2. Run **`database/schema.sql`** to create the `hostel_attendance` database and all tables.
3. Run **`database/dummy_data.sql`** to load sample hostels, rooms, programmes, students, an active attendance session, and the default login accounts.

### Step 2: Backend Setup (Spring Boot)
1. Navigate to `backend/src/main/resources/`.
2. Copy **`application-example.properties`** and rename the copy to **`application.properties`**.
3. Update your local values inside `application.properties`:
   - `spring.datasource.url` → `jdbc:mysql://localhost:3306/hostel_attendance`
   - `spring.datasource.password` → your MySQL password
   - `face.service.base-dir` → path to your local `fr-service` folder (use forward slashes `/`)
4. Open `backend/` in IntelliJ IDEA (or your IDE) and run `BackendApplication` (or use `mvn spring-boot:run`).

### Step 3: Face Recognition Service (Python / Flask)
1. Open a terminal inside `fr-service/`.
2. Create/activate your virtual environment (`.venv`) and install the required Python packages.
3. Start the Flask service.

### Step 4: Frontend Setup (React / Vite)
1. Open a terminal inside `frontend/`.
2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Open the local URL shown in your terminal (e.g., `http://localhost:5173`).

---

## 🔑 Default Demo Credentials (`dummy_data.sql`)

Once you run `dummy_data.sql`, you can log in immediately using these accounts:

| Role | Email / Roll No | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@hostel.local` | `admin123` |
| **Warden** | `warden.a@hostel.local` | `warden123` |
| **Active Student (Aarav)** | `aarav@example.com` (Roll: `2024BT001`) | `student123` |

> *Note: Additional sample students in `PENDING`, `PROFILE_PENDING`, and `FACE_APPROVAL_PENDING` states are also included in `dummy_data.sql` to test onboarding and approval flows.*

---

## 🔄 Role & Application Flow

1. **Admin** logs in to manage hostels, rooms, programmes, and wardens.
2. **Warden** manages their assigned hostel, approves pending student faces, creates attendance sessions, and tracks absentees.
3. **Student** completes account activation, uploads face verification data, waits for Warden approval, and marks daily attendance from their phone during the active session window.

---

## 🗺️ Upcoming Updates (Roadmap)

We are actively improving this system beyond **v1**. Planned upcoming features include:
- **📶 Wi-Fi Verification:** Ensure attendance can only be marked when connected to the authorized hostel Wi-Fi network.
- **📱 Mobile App (Capacitor):** Package the React frontend into a native Android/iOS app using Capacitor for a smoother mobile experience.
- **➕ Full Admin/Warden UI Management:** Add dedicated UI screens for creating/managing Admins, Wardens, and Hostels directly from the dashboard.
- **📊 Attendance Analytics & Reports:** Export monthly attendance sheets and absentee summaries (CSV/PDF).
- **🔔 Automated Notifications:** Notify parents/wardens for repeated absences or pending face approvals.

---

## 👥 Creators

| Name | Role & Contributions | GitHub | LinkedIn |
| :--- | :--- | :--- | :--- |
| **Toshib Ansari** | Backend Development, System Design & REST API Architecture | [@toshib2808](https://github.com/toshib2808) | [LinkedIn](https://www.linkedin.com/in/toshib-ansari-89ba863a7) |
| **AMARAGONDA Rakshitha Goud** | Python Face Verification Service, Database Design & Frontend Development | [@Rakshi1808](https://github.com/Rakshi1808) | [LinkedIn](https://www.linkedin.com/in/rakshitha-goud-b465b123a) |

---

## 📄 Note
Keep your real `application.properties`, Python `.venv/`, and `frontend/node_modules/` out of Git version control. Use `application-example.properties` as your configuration template.
