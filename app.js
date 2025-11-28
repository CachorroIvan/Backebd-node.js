const express = require('express');
const app = express();
const bodyParser = require('body-parser');
const morgan = require('morgan');
const mongoose = require('mongoose');
const cors = require('cors');

app.use(cors());

require('dotenv/config');
const authMiddleware = require('./helpers/authMiddleware'); 

const errorHandler = require('./helpers/error-handler');

const api = process.env.API_URL || '/api/v1';
const auth = authMiddleware(); 


app.use(bodyParser.json()); 
app.use(morgan('tiny'));

app.use(auth);

const productsRouter = require('./routers/products')
const categoriesRouter = require('./routers/categories')
const ordersRouter = require('./routers/orders')
const usersRouter = require('./routers/users')

app.use(`${api}/products`, productsRouter)
app.use(`${api}/categories`, categoriesRouter)
app.use(`${api}/orders`, ordersRouter)
app.use(`${api}/users`, usersRouter)
app.use('/public/uploads', express.static(__dirname + '/public/uploads'))


app.use(errorHandler);

//database
mongoose.connect(process.env.CONNECTION_STRING)
.then(() => {
    console.log('database connection is ready...')
})
.catch((err) => {
    console.log(err)
})

//server
app.listen(3000, ()=> {
    console.log(api)
})