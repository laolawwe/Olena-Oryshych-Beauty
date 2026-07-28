const express = require('express');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());

app.use(express.static(__dirname));

const JWT_SECRET = 'secret-key-123';

const MASTER_USER = {
    email: "mbaieshu@gmail.com",
    password: "Marisol_2010"
};

// Вход в админку
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    if (email === MASTER_USER.email && password === MASTER_USER.password) {
        const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: '24h' });
        return res.json({ success: true, token });
    }

    res.status(401).json({ message: 'Неверный email или пароль' });
});

// Проверка доступа
function checkAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({ message: 'Нет доступа' });
    }

    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(403).json({ message: 'Сессия истекла' });
        }
        req.user = decoded;
        next();
    });
}

// РАБОТА С ПОРТФОЛИО
const DATA_FILE = path.join(__dirname, 'data.json');

function readWorks() {
    try {
        const fileData = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(fileData || '[]');
    } catch (e) {
        return [];
    }
}

app.get('/api/works', (req, res) => {
    res.json(readWorks());
});

app.post('/api/works', checkAuth, (req, res) => {
    const works = readWorks();
    const newWork = { id: Date.now().toString(), ...req.body };
    works.push(newWork);
    fs.writeFileSync(DATA_FILE, JSON.stringify(works, null, 2));
    res.json(newWork);
});

app.delete('/api/works/:id', checkAuth, (req, res) => {
    let works = readWorks();
    works = works.filter(w => w.id !== req.params.id);
    fs.writeFileSync(DATA_FILE, JSON.stringify(works, null, 2));
    res.json({ success: true });
});

// РАБОТА С ОТЗЫВАМИ
const REVIEWS_FILE = path.join(__dirname, 'reviews.json');

function readReviews() {
    try {
        const fileData = fs.readFileSync(REVIEWS_FILE, 'utf8');
        return JSON.parse(fileData || '[]');
    } catch (e) {
        return [];
    }
}

app.get('/api/reviews', (req, res) => {
    res.json(readReviews());
});

app.post('/api/reviews', (req, res) => {
    const reviews = readReviews();
    const newReview = { 
        id: Date.now().toString(), 
        date: new Date().toLocaleDateString('pl-PL'),
        ...req.body 
    };
    reviews.unshift(newReview);
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(reviews, null, 2));
    res.json(newReview);
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});