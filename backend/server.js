require('dotenv').config()
const express = require('express')

const app = express()
app.use(express.json())

const PORT = process.env.PORT || 4000

app.get('/', (req, res) => {
  res.json({ message: 'Sentinel-CVE backend running' })
})

app.listen(PORT, () => {
  console.log(`Sentinel-CVE backend running on port ${PORT}`)
})