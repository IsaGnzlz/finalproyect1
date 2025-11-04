import express from "express";
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
import fs from "fs";
import multer from 'multer';
import XLSX from 'xlsx';
import fsPromises from 'fs/promises';


const upload = multer({ storage: multer.memoryStorage() });

const app = express();
app.set("port",4000)
app.listen(app.get("port"));
console.log("Servidor corriendo en el puerto", app.get("port"));

app.use(express.static(__dirname + "/public"));
app.use(express.json());


app.get("/",(req, res) => res.sendFile(__dirname + "/pages/login.html"))
app.get("/register", (req, res) => res.sendFile(__dirname + "/pages/register.html"));
app.get("/adminpage", (req, res) => res.sendFile(__dirname + "/pages/adminpage.html"));
app.get("/userpage", (req, res) => res.sendFile(__dirname + "/pages/userpage.html"));
app.get("/contactanos", (req, res) => res.sendFile(__dirname + "/pages/contactanos.html"));
app.get("/sobrenosotros", (req, res) => res.sendFile(__dirname + "/pages/sobrenosotros.html"));
app.get("/mensajes", (req, res) => res.sendFile(__dirname + "/pages/mensajes.html"));
app.get("/anadirhoras", (req, res) => res.sendFile(__dirname + "/pages/anadirhoras.html"));
app.get ("/horas",(req, res) => res.sendFile(__dirname + "/pages/horas.html"));

app.post('/login', (req, res) => {
    const { email, password } = req.body;
    const usersFile = __dirname + "/users.json";
    let users = [];
    if (fs.existsSync(usersFile)) {
        users = JSON.parse(fs.readFileSync(usersFile));
    }
    const user = users.find(u => (u.email === email || u.user === email) && u.password === password);

    if (user) {
        res.json({ success: true, role: user.role });
    } else {
        res.json({ success: false, message: 'Credenciales incorrectas' });
    }
});

app.post("/api/register", (req, res) => {
    const { user, email, password, role, grado } = req.body;
    if (!user || !email || !password || !role || !grado) {
        return res.json({ success: false, message: "Todos los campos son obligatorios" });
    }
    const usersFile = __dirname + "/users.json";
    let users = [];
    if (fs.existsSync(usersFile)) {
        users = JSON.parse(fs.readFileSync(usersFile));
    }
    if (users.find(u => u.email === email)) {
        return res.json({ success: false, message: "El correo ya está registrado" });
    }
    users.push({
        user,
        email,
        password,
        role,
        grado
    });
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
    res.json({ success: true });
});


app.get("/api/users", (req, res) => {
    const usersFile = __dirname + "/users.json";
    let users = [];
    if (fs.existsSync(usersFile)) {
        users = JSON.parse(fs.readFileSync(usersFile));
    }
    res.json(users);
});


app.post("/api/deleteUser", (req, res) => {
    const { email } = req.body;
    const usersFile = __dirname + "/users.json";
    let users = [];
    if (fs.existsSync(usersFile)) {
        users = JSON.parse(fs.readFileSync(usersFile));
    }
    const newUsers = users.filter(u => u.email !== email);
    if (newUsers.length === users.length) {
        return res.status(404).json({ error: "Usuario no encontrado" });
    }
    fs.writeFileSync(usersFile, JSON.stringify(newUsers, null, 2));
    res.json({ success: true });
});

const mensajesFile = __dirname + '/mensajes.json';

app.post('/send-message', (req, res) => {
    const { name, email, message } = req.body;
    let mensajes = [];
    if (fs.existsSync(mensajesFile)) {
        mensajes = JSON.parse(fs.readFileSync(mensajesFile));
    }
    mensajes.push({ name, email, message, date: new Date() });
    fs.writeFileSync(mensajesFile, JSON.stringify(mensajes, null, 2));
    res.redirect('/mensajes');
});

app.get('/mensajes', (req, res) => {
    let mensajes = [];
    if (fs.existsSync(mensajesFile)) {
        mensajes = JSON.parse(fs.readFileSync(mensajesFile));
    }
    res.sendFile(__dirname + '/pages/mensajes.html');
});

app.get('/api/mensajes', (req, res) => {
    let mensajes = [];
    if (fs.existsSync(mensajesFile)) {
        mensajes = JSON.parse(fs.readFileSync(mensajesFile));
    }
    res.json(mensajes);
});

app.post('/send-message', (req, res) => {
    const { name, email, message } = req.body;
    res.status(200).json({ success: true });
});

app.post('/api/deleteMensaje', (req, res) => {
  try {
    const rawId = req.body?.id;
    if (!rawId) return res.status(400).json({ success: false, error: 'id missing' });
    const id = decodeURIComponent(String(rawId));

    const file = path.join(__dirname, 'mensajes.json');
    let mensajes = [];
    if (fs.existsSync(file)) {
      try {
        mensajes = JSON.parse(fs.readFileSync(file, 'utf8'));
      } catch (e) {
        mensajes = [];
      }
    }

    const originalLen = mensajes.length;
    const filtered = mensajes.filter(m => {
      if (!m) return true;

      if (String(m.id) === id) return false;
      if (String(m.date) === id) return false;
      if (encodeURIComponent(String(m.date)) === id) return false;
      return true;
    });

    if (filtered.length === originalLen) {
      return res.status(404).json({ success: false, error: 'Mensaje no encontrado' });
    }

    fs.writeFileSync(file, JSON.stringify(filtered, null, 2), 'utf8');
    return res.json({ success: true });
  } catch (err) {
    console.error('Error deleteMensaje:', err);
    return res.status(500).json({ success: false, error: 'Error interno' });
  }
});

app.post('/api/modificarHoras', (req, res) => {
  const { email, cambio } = req.body;
  const usersFile = __dirname + "/users.json";
  let users = [];
  if (fs.existsSync(usersFile)) {
    users = JSON.parse(fs.readFileSync(usersFile));
  }
  const user = users.find(u => u.email === email);
  if (!user) {
    return res.json({ success: false, message: "Usuario no encontrado" });
  }
  user.horas = Math.max(0, Math.min(80, (user.horas || 0) + Number(cambio)));
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  res.json({ success: true, horas: user.horas });
});

const horasFile = path.join(__dirname, 'horas.json');

app.post('/api/horas', (req, res) => {
    const nuevaHora = req.body;
    let horas = [];
    if (fs.existsSync(horasFile)) {
        horas = JSON.parse(fs.readFileSync(horasFile, 'utf-8'));
    }
    horas.push(nuevaHora);
    fs.writeFileSync(horasFile, JSON.stringify(horas, null, 2));
    res.json({ ok: true });
});

app.get('/api/horas', (req, res) => {
    let horas = [];
    if (fs.existsSync(horasFile)) {
        horas = JSON.parse(fs.readFileSync(horasFile, 'utf-8'));
    }
    res.json(horas);
});


app.post('/api/importUsers', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No se subió archivo' });

    // Leer workbook desde buffer
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) return res.json({ success: false, message: 'El archivo no tiene hojas' });

    const ws = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: '' }); // array de objetos
    if (!rows.length) return res.json({ success: false, message: 'La hoja está vacía' });

    const usersFile = __dirname + '/users.json';
    let users = [];
    if (fs.existsSync(usersFile)) users = JSON.parse(fs.readFileSync(usersFile, 'utf8'));

    const added = [];
    const skipped = [];

    for (const r of rows) {
      const email = (r.Email || r.email || r.Correo || r.correo || '').toString().trim();
      const user = (r.Nombre || r.nombre || r.User || r.user || r['Nombre completo'] || '').toString().trim();
      const grado = (r.Grado || r.grado || '').toString().trim() || 'Estudiante';
      const password = (r.Password || r.password || 'changeme123').toString();

      if (!email || !user) {
        skipped.push({ row: r, reason: 'Falta nombre o email' });
        continue;
      }
      if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
        skipped.push({ row: r, reason: 'Email ya existe' });
        continue;
      }

      const newUser = { user, email, password, role: 'user', grado, horas: 0 };
      users.push(newUser);
      added.push(newUser);
    }

    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2), 'utf8');

    res.json({ success: true, added: added.length, skipped });
  } catch (err) {
    console.error('Import error:', err);
    res.status(500).json({ success: false, message: 'Error al procesar archivo', error: err.message });
  }
});

// Añadir este endpoint (colócalo junto a otras rutas POST como /api/register)
app.post('/api/contact', (req, res) => {
  try {
    const { nombre, email, asunto, mensaje, fecha } = req.body || {};
    if (!nombre || !email || !asunto || !mensaje) {
      return res.status(400).json({ success: false, message: 'Todos los campos son obligatorios' });
    }

    const mensajesFile = __dirname + '/mensajes.json';
    let mensajes = [];
    if (fs.existsSync(mensajesFile)) {
      mensajes = JSON.parse(fs.readFileSync(mensajesFile, 'utf8') || '[]');
    }

    const nuevo = { id: Date.now(), nombre, email, asunto, mensaje, fecha: fecha || new Date().toISOString(), leido: false };
    mensajes.unshift(nuevo); // añade al inicio
    fs.writeFileSync(mensajesFile, JSON.stringify(mensajes, null, 2), 'utf8');

    return res.json({ success: true, message: 'Mensaje recibido' });
  } catch (err) {
    console.error('Error /api/contact:', err);
    res.status(500).json({ success: false, message: 'Error interno' });
  }
});