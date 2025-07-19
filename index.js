require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express()
const port = process.env.PORT || 3000
var admin = require("firebase-admin");
const { MongoClient, ServerApiVersion } = require('mongodb');


var serviceAccount = require("./Admin_key.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

app.use(cors())
app.use(express.json())



const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer")) {
    return res.status(401).json({ error: "Unauthorized Access" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decodedUser = await admin.auth().verifyIdToken(token);
    req.user = decodedUser;
    next();
  } catch (error) {
    return res.status(403).json({ error: "Forbidden Access" });
  }
};




const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.2njcmuh.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });
    const dataCollection = client.db('food_db_server').collection('foods')
    app.post('/addFood', async(req,res)=>{
      const foods = req.body
      const addFood = dataCollection.insertOne(foods)
      res.send(addFood)
    })
    app.get('/allFood', async(req, res)=>{
      const cursor = dataCollection.find()
        const result = await cursor.toArray()
        res.send(result)
    })
    
    app.get('/availableFood', async(req, res)=>{
      const data = await dataCollection.find({status : 'available'}).toArray()
      res.send(data)
    })
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);




app.get('/',verifyToken  , async(req, res) => {
    console.log(req.user.email)
    res.send('Hello ')
})


app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})