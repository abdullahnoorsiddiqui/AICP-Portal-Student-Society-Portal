-- AICP portal upgrade: member / faculty / chairperson logins and approval workflow.
-- Run ONCE in MySQL Workbench (or: mysql -u root -p < upgrade.sql) on the existing aicp_portal database.

USE aicp_portal;
SET SQL_SAFE_UPDATES = 0;

-- 1. Every member can now have a password (stored as a SHA-256 hash, same as before)
ALTER TABLE member ADD COLUMN password_hash CHAR(64) NULL;

-- default password for everybody: Welcome@123  (members should be told to keep it private)
UPDATE member SET password_hash = SHA2('Welcome@123', 256);

-- the president keeps the password he already had
UPDATE member
JOIN admin_account ON admin_account.roll_no = member.roll_no
SET member.password_hash = admin_account.password_hash;

-- 2. The chairperson has his own account (he is not a society member)
CREATE TABLE chairperson_account (
  username      VARCHAR(30)  NOT NULL,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(100) NOT NULL,
  password_hash CHAR(64)     NOT NULL,
  PRIMARY KEY (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- login: chairperson / Chair@123
INSERT INTO chairperson_account (username, name, email, password_hash)
VALUES ('chairperson', 'Chairperson', 'chairperson.AI@duet.com', SHA2('Chair@123', 256));

-- 3. Volunteer requests: new statuses 'referred' (faculty sent it up) and 'ignored'
ALTER TABLE volunteer
  MODIFY status ENUM('pending','referred','approved','rejected','ignored') NOT NULL DEFAULT 'pending',
  ADD COLUMN referred_by VARCHAR(20) NULL,
  ADD CONSTRAINT volunteer_referrer_fk FOREIGN KEY (referred_by) REFERENCES member (roll_no) ON UPDATE CASCADE;

-- 4. Events now need chairperson approval. Existing events count as approved.
ALTER TABLE event
  ADD COLUMN status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved',
  ADD COLUMN created_by VARCHAR(20) NULL,
  ADD CONSTRAINT event_creator_fk FOREIGN KEY (created_by) REFERENCES member (roll_no) ON UPDATE CASCADE;

-- 5. Log of every email the portal sends (so you can show it even without a mail server)
CREATE TABLE email_log (
  email_id  INT NOT NULL AUTO_INCREMENT,
  to_addr   VARCHAR(100) NOT NULL,
  subject   VARCHAR(200) NOT NULL,
  body      TEXT NOT NULL,
  delivered TINYINT(1) NOT NULL DEFAULT 0,
  sent_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (email_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 6. The faculty list needs a Vice President role (no department, like President)
INSERT INTO role (role_name, department_id) VALUES ('Vice President', NULL);

SET SQL_SAFE_UPDATES = 1;
