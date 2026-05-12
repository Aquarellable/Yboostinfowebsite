require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');
const db = require('./sqlite.js');
const bcrypt = require('bcrypt');

const hostname = '127.0.0.1';
const port = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url, `http://${req.headers.host}`);

    // --- ROUTES PAGES HTML (GET) ---
    
    // Accueil
    if (req.url === '/' || req.url === '/accueil') {
        const filePath = path.join(__dirname, '..', 'src', 'accueil.html');
        fs.readFile(filePath, (err, data) => {
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data);
        });

    // Login (Page)
    } else if (req.url === '/login' && req.method === 'GET') {
        const filePath = path.join(__dirname, '..', 'src', 'login.html');
        fs.readFile(filePath, (err, data) => {
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data);
        });

    // Traductions
    } else if (req.url === '/traductions' || req.url === '/traductions.html') {
        const filePath = path.join(__dirname, '..', 'src', 'traductions.html');
        fs.readFile(filePath, (err, data) => {
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data); 
        });

    // Inscription (Page)
    } else if (req.url === '/register' && req.method === 'GET') {
        const filePath = path.join(__dirname, '..', 'src', 'register.html');
        fs.readFile(filePath, (err, data) => {
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data);
        });

    // --- ROUTES LOGIQUE (POST / API) ---

    // Login (Action)
    } else if (req.url === '/login' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', async () => {
            const params = new URLSearchParams(body);
            const email = params.get('email');
            const mdp = params.get('mot_de_passe');
            const utilisateur = db.prepare(`SELECT * FROM utilisateurs WHERE email = ?`).get(email);
            if (utilisateur && await bcrypt.compare(mdp, utilisateur.mot_de_passe)) {
                res.writeHead(302, { Location: '/accueil' });
                res.end();
            } else {
                res.writeHead(302, { Location: '/login?erreur=1' });
                res.end();
            }
        });

    // Clips (Page dynamique)
    } else if (req.url.startsWith('/clips') && req.method === 'GET') {
        const API_KEY = process.env.YOUTUBE_API_KEY;
        const saisie = urlObj.searchParams.get('artiste') || '';
        const RECHERCHE_FILTREE = "Bea Duarte " + saisie;

        try {
            const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(RECHERCHE_FILTREE)}&type=video&maxResults=12&key=${API_KEY}`;
            const response = await fetch(url);
            const data = await response.json();

            if (data.error) throw new Error(data.error.message);

            const videosHTML = data.items.map(video => `
                <div class="clip-carte">
                    <iframe src="https://www.youtube.com/embed/${video.id.videoId}" allowfullscreen></iframe>
                    <div class="clip-info">
                        <h3>${video.snippet.title}</h3>
                        <p>${video.snippet.channelTitle}</p>
                    </div>
                </div>
            `).join('');

            const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>Bea Duarte - Clips</title><link rel="stylesheet" href="accueil.css"></head><body>
                <nav><div class="logo">Bea Duarte</div><ul>
                    <li><a href="/accueil">Accueil</a></li>
                    <li><a href="/clips">Clips</a></li>
                    <li><a href="/traductions">Traductions</a></li>
                    <li><a href="/login" class="deconnexion">Se déconnecter</a></li>
                </ul></nav>
                <section class="clips">
                    <div class="clips-header">
                        <h2>Clips de Bea Duarte : <span>${saisie || 'Tous'}</span></h2>
                        <form action="/clips" method="GET">
                            <input type="text" name="artiste" placeholder="Filtrer...">
                            <button type="submit">Filtrer</button>
                        </form>
                    </div>
                    <div class="carousel-container-global">
                        <button class="nav-btn prev" onclick="moveCarousel(-1)">&#10094;</button>
                        <div class="carousel-wrapper"><div class="clips-carousel" id="carousel">${videosHTML || '<p>Aucun clip trouvé.</p>'}</div></div>
                        <button class="nav-btn next" onclick="moveCarousel(1)">&#10095;</button>
                    </div>
                </section>
                <script>
                    function moveCarousel(direction) {
                        const carousel = document.getElementById('carousel');
                        const cards = carousel.querySelectorAll('.clip-carte');
                        if(cards.length > 0) carousel.scrollBy({ left: direction * (cards[0].offsetWidth + 30), behavior: 'smooth' });
                    }
                </script>
            </body></html>`;

            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(html);
        } catch (error) {
            res.writeHead(500);
            res.end("Erreur lors de la récupération des clips.");
        }

    // API : Dernières sorties
    } else if (req.url === '/dernieres-sorties' && req.method === 'GET') {
        const API_KEY = process.env.YOUTUBE_API_KEY;
        const CHANNEL_ID = process.env.YOUTUBE_CHANNEL_ID;
        const youtubeUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${CHANNEL_ID}&order=date&type=video&maxResults=3&key=${API_KEY}`;

        try {
            const response = await fetch(youtubeUrl);
            const data = await response.json();
            if (data.error) throw new Error(data.error.message);

            const sorties = data.items.map(video => ({
                id: video.id.videoId,
                titre: video.snippet.title,
                date: video.snippet.publishedAt.slice(0, 4),
                thumbnail: video.snippet.thumbnails.high.url
            }));

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(sorties));
        } catch (error) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ erreur: "Erreur API" }));
        }

    // --- GESTION DES FICHIERS STATIQUES ---
    } else {
        const urlPropre = req.url.split('?')[0].slice(1);
        let filePath = path.join(__dirname, '..', 'src', urlPropre);
        if (!fs.existsSync(filePath)) filePath = path.join(__dirname, '..', 'photo', urlPropre);

        const ext = path.extname(filePath);
        const types = { '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.js': 'application/javascript' };

        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(404);
                res.end('Non trouvé');
            } else {
                res.writeHead(200, { 'Content-Type': types[ext] || 'text/plain' });
                res.end(data);
            }
        });
    }
});

server.listen(port, hostname, () => {
    console.log(`Serveur démarré sur http://${hostname}:${port}`);
});