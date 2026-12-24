const { PeerServer } = require('peer'); PeerServer({ port: +process.argv[2], path: '/', host: '127.0.0.1' });
