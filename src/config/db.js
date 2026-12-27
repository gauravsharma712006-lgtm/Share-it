const {Pool} = require('pg');

const pool = new Pool({

     connectionString: process.env.DATABASE_URL,

     

})

if(pool){
    console.log('Database connected successfully');
}

module.exports = pool;