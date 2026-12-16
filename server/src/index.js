import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 5000;

await connectDB(process.env.MONGO_URI);
app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
