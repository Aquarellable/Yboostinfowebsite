
const http = require('http');
const fs =require( 'fs' );
const path = require( 'path')

const hostname = '127.0.0.1';
const port = 3000;

const server = http.createServer((req, res) => {
	res.statusCode = 200;
	res.setHeader('Content-Type', 'text/html');
    
    const filePath = path.join(__dirname,'login.html')
    fs.readFile(filePath, (err,data) =>
        res.end(data)
    )}
);

server.listen(port, hostname, () => {
	console.log(`Serveur démarré sur http://${hostname}:${port}`);
});