-- BPVision AI demo seed data
-- Password login is intentionally not seeded; create users through /api/v1/auth/register.

INSERT INTO users (
    id, email, full_name, phone, gender, height_cm, weight_kg,
    provider, is_active, is_admin, is_verified
) VALUES
    (1, 'demo@bpvision.ai', 'Demo Patient', '+1-555-0100', 'unspecified', 172, 78, 'email', TRUE, FALSE, TRUE),
    (2, 'admin@bpvision.ai', 'System Admin', '+1-555-0101', 'unspecified', NULL, NULL, 'email', TRUE, TRUE, TRUE)
ON CONFLICT (id) DO NOTHING;

SELECT setval('users_id_seq', GREATEST((SELECT MAX(id) FROM users), 1));

INSERT INTO readings (
    user_id, systolic, diastolic, pulse, status, source, arm, position, notes, recorded_at
) VALUES
    (1, 148, 94, 82, 'stage_2', 'manual', 'left', 'sitting', 'Before medication adjustment', NOW() - INTERVAL '14 days'),
    (1, 142, 90, 79, 'stage_2', 'manual', 'left', 'sitting', 'Morning reading', NOW() - INTERVAL '12 days'),
    (1, 136, 86, 76, 'stage_1', 'manual', 'right', 'sitting', 'After walking', NOW() - INTERVAL '10 days'),
    (1, 132, 84, 74, 'stage_1', 'ocr', 'left', 'sitting', 'Imported from device photo', NOW() - INTERVAL '8 days'),
    (1, 128, 79, 72, 'elevated', 'manual', 'left', 'sitting', 'Evening reading', NOW() - INTERVAL '6 days'),
    (1, 126, 78, 70, 'elevated', 'manual', 'right', 'sitting', 'Good sleep night before', NOW() - INTERVAL '4 days'),
    (1, 121, 77, 68, 'elevated', 'ocr', 'left', 'sitting', 'OCR confidence high', NOW() - INTERVAL '2 days'),
    (1, 118, 76, 66, 'normal', 'manual', 'left', 'sitting', 'Post exercise recovery', NOW() - INTERVAL '1 day'),
    (1, 124, 80, 71, 'stage_1', 'manual', 'left', 'sitting', 'Today morning', NOW() - INTERVAL '3 hours')
ON CONFLICT DO NOTHING;

INSERT INTO medications (
    user_id, name, dosage, frequency, times_of_day, instructions, prescribing_doctor, start_date, is_active
) VALUES
    (1, 'Lisinopril', '10 mg', 'daily', '["08:00"]', 'Take after breakfast with water.', 'Dr. Morgan Lee', NOW() - INTERVAL '45 days', TRUE),
    (1, 'Amlodipine', '5 mg', 'daily', '["20:00"]', 'Take in the evening.', 'Dr. Morgan Lee', NOW() - INTERVAL '45 days', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO medication_logs (medication_id, user_id, status, logged_at, notes)
SELECT m.id, m.user_id, 'taken', NOW() - INTERVAL '1 day', 'Demo adherence log'
FROM medications m
WHERE m.user_id = 1
ON CONFLICT DO NOTHING;

INSERT INTO lifestyle_entries (
    user_id, entry_date, steps, exercise_minutes, exercise_type, sodium_mg,
    calories, water_ml, alcohol_units, caffeine_mg, sleep_hours, stress_level,
    smoking, weight_kg, notes
) VALUES
    (1, CURRENT_DATE - 6, 6200, 25, 'walk', 2100, 2050, 2100, 0, 120, 6.5, 6, FALSE, 78.4, 'Busy workday'),
    (1, CURRENT_DATE - 5, 8100, 35, 'walk', 1800, 1980, 2300, 0, 90, 7.2, 4, FALSE, 78.2, 'Lower stress'),
    (1, CURRENT_DATE - 4, 7600, 30, 'cycling', 1700, 2020, 2500, 0, 80, 7.5, 4, FALSE, 78.0, 'Felt good'),
    (1, CURRENT_DATE - 3, 5400, 15, 'walk', 2400, 2200, 1800, 1, 160, 5.8, 7, FALSE, 78.3, 'High sodium meal'),
    (1, CURRENT_DATE - 2, 9300, 40, 'walk', 1600, 1950, 2600, 0, 80, 7.8, 3, FALSE, 77.8, 'Best day this week'),
    (1, CURRENT_DATE - 1, 7000, 25, 'yoga', 1750, 2000, 2400, 0, 100, 7.1, 4, FALSE, 77.9, 'Evening yoga')
ON CONFLICT (user_id, entry_date) DO NOTHING;

INSERT INTO emergency_contacts (user_id, name, phone, relationship, is_primary) VALUES
    (1, 'Alex Patient', '+1-555-0199', 'spouse', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO notifications (user_id, type, title, body, is_read, sent_at) VALUES
    (1, 'medication', 'Medication Reminder', 'Take Lisinopril 10 mg after breakfast.', FALSE, NOW() - INTERVAL '2 hours'),
    (1, 'insight', 'Trend Improving', 'Your average systolic pressure is down over the last 14 days.', FALSE, NOW() - INTERVAL '1 day')
ON CONFLICT DO NOTHING;

INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details, ip_address, user_agent) VALUES
    (1, 'seed_data_loaded', 'system', NULL, '{"source":"database/seed.sql"}', '127.0.0.1', 'docker-init')
ON CONFLICT DO NOTHING;
