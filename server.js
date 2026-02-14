import express from 'express';
import cors from 'cors';
import { chat } from './chat.js';

const app = express();
const PORT = process.env.PORT || 3001;
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('Hello, I am Internal chatBot server!');
});

app.post('/chat', async (req, res) => {
    const { message } = req.body;
    if (!message) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    const result = await chat(message);
    res.json({ reply: result });
});
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});