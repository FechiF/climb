const express = require('express')
const app = express()
const port = 3000

app.get('/', (req, res) => {
  res.send('Hello from my local server!')
})

app.listen(port, '0.0.0.0', () => {
  console.log(`Server listening at http://localhost:${port}`)
})
