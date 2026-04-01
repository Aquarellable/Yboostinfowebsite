const Database = require('better-sqlite3');

const db = new Database ('database.db')
db.prepare('CREATE TABLE IF NOT EXISTS ').run(CREATE TABLE utilisateurs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255),
    mot_de_passe VARCHAR(255)
);)