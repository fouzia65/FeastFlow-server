const express = require('express');
require('dotenv').config();
const cors = require('cors');
const app = express()
const port = process.env.PORT || 3000
var admin = require("firebase-admin");
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');


var serviceAccount = require("./Admin_key.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

app.use(cors({
  origin: ['http://localhost:5173', 'https://your-frontend.vercel.app'],
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'PUT'],
  credentials: true
}));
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
   
    const dataCollection = client.db('food_db_server').collection('foods')
    app.post('/addFood', async (req, res) => {
      const foods = req.body
      const addFood = dataCollection.insertOne(foods)
      res.send(addFood)
    })
    app.get('/allFood', async (req, res) => {
      const cursor = dataCollection.find()
      const result = await cursor.toArray()
      res.send(result)
    })
    app.get('/details/:id', async (req, res) => {
      const id = req.params.id
      const query = { _id: new ObjectId(id) }
      const result = await dataCollection.findOne(query)
      res.send(result)
    })
   app.patch('/request/:id', verifyToken, async (req, res) => {
    const id = req.params.id;
    const query = { _id: new ObjectId(id) };
    const updateDoc = {
        $set: {
            status: 'requested',
            requestedBy: req.user.email
        }
    };

    const result = await dataCollection.updateOne(query, updateDoc);
    res.send(result);
});
   app.patch('/requestRemove/:id', verifyToken, async (req, res) => {
    const id = req.params.id;
    const query = { _id: new ObjectId(id) };
    const updateDoc = {
        $set: {
            status: 'Available',
            requestedBy: req.user.email
        }
    };

    const result = await dataCollection.updateOne(query, updateDoc);
    res.send(result);
});

    app.get('/availableFood', async (req, res) => {
      const data = await dataCollection.find({ status: 'available' }).toArray()
      res.send(data)
    })
    app.get('/featuredFood', async (req, res) => {
      const data = await dataCollection.find({ status: 'available' }).sort({expiry : -1}).limit(6).toArray()
      res.send(data)
    })
    app.get('/request', async (req, res) => {
      const data = await dataCollection.find({ status: 'requested' }).toArray()
      res.send(data)
    })
    app.get('/myFood',verifyToken, async (req, res) => {
      
      const query = {ownerEmail : req.user.email}
      const data = await dataCollection.find(query).toArray()
      res.send(data)
    })

      app.delete('/myFood/:id', async(req,res)=>{
      const id = req.params.id
      const filter = {_id : new ObjectId(id)}
      const result = await dataCollection.deleteOne(filter)
      res.send(result)
    })

      app.put('/update/:id',async(req,res)=>{
    const id = req.params.id
    const filter = {_id : new ObjectId(id)}
    const task = req.body
       const options = { upsert: true };
     const document = {
      $set: {
        ...task
      }
     }
      const result = await dataCollection.updateOne(filter,document,options)
      res.send(result)
  })
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    
  }
}
run().catch(console.dir);




app.get('/', verifyToken, async (req, res) => {
  console.log(req.user.email)
  res.send('Hello ')
})


app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})