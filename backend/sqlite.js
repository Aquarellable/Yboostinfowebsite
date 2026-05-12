const Database = require('better-sqlite3');
const db = new Database('database.db');

db.prepare(`
    CREATE TABLE IF NOT EXISTS utilisateurs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nom_utilisateur TEXT,
        email TEXT,
        mot_de_passe TEXT
    )
`).run();

console.log('Base de données prête !');

module.exports = db;