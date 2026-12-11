import 'dotenv/config';
import { createApp } from './app';
import { connectDb } from './db';
import { ensurePlatform } from './seed';

const port = Number(process.env.PORT || 4000);
let uri = process.env.MONGODB_URI?.trim() ?? '';

if (!uri) {
  if (process.env.NODE_ENV === 'production') {
    console.error('Falta MONGODB_URI.');
    process.exit(1);
  }
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const memory = await MongoMemoryServer.create();
  uri = memory.getUri();
  console.log('Desarrollo con una base temporal. Los datos se borran al cerrar el proceso.');
}

await connectDb(uri);
await ensurePlatform();
const app = createApp();
app.listen(port, () => {
  console.log(`Festora en http://127.0.0.1:${port}`);
});
