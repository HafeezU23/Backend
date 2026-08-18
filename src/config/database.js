const mongoose = require('mongoose');

async function connectToDB (){
    try {
        await mongoose.connect(process.env.MONGO_URI)
        console.log("DB is connected!")
    } catch (error) {
        console.log("DB failed to connect", error.message)
    }
}

module.exports = connectToDB