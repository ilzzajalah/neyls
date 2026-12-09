// Jalankan lokal: npm start. Di Vercel, api/dl.js memakai app.js.
const app = require("./app");
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Nelys berjalan di http://localhost:${PORT}`));
