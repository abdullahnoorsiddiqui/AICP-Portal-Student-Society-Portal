-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: aicp_portal
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `aicp_portal`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `aicp_portal` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `aicp_portal`;

--
-- Table structure for table `achievement`
--

DROP TABLE IF EXISTS `achievement`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `achievement` (
  `achievement_id` int NOT NULL AUTO_INCREMENT,
  `roll_no` varchar(20) NOT NULL,
  `title` varchar(100) NOT NULL,
  `achieved_on` date DEFAULT NULL,
  PRIMARY KEY (`achievement_id`),
  KEY `roll_no` (`roll_no`),
  CONSTRAINT `achievement_ibfk_1` FOREIGN KEY (`roll_no`) REFERENCES `member` (`roll_no`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `achievement`
--

LOCK TABLES `achievement` WRITE;
/*!40000 ALTER TABLE `achievement` DISABLE KEYS */;
INSERT INTO `achievement` VALUES (1,'25F-BSAI-105','Best Volunteer of the Month','2026-10-15'),(2,'25F-BSAI-087','Best Marketing Lead 2026','2026-10-20'),(3,'24F-BSAI-920','Media Excellence Award','2026-10-25'),(4,'24F-BSAI-950','Most Creative Idea','2026-10-12'),(5,'25F-BSAI-087','Best Marketing Lead 2026','2026-10-20'),(6,'24F-BSAI-920','Media Excellence Award','2026-10-25'),(7,'24F-BSAI-950','Most Creative Idea','2026-10-12');
/*!40000 ALTER TABLE `achievement` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin_account`
--

DROP TABLE IF EXISTS `admin_account`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_account` (
  `roll_no` varchar(20) NOT NULL,
  `password_hash` char(64) NOT NULL,
  PRIMARY KEY (`roll_no`),
  CONSTRAINT `admin_account_ibfk_1` FOREIGN KEY (`roll_no`) REFERENCES `member` (`roll_no`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_account`
--

LOCK TABLES `admin_account` WRITE;
/*!40000 ALTER TABLE `admin_account` DISABLE KEYS */;
INSERT INTO `admin_account` VALUES ('TBD-PRESIDENT','57b87c4f2f6d4f1cf9673c6282a512d7113c60dc3da4f3878a9e7a68fc93d714');
/*!40000 ALTER TABLE `admin_account` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `announcement`
--

DROP TABLE IF EXISTS `announcement`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `announcement` (
  `announcement_id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(100) NOT NULL,
  `message` text NOT NULL,
  `posted_by` varchar(20) DEFAULT NULL,
  `posted_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`announcement_id`),
  KEY `posted_by` (`posted_by`),
  CONSTRAINT `announcement_ibfk_1` FOREIGN KEY (`posted_by`) REFERENCES `member` (`roll_no`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `announcement`
--

LOCK TABLES `announcement` WRITE;
/*!40000 ALTER TABLE `announcement` DISABLE KEYS */;
INSERT INTO `announcement` VALUES (2,'Welcome','Welcome to the AICP Society portal!','TBD-PRESIDENT','2026-11-01 00:29:11'),(3,'Hackathon registrations open','Teams of 3 to 4 can now register for the AICP Hackathon on 5 December.','TBD-PRESIDENT','2026-11-01 22:53:16'),(4,'Career Talk on 28 November','Industry speakers will talk about careers in AI. Free for all members.','TBD-PRESIDENT','2026-11-01 22:53:16'),(5,'Hackathon registrations open','Teams of 3 to 4 can now register for the AICP Hackathon on 5 December.','TBD-PRESIDENT','2026-11-01 22:54:01'),(6,'Career Talk on 28 November','Industry speakers will talk about careers in AI. Free for all members.','TBD-PRESIDENT','2026-11-01 22:54:01');
/*!40000 ALTER TABLE `announcement` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `attendance`
--

DROP TABLE IF EXISTS `attendance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attendance` (
  `roll_no` varchar(20) NOT NULL,
  `event_id` int NOT NULL,
  `status` enum('present','absent','late') NOT NULL DEFAULT 'present',
  PRIMARY KEY (`roll_no`,`event_id`),
  KEY `event_id` (`event_id`),
  CONSTRAINT `attendance_ibfk_2` FOREIGN KEY (`event_id`) REFERENCES `event` (`event_id`),
  CONSTRAINT `attendance_member_fk` FOREIGN KEY (`roll_no`) REFERENCES `member` (`roll_no`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance`
--

LOCK TABLES `attendance` WRITE;
/*!40000 ALTER TABLE `attendance` DISABLE KEYS */;
INSERT INTO `attendance` VALUES ('24F-BSAI-920',4,'present'),('24F-BSAI-921',5,'absent'),('24F-BSAI-930',4,'absent'),('24F-BSAI-940',4,'present'),('24F-BSAI-950',5,'present'),('25F-BSAI-075',1,'absent'),('25F-BSAI-075',2,'present'),('25F-BSAI-075',4,'late'),('25F-BSAI-087',1,'late'),('25F-BSAI-087',3,'present'),('25F-BSAI-087',4,'present'),('25F-BSAI-087',5,'present'),('25F-BSAI-105',1,'present'),('25F-BSAI-105',2,'present'),('25F-BSAI-105',4,'present'),('25F-BSAI-105',5,'present'),('26F-BSAI-104',4,'present'),('26F-BSAI-104',5,'late');
/*!40000 ALTER TABLE `attendance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `certification`
--

DROP TABLE IF EXISTS `certification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `certification` (
  `certification_id` int NOT NULL AUTO_INCREMENT,
  `roll_no` varchar(20) NOT NULL,
  `title` varchar(100) NOT NULL,
  `issued_by` varchar(100) DEFAULT NULL,
  `issued_on` date DEFAULT NULL,
  PRIMARY KEY (`certification_id`),
  KEY `roll_no` (`roll_no`),
  CONSTRAINT `certification_ibfk_1` FOREIGN KEY (`roll_no`) REFERENCES `member` (`roll_no`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `certification`
--

LOCK TABLES `certification` WRITE;
/*!40000 ALTER TABLE `certification` DISABLE KEYS */;
INSERT INTO `certification` VALUES (1,'25F-BSAI-105','Python Basics','Coursera','2026-09-20'),(2,'25F-BSAI-087','Digital Marketing Fundamentals','Google','2026-09-30'),(3,'24F-BSAI-920','Video Editing Basics','Coursera','2026-08-18'),(4,'24F-BSAI-950','Design Thinking','IDEO U','2026-07-05'),(5,'25F-BSAI-087','Digital Marketing Fundamentals','Google','2026-09-30'),(6,'24F-BSAI-920','Video Editing Basics','Coursera','2026-08-18'),(7,'24F-BSAI-950','Design Thinking','IDEO U','2026-07-05');
/*!40000 ALTER TABLE `certification` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `department`
--

DROP TABLE IF EXISTS `department`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `department` (
  `department_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`department_id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `department`
--

LOCK TABLES `department` WRITE;
/*!40000 ALTER TABLE `department` DISABLE KEYS */;
INSERT INTO `department` VALUES (1,'Admin','Handles membership, HR and internal affairs'),(2,'Treasury','Manages society funds and fees'),(3,'Events','Plans and runs society events'),(4,'Creativity & Ideas','Creative, tech and idea development'),(5,'Marketing','Outreach, promotion and public relations'),(6,'Media','Social media and content'),(7,'Ambassadors','Society ambassadors for the 2K26-27 term');
/*!40000 ALTER TABLE `department` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `event`
--

DROP TABLE IF EXISTS `event`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `event` (
  `event_id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `event_date` datetime NOT NULL,
  `venue` varchar(100) DEFAULT NULL,
  `fee` decimal(8,2) NOT NULL DEFAULT '0.00',
  `department_id` int DEFAULT NULL,
  PRIMARY KEY (`event_id`),
  KEY `department_id` (`department_id`),
  CONSTRAINT `event_ibfk_1` FOREIGN KEY (`department_id`) REFERENCES `department` (`department_id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `event`
--

LOCK TABLES `event` WRITE;
/*!40000 ALTER TABLE `event` DISABLE KEYS */;
INSERT INTO `event` VALUES (1,'AI Workshop','Hands-on intro to machine learning','2026-11-20 14:00:00','Lab 3',500.00,4),(2,'Welcome Party','Meet the new members','2026-11-12 17:00:00','Main Hall',0.00,3),(3,'INTERNATIONAL CONFERENCE','different professors from different countries will be invited','2026-12-14 22:49:00','Auditorium',0.00,5),(4,'Orientation Day','Introduction to the society for new members','2026-09-15 11:00:00','Main Hall',0.00,1),(5,'Python Bootcamp','Beginner Python workshop','2026-10-10 10:00:00','Lab 2',300.00,4),(6,'Career Talk','Industry speakers on AI careers','2026-11-28 15:00:00','Auditorium',0.00,3),(7,'AICP Hackathon','24-hour team hackathon','2026-12-05 09:00:00','Innovation Lab',1000.00,4),(8,'Orientation Day','Introduction to the society for new members','2026-09-15 11:00:00','Main Hall',0.00,1),(9,'Python Bootcamp','Beginner Python workshop','2026-10-10 10:00:00','Lab 2',300.00,4),(10,'Career Talk','Industry speakers on AI careers','2026-11-28 15:00:00','Auditorium',0.00,3),(11,'AICP Hackathon','24-hour team hackathon','2026-12-05 09:00:00','Innovation Lab',1000.00,4);
/*!40000 ALTER TABLE `event` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `member`
--

DROP TABLE IF EXISTS `member`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `member` (
  `roll_no` varchar(20) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) DEFAULT NULL,
  `phone` varchar(15) DEFAULT NULL,
  `join_date` date DEFAULT NULL,
  `role_id` int NOT NULL,
  PRIMARY KEY (`roll_no`),
  UNIQUE KEY `email` (`email`),
  KEY `role_id` (`role_id`),
  CONSTRAINT `member_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `role` (`role_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `member`
--

LOCK TABLES `member` WRITE;
/*!40000 ALTER TABLE `member` DISABLE KEYS */;
INSERT INTO `member` VALUES ('24F-BSAI-902','Samad Ahmed',NULL,NULL,NULL,2),('24F-BSAI-904','Arham',NULL,NULL,NULL,4),('24F-BSAI-905','Basit',NULL,NULL,NULL,4),('24F-BSAI-920','Ubaid Idress',NULL,NULL,NULL,24),('24F-BSAI-921','M Fasih',NULL,NULL,NULL,25),('24F-BSAI-922','Mohsin',NULL,NULL,NULL,26),('24F-BSAI-923','Rafay',NULL,NULL,NULL,26),('24F-BSAI-927','Arsalan',NULL,NULL,NULL,26),('24F-BSAI-928','Ismail Sohail',NULL,NULL,NULL,26),('24F-BSAI-929','Fatir Farees',NULL,NULL,NULL,26),('24F-BSAI-930','A Rafay',NULL,NULL,NULL,14),('24F-BSAI-932','Anas Ahmed',NULL,NULL,NULL,16),('24F-BSAI-933','Haider',NULL,NULL,NULL,16),('24F-BSAI-935','Maryam',NULL,NULL,NULL,17),('24F-BSAI-940','Adeel',NULL,NULL,NULL,12),('24F-BSAI-950','M Yahya Anwer',NULL,NULL,NULL,19),('24F-BSAI-951','Omaimah Arshad',NULL,NULL,NULL,20),('24F-BSAI-952','A Hayy',NULL,NULL,NULL,21),('24F-BSAI-953','Sabih',NULL,NULL,NULL,21),('24F-BSAI-954','Ibtihaj Khan',NULL,NULL,NULL,21),('24F-BSAI-955','Sameer',NULL,NULL,NULL,22),('24F-BSAI-959','M Bilal',NULL,NULL,NULL,23),('24F-BSAI-960','Maryam Sohail',NULL,NULL,NULL,8),('24F-BSAI-961','Fiza Zahid Ali',NULL,NULL,NULL,9),('24F-BSAI-962','Aizah Khalid',NULL,NULL,NULL,10),('24F-BSAI-963','Irfan Ali',NULL,NULL,NULL,11),('25F-BSAI-075','Munim',NULL,NULL,NULL,4),('25F-BSAI-087','Abdullah Noor',NULL,NULL,NULL,1),('25F-BSAI-105','Waniya','waniya@example.com','03000000000','2026-09-01',2),('25F-BSAI-910','Habiba',NULL,NULL,NULL,4),('25F-BSAI-924','Uzair',NULL,NULL,NULL,26),('25F-BSAI-925','Faizan',NULL,NULL,NULL,26),('25F-BSAI-926','Ammar',NULL,NULL,NULL,26),('25F-BSAI-931','Haris Khan',NULL,NULL,NULL,15),('25F-BSAI-934','Umma Roman',NULL,NULL,NULL,16),('25F-BSAI-936','Erum Hassan',NULL,NULL,NULL,18),('25F-BSAI-937','Noor-ud-Deen',NULL,NULL,NULL,18),('25F-BSAI-938','Zain Nisar',NULL,NULL,NULL,18),('25F-BSAI-939','Hassan Naqvi',NULL,NULL,NULL,18),('25F-BSAI-956','Sheharyar Tariq',NULL,NULL,NULL,22),('25F-BSAI-970','Samaiya Sana',NULL,NULL,NULL,27),('25F-BSAI-971','Zubia',NULL,NULL,NULL,27),('25F-BSAI-972','Saad',NULL,NULL,NULL,27),('25F-BSAI-XXX','Fatima',NULL,NULL,NULL,4),('26F-BSAI-104','Rafia',NULL,NULL,NULL,4),('26F-BSAI-903','Syeda Unzila',NULL,NULL,NULL,3),('26F-BSAI-906','Bilal',NULL,NULL,NULL,4),('26F-BSAI-908','Masroor',NULL,NULL,NULL,4),('26F-BSAI-909','Taimoor',NULL,NULL,NULL,4),('26F-BSAI-941','S Unaiza Abid',NULL,NULL,NULL,13),('26F-BSAI-957','Aminah Junaid',NULL,NULL,NULL,22),('26F-BSAI-958','S Fatima Kinza',NULL,NULL,NULL,23),('26F-BSAI-973','Saad',NULL,NULL,NULL,27),('26F-BSAI-974','Basit',NULL,NULL,NULL,27),('26F-BSAI-975','Javeria',NULL,NULL,NULL,27),('REAL-ROLL-NUMBER','Muzamil Abidi',NULL,NULL,NULL,5),('TBD-MEDIA-01','Raj Laksh',NULL,NULL,NULL,26),('TBD-MEDIA-02','Miswan',NULL,NULL,NULL,26),('TBD-MEDIA-03','Wasay Yousuf',NULL,NULL,NULL,26),('TBD-PRESIDENT','Muzamil Abidi',NULL,NULL,NULL,5);
/*!40000 ALTER TABLE `member` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rating`
--

DROP TABLE IF EXISTS `rating`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rating` (
  `roll_no` varchar(20) NOT NULL,
  `event_id` int NOT NULL,
  `score` tinyint NOT NULL,
  `comment` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`roll_no`,`event_id`),
  KEY `event_id` (`event_id`),
  CONSTRAINT `rating_ibfk_2` FOREIGN KEY (`event_id`) REFERENCES `event` (`event_id`),
  CONSTRAINT `rating_member_fk` FOREIGN KEY (`roll_no`) REFERENCES `member` (`roll_no`) ON UPDATE CASCADE,
  CONSTRAINT `rating_chk_1` CHECK ((`score` between 1 and 10))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rating`
--

LOCK TABLES `rating` WRITE;
/*!40000 ALTER TABLE `rating` DISABLE KEYS */;
INSERT INTO `rating` VALUES ('24F-BSAI-920',4,9,'Excellent media coverage'),('24F-BSAI-940',4,8,'Managed the fees smoothly'),('24F-BSAI-950',5,9,'Ran the creative sessions'),('24F-BSAI-952',3,7,NULL),('25F-BSAI-075',2,8,'Good setup work'),('25F-BSAI-087',1,7,'Arrived late but helped a lot'),('25F-BSAI-087',3,10,'GOOD WORK'),('25F-BSAI-087',4,8,'Handled promotion well'),('25F-BSAI-087',5,9,'Strong outreach'),('25F-BSAI-105',1,9,'Ran the desk smoothly'),('25F-BSAI-105',2,10,'Great hosting'),('25F-BSAI-105',3,10,'VERY SMART'),('25F-BSAI-105',4,9,'Great coordination'),('25F-BSAI-105',5,10,'Led the registration desk'),('25F-BSAI-XXX',1,10,'HARDWORKING'),('26F-BSAI-104',4,7,'Reliable and on time'),('26F-BSAI-104',5,6,'Arrived late but helped');
/*!40000 ALTER TABLE `rating` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role`
--

DROP TABLE IF EXISTS `role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role` (
  `role_id` int NOT NULL AUTO_INCREMENT,
  `role_name` varchar(60) NOT NULL,
  `department_id` int DEFAULT NULL,
  PRIMARY KEY (`role_id`),
  KEY `department_id` (`department_id`),
  CONSTRAINT `role_ibfk_1` FOREIGN KEY (`department_id`) REFERENCES `department` (`department_id`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role`
--

LOCK TABLES `role` WRITE;
/*!40000 ALTER TABLE `role` DISABLE KEYS */;
INSERT INTO `role` VALUES (1,'Director Marketing',5),(2,'Outreach Coordinator',5),(3,'Public Relation Officer',5),(4,'Team Member',5),(5,'President',NULL),(8,'Human Resource Coordinator',1),(9,'Membership Secretary',1),(10,'Internal Affairs Secretary',1),(11,'Information Secretary',1),(12,'Treasurer',2),(13,'Deputy Treasurer',2),(14,'Event Manager',3),(15,'Deputy Event Manager',3),(16,'Logistics Coordinator',3),(17,'Program Coordinator',3),(18,'Team Member',3),(19,'Director Creativity',4),(20,'Deputy Director Creativity',4),(21,'Director Tech & Innovation',4),(22,'Director Ideas',4),(23,'Team Member',4),(24,'Director Media',6),(25,'Social Media Manager',6),(26,'Team Member',6),(27,'Ambassador',7);
/*!40000 ALTER TABLE `role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `volunteer`
--

DROP TABLE IF EXISTS `volunteer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `volunteer` (
  `roll_no` varchar(20) NOT NULL,
  `event_id` int NOT NULL,
  `task` varchar(100) DEFAULT NULL,
  `registered_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  PRIMARY KEY (`roll_no`,`event_id`),
  KEY `event_id` (`event_id`),
  CONSTRAINT `volunteer_ibfk_2` FOREIGN KEY (`event_id`) REFERENCES `event` (`event_id`),
  CONSTRAINT `volunteer_member_fk` FOREIGN KEY (`roll_no`) REFERENCES `member` (`roll_no`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `volunteer`
--

LOCK TABLES `volunteer` WRITE;
/*!40000 ALTER TABLE `volunteer` DISABLE KEYS */;
INSERT INTO `volunteer` VALUES ('24F-BSAI-902',6,'Guest welcome','2026-11-01 11:00:00','pending'),('24F-BSAI-921',7,'Social media coverage','2026-11-01 09:30:00','pending'),('24F-BSAI-932',7,'volunteer','2026-11-02 15:25:19','pending'),('24F-BSAI-940',6,'Fee collection','2026-11-01 10:15:00','pending'),('25F-BSAI-075',2,'Setup crew','2026-11-01 00:03:17','approved'),('25F-BSAI-087',1,'Promotion','2026-11-01 00:03:17','rejected'),('25F-BSAI-087',7,'volunteer','2026-11-02 19:37:09','pending'),('25F-BSAI-105',1,'Registration desk','2026-11-01 00:03:17','approved'),('26F-BSAI-104',7,'Registration desk','2026-11-01 09:00:00','pending');
/*!40000 ALTER TABLE `volunteer` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-02 20:00:05
