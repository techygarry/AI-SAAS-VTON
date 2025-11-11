import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // Create indexes for multi-tenant queries
    await createIndexes();
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

// Create compound indexes for optimal multi-tenant performance
const createIndexes = async () => {
  try {
    const db = mongoose.connection.db;

    // Users collection indexes
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ owner_id: 1 });

    // Products collection indexes
    await db.collection('products').createIndex({ owner_id: 1, usage_count: -1 });
    await db.collection('products').createIndex({ owner_id: 1, category: 1 });
    await db.collection('products').createIndex({ owner_id: 1, created_at: -1 });

    // Fabrics collection indexes
    await db.collection('fabrics').createIndex({ owner_id: 1, usage_count: -1 });
    await db.collection('fabrics').createIndex({ owner_id: 1, category: 1 });

    // Styles collection indexes
    await db.collection('styles').createIndex({ owner_id: 1, usage_count: -1 });
    await db.collection('styles').createIndex({ owner_id: 1, category: 1 });

    // Customers collection indexes
    await db.collection('customers').createIndex({ owner_id: 1, phone: 1 }, { unique: true });
    await db.collection('customers').createIndex({ owner_id: 1 });

    // Generations collection indexes
    await db.collection('generations').createIndex({ owner_id: 1, created_at: -1 });
    await db.collection('generations').createIndex({ owner_id: 1, customer_id: 1 });

    console.log('✅ Database indexes created successfully');
  } catch (error) {
    console.warn('⚠️  Index creation warning:', error.message);
  }
};

export default connectDB;
