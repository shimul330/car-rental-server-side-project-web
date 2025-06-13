const express = require('express');
const cors = require('cors');
const app = express();
require('dotenv').config()
const port = process.env.PORT || 3000;

const admin = require("firebase-admin");
const decoded = Buffer.from(process.env.FB_SERVICE_KEY, 'base64').toString('utf8')
const serviceAccount = JSON.parse(decoded);

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

//Midddle ware
app.use(cors());
app.use(express.json());




const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.2oafbzi.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;


const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});




admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


const verifyFirBaseToken = async (req, res, next) => {
  const authHeader = req.headers?.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).send({ message: 'unauthorized access' })
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = await admin.auth().verifyIdToken(token)
    
    req.decoded = decoded;
    next();
  }
  catch (error) {
    return res.status(401).send({ message: 'unauthorized access' })
  }


}

const verifyTokenEmail = (req, res, next)=>{
  if(req.query.email !== req.decoded.email ){
    return res.status(403).send({ message: 'Forbidden access' });
  }
  next();
}


async function run() {
  try {

    // await client.connect();

    const carCollection = client.db('carDB').collection('cars');
    const bookingCollection = client.db('carDB').collection('booking');

    app.get('/cars', verifyFirBaseToken, verifyTokenEmail, async (req, res) => {
      const email = req.query.email;
      
      const query = { userEmail: email }; 

      const result = await carCollection.find(query).toArray(); 
      res.send(result);
    })
     


    app.post('/cars', async (req, res) => {
      const newCar = req.body;
      const today = new Date();
      newCar.userEmail = req.body.userEmail;
      newCar.createdAt = today.toISOString().split('T')[0];
      const result = await carCollection.insertOne(newCar);
      res.send(result);
    })

    // delete section
    app.get('/cars/:id', async (req, res) => {
      const id = req.params.id;
      const quary = { _id: new ObjectId(id) };
      const result = await carCollection.findOne(quary);
      res.send(result);
    })

    app.delete('/cars/:id', async (req, res) => {
      const id = req.params.id;
      const quary = { _id: new ObjectId(id) };
      const result = await carCollection.deleteOne(quary);
      res.send(result)
    })

    // update section

    app.put('/cars/:id', async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedCar = req.body;
      const updatedDoc = {
        $set: updatedCar
      }
      const result = await carCollection.updateOne(filter, updatedDoc, options);
      res.send(result);
    })

    //available car get
    app.get('/available-cars', async (req, res) => {
      const query = { availability: "Available" };
      const result = await carCollection.find(query).toArray();
      res.send(result);
    });
    // booking collection
    app.get('/bookings', verifyFirBaseToken, verifyTokenEmail,  async (req, res) => {
      const email = req.query.email;
      
      const query = { userEmail: email }; 


      const result = await bookingCollection.find(query).toArray();
      res.send(result);
    })

    app.post('/bookings', async (req, res) => {
      const bookingCar = req.body;
      bookingCar.userEmail = req.body.userEmail;
      const today = new Date();
      bookingCar.createdAt = today.toISOString().split('T')[0];
      bookingCar.status = 'pending';
      const result = await bookingCollection.insertOne(bookingCar);
      res.send(result);
    })

    //booking delet
    app.delete('/bookings/:id', async (req, res) => {
      const id = req.params.id;
      const quary = { _id: new ObjectId(id) };
      const result = await bookingCollection.deleteOne(quary);
      res.send(result)
    })
    app.get('/bookings/:id', async (req, res) => {
      const id = req.params.id;
      const quary = { _id: new ObjectId(id) };
      const result = await bookingCollection.findOne(quary);
      res.send(result);
    })
    //booking update 
    app.post('/bookings/:id', async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedBooking = req.body;
      const updatedDoc = {
        $set: updatedBooking
      }
      const result = await bookingCollection.updateOne(filter, updatedDoc, options);
      res.send(result);
    })

    //latest-car
    app.get('/latest-cars', async (req, res) => {
      const result = await carCollection.find().sort({ createdAt: -1 }).limit(8).toArray();
      res.send(result);

    })



    // await client.db("admin").command({ ping: 1 });
    // console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {

    // await client.close();
  }
}
run().catch(console.dir);

//root data
app.get('/', (req, res) => {
  res.send('Car Rental showroom');
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})