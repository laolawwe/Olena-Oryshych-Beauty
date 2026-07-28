const express = require('express');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const JWT_SECRET = 'secret-key-123';
const MASTER_USER = { email: "master@mail.com", password: "123" };

// Вход в систему
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    if (email === MASTER_USER.email && password === MASTER_USER.password) {
        const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: '24h' });
        return res.json({ success: true, token });
    }
    res.status(401).json({ message: 'Błąd logowania' });
});

// Проверка токена
function checkAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: 'Brak dostępu' });
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ message: 'Sesja wygasła' });
        req.user = decoded;
        next();
    });
}

// ПОРТФОЛИО (Работы)
const DATA_FILE = path.join(__dirname, 'data.json');
function readWorks() {
    try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8') || '[]'); } catch (e) { return []; }
}

app.get('/api/works', (req, res) => res.json(readWorks()));

app.post('/api/works', checkAuth, (req, res) => {
    const works = readWorks();
    const newWork = { id: Date.now().toString(), ...req.body };
    works.push(newWork);
    fs.writeFileSync(DATA_FILE, JSON.stringify(works, null, 2));
    res.json(newWork);
});

app.delete('/api/works/:id', checkAuth, (req, res) => {
    let works = readWorks().filter(w => w.id !== req.params.id);
    fs.writeFileSync(DATA_FILE, JSON.stringify(works, null, 2));
    res.json({ success: true });
});

// СВОБОДНЫЕ ОКОШКИ
const SCHEDULE_FILE = path.join(__dirname, 'schedule.json');
function readSchedule() {
    try { return JSON.parse(fs.readFileSync(SCHEDULE_FILE, 'utf8') || '[]'); } catch (e) { return []; }
}
app.get('/api/schedule', (req, res) => res.json(readSchedule()));
app.post('/api/schedule', checkAuth, (req, res) => {
    fs.writeFileSync(SCHEDULE_FILE, JSON.stringify(req.body, null, 2));
    res.json({ success: true });
});

// ОТЗЫВЫ (С проверкой по Email)
const REVIEWS_FILE = path.join(__dirname, 'reviews.json');
function readReviews() {
    try { return JSON.parse(fs.readFileSync(REVIEWS_FILE, 'utf8') || '[]'); } catch (e) { return []; }
}

app.get('/api/reviews', (req, res) => res.json(readReviews()));

app.post('/api/reviews', (req, res) => {
    const { author, email, rating, text } = req.body;
    const reviews = readReviews();

    const existingReview = reviews.find(r => r.email && r.email.toLowerCase() === email.toLowerCase());
    if (existingReview) {
        return res.status(400).json({ message: 'Z tego adresu e-mail już wysłano opinię!' });
    }

    const newReview = { 
        id: Date.now().toString(), 
        author, 
        email, 
        rating, 
        text, 
        date: new Date().toLocaleDateString('pl-PL') 
    };

    reviews.unshift(newReview);
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(reviews, null, 2));
    res.json(newReview);
});

app.listen(3000, () => console.log('Serwer działa na http://localhost:3000'));