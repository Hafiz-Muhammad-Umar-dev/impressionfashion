import 'dotenv/config';
import app from './server/app.js';
import { storageMode } from './server/store.js';

const PORT = Number(process.env.PORT || process.env.API_PORT || 3001);

app.listen(PORT, () => {
  console.log(
    `IMPRESSION server running on http://localhost:${PORT} (storage: ${storageMode()})`
  );
});
