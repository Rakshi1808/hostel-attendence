USE hostel_attendance;

-- 1. Hostels
INSERT INTO hostels (name, gender, is_active, latitude, longitude) VALUES
                                                                       ('Boys Hostel A', 'BOYS', 1, 29.0167, 79.5167),
                                                                       ('Girls Hostel B', 'GIRLS', 1, 29.0175, 79.5175);

-- 2. Programmes
INSERT INTO programmes (programme_name, total_years, is_active) VALUES
                                                                    ('B.Tech', 4, 1),
                                                                    ('M.Tech', 2, 1);

-- 3. Rooms
INSERT INTO rooms (hostel_id, room_no, floor_no, block, capacity, is_active) VALUES
                                                                                 (1, 'A-101', 1, 'A', 2, 1),
                                                                                 (1, 'A-102', 1, 'A', 2, 1),
                                                                                 (1, 'A-201', 2, 'A', 2, 1),
                                                                                 (2, 'B-101', 1, 'B', 2, 1),
                                                                                 (2, 'B-102', 1, 'B', 2, 1),
                                                                                 (2, 'B-201', 2, 'B', 2, 1);

-- 4. Default Admin (Password: admin123)
INSERT INTO admins (name, email, password, phone, is_active) VALUES
    ('Super Admin', 'admin@hostel.local', '$2a$10$2AZcUtNHtsa95c5MjFtdE.ymVmOR9QPQdRizWOaDuI6kgmWcD4.L.', '9999999999', 1);

-- 5. Default Warden (Password: warden123)
INSERT INTO wardens (name, email, password, hostel_id, role, phone, is_active) VALUES
    ('Rahul Verma', 'warden.a@hostel.local', '$2a$10$y/s5LpbBI13VX/Cp5TCMmOnSn6RE7GfKoi.HU70kVP5LA3du7Ctji', 1, 'MAIN_WARDEN', '9876543210', 1);

-- 6. Sample Students
INSERT INTO students (roll_no, name, personal_email, password, programme_id, year_of_study, room_id, student_phone, account_status) VALUES
                                                                                                                                        ('2024BT001', 'Aarav Sharma', 'aarav@example.com', '$2a$10$PASTE_YOUR_ADMIN_HASH_HERE',
                                                                                                                                         (SELECT id FROM programmes WHERE programme_name = 'B.Tech' LIMIT 1), 2,
                                                                                                                                        (SELECT id FROM rooms WHERE room_no = 'A-101' LIMIT 1), '9000000001', 'ACTIVE'),
('2024BT002', 'Rohan Mehta', 'rohan@example.com', NULL,
 (SELECT id FROM programmes WHERE programme_name = 'B.Tech' LIMIT 1), 2,
 (SELECT id FROM rooms WHERE room_no = 'A-101' LIMIT 1), '9000000002', 'PENDING'),
('2024BT003', 'Ananya Patel', 'ananya@example.com', NULL,
 (SELECT id FROM programmes WHERE programme_name = 'B.Tech' LIMIT 1), 1,
 (SELECT id FROM rooms WHERE room_no = 'B-101' LIMIT 1), '9000000003', 'PROFILE_PENDING'),
('2024MT001', 'Priya Singh', 'priya@example.com', '$2a$10$1Avndce9z2GRs5QHWiM72.P7H6ilQ5hRw8G2HqZzIgc43uhfhc3wu',
 (SELECT id FROM programmes WHERE programme_name = 'M.Tech' LIMIT 1), 1,
 (SELECT id FROM rooms WHERE room_no = 'B-102' LIMIT 1), '9000000004', 'FACE_APPROVAL_PENDING');



-- 7. Parent Contacts
INSERT INTO parent_contacts (roll_no, parent_name, parent_phone, relation) VALUES
                                                                               ('2024BT001', 'Rajesh Sharma', '9111111101', 'FATHER'),
                                                                               ('2024BT002', 'Suresh Mehta', '9111111102', 'FATHER'),
                                                                               ('2024BT003', 'Meera Patel', '9111111103', 'MOTHER'),
                                                                               ('2024MT001', 'Vikram Singh', '9111111104', 'FATHER');

-- 8. Sample Activation Code (for PENDING student)
INSERT INTO student_activations (roll_no, activation_code, expires_at, activated) VALUES
    ('2024BT002', '123456', DATE_ADD(NOW(), INTERVAL 7 DAY), 0);

-- 9. Sample Attendance Session & Log
INSERT INTO attendance_sessions (session_date, window_start, window_end, hostel_id) VALUES
    (CURDATE(), '08:30:00', '09:30:00', 1);

INSERT INTO attendance_logs (roll_no, session_id, confidence, latitude, longitude, ip_address, marked_by) VALUES
    ('2024BT001', LAST_INSERT_ID(), 0.94, 29.0167, 79.5167, '127.0.0.1', 'STUDENT');