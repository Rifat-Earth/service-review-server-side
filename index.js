const express = require('express');
const cors = require('cors')
const app = express();
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config()

app.use(cors());
app.use(express.json());


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.hols6da.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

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

        const servicesCollection = client.db('serviceDB').collection('services')
        const reviewsCollection = client.db("reviewDB").collection("reviews");

        app.post('/services', async (req, res) => {
            const newService = req.body;
            console.log(newService)
            const result = await servicesCollection.insertOne(newService)
            res.send(result);
        })
        app.post('/reviews', async (req, res) => {
            const review = req.body;
            review.date = new Date().toISOString();
            const result = await reviewsCollection.insertOne(review);
            res.send(result);
        });

        app.get('/services', async (req, res) => {
            const { search = '', category } = req.query;
            const query = {};

            if (search) {
                query.$or = [
                    { title: { $regex: search, $options: 'i' } },
                    { category: { $regex: search, $options: 'i' } },
                    { name: { $regex: search, $options: 'i' } },
                ];
            }

            if (category && category !== 'All') {
                query.category = category;
            }

            const services = await servicesCollection.find(query).toArray();
            res.send(services);
        });

        app.get('/reviews', async (req, res) => {
            const serviceId = req.query.serviceId;
            const query = serviceId ? { serviceId } : {};
            const result = await reviewsCollection.find(query).sort({ date: -1 }).toArray();
            res.send(result);
        });

        app.get("/reviews/:email", async (req, res) => {
            const email = req.params.email;
            const query = { reviewerEmail: email };
            const result = await reviewsCollection.find(query).toArray();
            res.send(result);
        });

        app.delete('/services/:id', async (req, res) => {
            const id = req.params.id;
            const userEmail = req.headers['user-email'];

            const service = await servicesCollection.findOne({ _id: new ObjectId(id) });

            if (!service) return res.status(404).send({ error: 'Not found' });

            if (service.email !== userEmail) {
                return res.status(403).send({ error: 'Unauthorized' });
            }

            const result = await servicesCollection.deleteOne({ _id: new ObjectId(id) });
            res.send(result);
        });

        app.put('/services/:id', async (req, res) => {
            const id = req.params.id;
            const filter = { _id: new ObjectId(id) }
            const options = { upsert: true }
            const updatedService = req.body;
            const updatedDoc = {
                $set: updatedService
            }
            const result = await servicesCollection.updateOne(filter, updatedDoc, options);
            res.send(result);
        })

        // Send a ping to confirm a successful connection
        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir);


app.get('/', (req, res) => {
    res.send('service-review-server running')
})

app.listen(port, () => {
    console.log(`service review server running on port ${port}`)
})