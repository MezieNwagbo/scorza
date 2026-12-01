import express from 'express';
import http from 'http';
import { sql } from 'drizzle-orm';
import { db } from './db/db.js';
import {matchRouter} from "./routes/matches.js";
import {attachWebsocketServer} from "./ws/server.js";
import {securityMiddleware} from "./arcjet.js";

const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || '0.0.0.0';

const app = express();

app.use(express.json());
const server = http.createServer(app);

app.get('/', (req, res) => {
  res.send('Hello from Scorza!');
});

app.get('/db/version', async (req, res) => {
  if (!process.env.DATABASE_URL) {
    return res.status(503).json({ error: 'DATABASE_URL is not configured' });
  }

  const result = await db.execute(sql`SELECT version()`);
  res.json({ version: result.rows[0].version });
});

app.use(securityMiddleware())

app.use('/matches', matchRouter);

const {broadcastMatchCreated} = attachWebsocketServer(server);
app.locals.broadcastMatchCreated = broadcastMatchCreated;

server.listen(PORT, HOST, () => {
  const baseUrl = HOST === "0.0.0.0" ? `http://localhost:${PORT}` : `http://${HOST}:${PORT}`;

  console.log(`Server is running on ${baseUrl}`);
  console.log(`Websocket server is running on ${baseUrl.replace('http', 'ws')}/ws`);
});