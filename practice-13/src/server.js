import { createApp } from './app.js';
import { pgStore } from './pg-store.js';
createApp(pgStore()).listen(5505, '127.0.0.1');
