const express = require('express');
require('dotenv').config();
require('./database/database')
const PORT = process.env.PORT || 2025;
// const userRoutes = require('./routes/userRoutes.js')

const app = express();
app.use(express.json());
// app.use(userRoutes)

app.listen(PORT, () => {
    console.log(`Server is running on PORT: ${PORT}`)
})