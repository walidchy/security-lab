-- Create Database
CREATE DATABASE IF NOT EXISTS attaque_lab;
USE attaque_lab;

-- Running this file again puts the lab back to its first state.
DROP TABLE IF EXISTS comments, users;

-- Create Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    password VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL,
    balance DECIMAL(10, 2) DEFAULT 5000.00
);

-- Create Comments Table (Stored XSS Vector)
CREATE TABLE IF NOT EXISTS comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user VARCHAR(50) NOT NULL,
    text TEXT NOT NULL,
    time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert Dummy Data
INSERT INTO users (username, password, email, balance) VALUES 
('admin', 'admin123', 'admin@security-lab.com', 9999.99),
('walid', 'walid', 'walid@security-lab.com', 5000.00),
('test', 'test', 'test@security-lab.com', 100.00)
ON DUPLICATE KEY UPDATE username=username;
